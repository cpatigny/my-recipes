import { z } from 'zod';

const managed = /^recipes\/(?:[a-f0-9]{64}\/[a-f0-9]{64}\.(?:webp|jpeg|png|avif)|[A-Za-z0-9_-]+\/[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.webp)$/;
const candidate = z.object({
  key: z.string().regex(managed), size: z.number().int().nonnegative(),
  etag: z.string().min(1), modified: z.number().int().positive(),
});
const plan = z.object({
  version: z.literal(1), target: z.string().min(1), observed: z.number().int().positive(),
  missing: z.array(z.string()).length(0),
  summary: z.object({ referencedKeys: z.number().int().positive() }),
  candidates: z.array(candidate),
});
type Candidate = z.infer<typeof candidate>;
export type PhotoObject = { key: string; size: number; etag?: string; modified?: number };

export function auditPhotos(target: string, references: string[], objects: PhotoObject[], now = Date.now()) {
  const keys = new Set(references);
  const seen = new Set<string>();
  const candidates: Candidate[] = [];
  const duplicates = new Map<string, string[]>();
  const skipped: string[] = [];
  let bytes = 0;
  for (const object of objects) {
    const { key, size, etag } = object;
    if (seen.has(key) || !key.startsWith('recipes/') || !Number.isSafeInteger(size) || size < 0) {
      throw new Error('Invalid inventory');
    }
    seen.add(key);
    bytes += size;
    if (etag) {
      const signature = JSON.stringify([size, etag]);
      const group = duplicates.get(signature) ?? [];
      group.push(key);
      duplicates.set(signature, group);
    }
    if (keys.has(key)) continue;
    const parsed = candidate.safeParse(object);
    if (parsed.success && parsed.data.modified <= now) candidates.push(parsed.data);
    else skipped.push(key);
  }
  const missing = [...keys].filter(key => !seen.has(key));
  return {
    version: 1 as const, target, observed: now, candidates, missing, skipped,
    possibleDuplicates: [...duplicates.values()].filter(group => group.length > 1),
    summary: {
      objects: objects.length, bytes, referencedKeys: keys.size, sharedReferences: references.length - keys.size,
      missing: missing.length, skipped: skipped.length, candidates: candidates.length,
      candidateBytes: candidates.reduce((sum, item) => sum + item.size, 0),
    },
  };
}

export async function cleanPhotos(previous: unknown, current: ReturnType<typeof auditPhotos>, actions: {
  inspect(key: string): Promise<PhotoObject>;
  referenced(key: string): Promise<boolean>;
  remove(key: string, etag: string): Promise<void>;
}) {
  const report = plan.parse(previous);
  if (report.target !== current.target || current.observed - report.observed < 30 * 86400000 ||
      !current.summary.referencedKeys || current.missing.length) throw new Error('Unsafe inventory');
  const eligible = new Map(current.candidates.map(item => [item.key, item]));
  let removed = 0;
  for (const item of report.candidates) {
    const same = (other?: PhotoObject) => other?.key === item.key && other.etag === item.etag &&
      other.size === item.size && other.modified === item.modified;
    if (item.modified > report.observed || !same(eligible.get(item.key))) continue;
    eligible.delete(item.key);
    if (!same(await actions.inspect(item.key)) || await actions.referenced(item.key)) continue;
    await actions.remove(item.key, item.etag);
    removed++;
  }
  return removed;
}
