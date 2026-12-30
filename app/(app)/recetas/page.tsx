import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ORIGINS, type CatalogRecipe } from "@/lib/recipe-catalog";
import RecipesView from "./RecipesView";

export default async function RecetasPage({ searchParams }: { searchParams: { origen?: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const origin = typeof searchParams.origen === "string" && Object.prototype.hasOwnProperty.call(ORIGINS, searchParams.origen) ? searchParams.origen : "";
  const [recipes, favorites] = await Promise.all([
    supabase.from("recipes")
      .select("id,name,origin,calories,protein_g,carbs_g,fat_g,prep_minutes,servings,gluten_free,vegetarian,vegan,lactose_free,image_url,ingredients,steps,meal_types")
      .order("name"),
    supabase.from("recipe_favorites").select("recipe_id").eq("user_id", user.id),
  ]);
  return (
    <main className="min-h-screen bg-[#F8FBFC] px-4 pt-5 pb-6 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="mb-4">
          <h1 className="text-2xl font-bold tracking-tight text-[#173E53] sm:text-3xl">Recetas</h1>
          <p className="mt-1 text-sm text-slate-500">Explorá sabores de distintas cocinas.</p>
        </header>
        {recipes.error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">No pudimos cargar las recetas. Volvé a intentarlo.</p> :
          <RecipesView recipes={(recipes.data ?? []) as CatalogRecipe[]} initialOrigin={origin}
            initialFavorites={(favorites.data ?? []).map(f => f.recipe_id)} favoritesAvailable={!favorites.error} />}
      </div>
    </main>
  );
}
