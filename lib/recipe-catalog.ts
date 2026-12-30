export const ORIGINS: Record<string, { label: string; emoji: string; bg: string; fg: string }> = {
  argentina: { label: "Argentina", emoji: "🇦🇷", bg: "#E8F4FF", fg: "#21689C" },
  brasil: { label: "Brasil", emoji: "🇧🇷", bg: "#E7F5E9", fg: "#216B43" },
  italia: { label: "Italia", emoji: "🇮🇹", bg: "#E5F5F2", fg: "#246D62" },
  mediterranea: { label: "Mediterránea", emoji: "🌿", bg: "#E8F4FF", fg: "#21689C" },
  mexico: { label: "México", emoji: "🇲🇽", bg: "#FFF6DC", fg: "#805B12" },
};
export const MEALS = [
  { value: "desayuno", label: "Desayuno" },
  { value: "almuerzo", label: "Almuerzo" },
  { value: "merienda", label: "Merienda" },
  { value: "cena", label: "Cena" },
  { value: "snack", label: "Colaciones" },
] as const;

export type RecipeShare = {
  id: string;
  name: string;
  ingredients: { item: string; cantidad?: string | null }[] | null;
  steps: string[] | null;
  prep_minutes: number | null;
  servings: number | null;
};
export type CatalogRecipe = RecipeShare & {
  origin: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  gluten_free: boolean | null;
  vegetarian: boolean | null;
  vegan: boolean | null;
  lactose_free: boolean | null;
  image_url: string | null;
  meal_types: string[] | null;
};
export type CatalogFilters = { search: string; origin: string; meal: string; favoritesOnly: boolean };

export function normalizeText(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim();
}
export function matchesRecipe(recipe: CatalogRecipe, filters: CatalogFilters, favoriteIds: ReadonlySet<string>) {
  if (filters.origin && recipe.origin !== filters.origin) return false;
  if (filters.meal && !(recipe.meal_types ?? []).includes(filters.meal)) return false;
  if (filters.favoritesOnly && !favoriteIds.has(recipe.id)) return false;
  const terms = normalizeText(filters.search).split(/\s+/).filter(Boolean);
  const haystack = normalizeText([recipe.name, ...(recipe.ingredients ?? []).map(i => i.item ?? "")].join(" "));
  return terms.every(term => haystack.includes(term));
}
export function recipeShareText(recipe: RecipeShare) {
  const parts = [
    "🍽️ " + recipe.name,
    "Receta base · TuVidaFit",
    [
      recipe.servings && recipe.servings > 0 ? `${recipe.servings} ${recipe.servings === 1 ? "porción" : "porciones"}` : "",
      recipe.prep_minutes && recipe.prep_minutes > 0 ? `${recipe.prep_minutes} min (estimados)` : "",
    ].filter(Boolean).join(" · "),
    "Ingredientes:\n" + (recipe.ingredients ?? []).filter(i => i.item).map(i => "• " + i.item + (i.cantidad ? " — " + i.cantidad : "")).join("\n"),
    "Preparación:\n" + (recipe.steps ?? []).map((s, i) => `${i + 1}. ${s}`).join("\n"),
    "Ver en TuVidaFit (requiere iniciar sesión):\nhttps://tuvidafit-app.vercel.app/recetas/" + encodeURIComponent(recipe.id),
  ];
  return parts.filter(Boolean).join("\n\n");
}
