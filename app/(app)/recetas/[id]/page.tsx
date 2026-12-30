import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import RecipeImage from "../../RecipeImage";
import RecipeActions from "../RecipeActions";
import { scaleIngredientQuantity, formatAmount } from "@/lib/ingredient-quantities";
import { menuContext, activeMenu, menuRows, compatibleRows } from "@/lib/menu-server";

const ORIGIN_LABEL: Record<string, string> = {
  argentina: "Argentina",
  brasil: "Brasil",
  mexico: "México",
  mediterranea: "Mediterránea",
  italia: "Italia",
};

type Ingredient = { item: string; cantidad?: string };

export default async function RecetaDetallePage({
  params, searchParams,
}: {
  params: { id: string };
  searchParams: { menuItem?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: recipe } = await supabase
    .from("recipes")
    .select(
      "id, name, origin, calories, protein_g, carbs_g, fat_g, prep_minutes, servings, tags, gluten_free, vegetarian, vegan, lactose_free, ingredients, steps, image_url"
    )
    .eq("id", params.id)
    .single();

  if (!recipe) notFound();
  const favorites = await supabase.from("recipe_favorites")
    .select("recipe_id").eq("user_id", user.id).eq("recipe_id", recipe.id).maybeSingle();

  let portion: number|null = null;
  let menuWarning = false;
  if (searchParams.menuItem) {
    const ctx = await menuContext(supabase,user.id);
    const {data:weekly} = await activeMenu(supabase,user.id);
    if (!("error" in ctx) && weekly) {
      const read=await menuRows(supabase,weekly.id);
      const m=read.rows.find(row=>row.id===searchParams.menuItem&&row.recipe_id===recipe.id);
      if(!read.error&&m&&compatibleRows(read.rows,ctx.byId,ctx.prefs)) portion=Number(m.portion_multiplier);
    }
    menuWarning=portion===null;
  }
  const multiplier=portion??1;
  const servings=Number(recipe.servings);
  const factor=portion!==null&&Number.isInteger(servings)&&servings>0?portion/servings:1;
  const ingredients = (recipe.ingredients ?? []) as Ingredient[];
  const steps = (recipe.steps ?? []) as string[];

  return (
    <main className="bg-white px-6 pt-6 pb-10">
      <a
        href={searchParams.menuItem?"/menu":"/recetas"}
        className="inline-flex items-center gap-1 text-sm text-muted mb-4"
      >
        {searchParams.menuItem?"← Mi Menú":"← Recetas"}
      </a>

      <div className="flex items-start justify-between gap-3 mb-1">
        <h1 className="font-display font-semibold text-2xl text-ink leading-snug">
          {recipe.name}
        </h1>
        <span className="text-xs text-muted whitespace-nowrap shrink-0 mt-1.5">
          {ORIGIN_LABEL[recipe.origin] ?? recipe.origin}
        </span>
      </div>

      <figure className="mb-4 max-w-xl">
        <RecipeImage src={recipe.image_url} name={recipe.name} className="aspect-[3/2] w-full rounded-2xl" />
        <figcaption className="mt-1 text-xs text-muted">Imagen ilustrativa de la preparación.</figcaption>
      </figure>
      <RecipeActions recipe={recipe} initialFavorite={Boolean(favorites.data)} available={!favorites.error} detail />
      {menuWarning && <p className="mb-3 rounded-xl bg-[#FFF6DC] p-3 text-xs text-[#805B12]">No se pudo comprobar la porción actual. Se muestra la receta original, no una comida personalizada.</p>}
      <p className="mb-2 text-xs text-muted">{portion!==null?`Porción de tu menú: ${formatAmount(portion)}. Ingredientes ajustados a esa porción.`:"Nutrientes estimados por porción individual; ingredientes para el rendimiento indicado."} Convención de la biblioteca pendiente de validación.</p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted mb-3">
        <span>{Math.round(recipe.calories*multiplier)} kcal</span>
        {recipe.prep_minutes && <span>{recipe.prep_minutes} min</span>}
        {recipe.servings && (
          <span>
            {portion===null?`${recipe.servings} ${recipe.servings===1?"porción":"porciones"} (receta base)`:`${formatAmount(portion)} porciones del menú`}
          </span>
        )}
      </div>

      {(recipe.gluten_free || recipe.vegetarian || recipe.vegan || recipe.lactose_free) && (
        <div className="flex flex-wrap gap-1.5 mb-6">
          {recipe.gluten_free && (
            <span className="text-[11px] bg-teal/10 text-teal font-semibold px-2 py-0.5 rounded-full">
              Sin gluten declarado (sin validar)
            </span>
          )}
          {recipe.vegan && (
            <span className="text-[11px] bg-green/10 text-green font-semibold px-2 py-0.5 rounded-full">
              Vegana
            </span>
          )}
          {!recipe.vegan && recipe.vegetarian && (
            <span className="text-[11px] bg-green/10 text-green font-semibold px-2 py-0.5 rounded-full">
              Vegetariana
            </span>
          )}
          {recipe.lactose_free && (
            <span className="text-[11px] bg-blue/10 text-blue font-semibold px-2 py-0.5 rounded-full">
              Sin lactosa
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 mb-7">
        <div className="border border-line rounded-xl px-2 py-2.5 text-center">
          <div className="text-sm font-bold text-ink">{formatAmount(Number(recipe.protein_g)*multiplier)} g</div>
          <div className="text-[11px] text-muted">Proteínas</div>
        </div>
        <div className="border border-line rounded-xl px-2 py-2.5 text-center">
          <div className="text-sm font-bold text-ink">{formatAmount(Number(recipe.carbs_g)*multiplier)} g</div>
          <div className="text-[11px] text-muted">Carbohidratos</div>
        </div>
        <div className="border border-line rounded-xl px-2 py-2.5 text-center">
          <div className="text-sm font-bold text-ink">{formatAmount(Number(recipe.fat_g)*multiplier)} g</div>
          <div className="text-[11px] text-muted">Grasas</div>
        </div>
      </div>

      <section className="mb-7">
        <h2 className="font-display font-semibold text-lg text-ink mb-3">
          Ingredientes
        </h2>
        <ul className="flex flex-col gap-1.5">
          {ingredients.map((ing, i) => (
            <li
              key={i}
              className="flex items-baseline justify-between text-sm border-b border-line pb-1.5"
            >
              <span className="text-ink">{ing.item}</span>
              {(ing.cantidad || portion!==null) && (
                <span className="text-muted shrink-0 ml-3">
                  {portion!==null?scaleIngredientQuantity(ing.cantidad,factor):ing.cantidad}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-display font-semibold text-lg text-ink mb-3">
          Preparación
        </h2>
        {portion!==null && <p className="mb-3 text-xs text-muted">Los pasos y tiempos corresponden a la receta original; adaptá utensilios y tiempos según la cantidad.</p>}
        <ol className="flex flex-col gap-3">
          {steps.map((step, i) => (
            <li key={i} className="flex gap-3 text-sm text-ink">
              <span className="shrink-0 w-6 h-6 rounded-full bg-teal/10 text-teal font-bold text-xs flex items-center justify-center">
                {i + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
