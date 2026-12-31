export const previewPassword = 'recettes-locales';

export const accounts = [
  { id: 'preview-admin', email: 'admin@example.test', name: 'Admin fictif' },
  { id: 'preview-reader', email: 'lecteur@example.test', name: 'Lecteur fictif' },
  { id: 'preview-outsider', email: 'hors-liste@example.test', name: 'Compte fictif hors liste' },
].map(user => ({ ...user, emailVerified: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }));
