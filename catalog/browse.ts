export function searchText(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .replace(/œ/g, 'oe').replace(/[’']/g, ' ').trim().replace(/\s+/g, ' ');
}

export function browseRecipes<T extends { title: string; categorySlug: string | null }>(
  recipes: T[], search: string, category: string | null,
) {
  const words = searchText(search).split(' ').filter(Boolean);
  if (words.length) {
    return recipes.filter(recipe => {
      const title = searchText(recipe.title);
      return words.every(word => title.includes(word));
    });
  }
  return category ? recipes.filter(recipe => recipe.categorySlug === category) : recipes;
}

export function categoryHref(slug: string) {
  return `/categorie/${encodeURIComponent(slug)}`;
}
