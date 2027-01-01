import 'server-only';

export function isDemoBuild() {
  return process.env.MYRECIPES_DEMO_BUILD === '1';
}

export function usesNeonCatalog() {
  return !isDemoBuild() && process.env.MYRECIPES_CATALOG === 'neon';
}
