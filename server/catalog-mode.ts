import 'server-only';

export function usesNeonCatalog() {
  return process.env.MYRECIPES_CATALOG === 'neon';
}
