import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import RecipeImage from "../RecipeImage";

const ORIGINS: Record<string, { label: string; emoji: string; bg: string; fg: string }> = {
  argentina: { label: "Argentina", emoji: "🇦🇷", bg: "#E8F4FF", fg: "#21689C" },
  brasil: { label: "Brasil", emoji: "🇧🇷", bg: "#E7F5E9", fg: "#216B43" },
  italia: { label: "Italia", emoji: "🇮🇹", bg: "#E5F5F2", fg: "#246D62" },
  mediterranea: { label: "Mediterránea", emoji: "🌿", bg: "#E8F4FF", fg: "#21689C" },
  mexico: { label: "México", emoji: "🇲🇽", bg: "#FFF6DC", fg: "#805B12" },
};

const fmt = (value: number) =>
  Number(value).toLocaleString("es-AR", { maximumFractionDigits: 1 });

export default async function RecetasPage({
  searchParams,
}: {
  searchParams: { origen?: string };
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const origen =
    typeof searchParams.origen === "string" &&
    Object.prototype.hasOwnProperty.call(ORIGINS, searchParams.origen)
      ? searchParams.origen
      : undefined;

  let query = supabase
    .from("recipes")
    .select("id,name,origin,calories,protein_g,carbs_g,fat_g,prep_minutes,tags,gluten_free,vegetarian,vegan,lactose_free,image_url")
    .order("name");

  if (origen) query = query.eq("origin", origen);

  const { data: recipes, error } = await query;

  const filters = [
    { value: undefined, label: "Todas", emoji: "", bg: "#E5F5F2", fg: "#246D62" },
    ...Object.entries(ORIGINS).map(([value, item]) => ({ value, ...item })),
  ];

  return (
    <main className="min-h-screen bg-[#F8FBFC] px-4 pt-5 pb-24 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="mb-4">
          <h1 className="text-2xl font-bold tracking-tight text-[#173E53] sm:text-3xl">Recetas</h1>
          <p className="mt-1 text-sm text-slate-500">Explorá sabores de distintas cocinas.</p>
        </header>

        <nav aria-label="Filtrar por cocina" className="mb-4 flex flex-wrap gap-2">
          {filters.map(filter => {
            const active = origen === filter.value;
            return (
              <a
                key={filter.label}
                href={filter.value ? `/recetas?origen=${filter.value}` : "/recetas"}
                aria-current={active ? "page" : undefined}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:text-sm"
                style={{
                  backgroundColor: active ? "#216B43" : filter.bg,
                  color: active ? "#FFFFFF" : filter.fg,
                }}
              >
                {filter.emoji && <span aria-hidden="true">{filter.emoji}</span>}
                {filter.label}
              </a>
            );
          })}
        </nav>

        {error ? (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            No pudimos cargar las recetas. Volvé a intentarlo.
          </p>
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#216B43]">
                {(recipes ?? []).length} {(recipes ?? []).length === 1 ? "receta" : "recetas"}
              </p>
              <p className="text-xs text-slate-500">Imágenes ilustrativas · valores estimados por porción</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(recipes ?? []).map(r => {
                const origin = ORIGINS[r.origin] ?? {
                  label: r.origin, emoji: "", bg: "#E7F5E9", fg: "#216B43",
                };

                return (
                  <a
                    key={r.id}
                    href={`/recetas/${r.id}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition-shadow hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#216B43]"
                  >
                    <RecipeImage src={r.image_url} name={r.name} className="aspect-[3/2] w-full" />
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <span
                        className="self-start rounded-full px-2.5 py-1 text-[11px] font-semibold"
                        style={{ backgroundColor: origin.bg, color: origin.fg }}
                      >
                        {origin.emoji} {origin.label}
                      </span>
                      <h2 className="text-base font-bold leading-snug text-[#173E53]">{r.name}</h2>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#216B43]">{fmt(r.calories)} kcal</span>
                        {r.prep_minutes != null && <span className="text-xs text-slate-500">{r.prep_minutes} min</span>}
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 text-center">
                        <div className="rounded-xl bg-[#E7F5E9] px-1 py-2 text-[#216B43]">
                          <p className="text-sm font-bold">{fmt(r.protein_g)} g</p>
                          <p className="text-[10px]">Proteínas</p>
                        </div>
                        <div className="rounded-xl bg-[#E8F4FF] px-1 py-2 text-[#21689C]">
                          <p className="text-sm font-bold">{fmt(r.carbs_g)} g</p>
                          <p className="text-[10px]">Carbos</p>
                        </div>
                        <div className="rounded-xl bg-[#FFF6DC] px-1 py-2 text-[#805B12]">
                          <p className="text-sm font-bold">{fmt(r.fat_g)} g</p>
                          <p className="text-[10px]">Grasas</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {r.gluten_free && <span className="rounded-full bg-slate-50 px-2 py-1 text-[10px] text-slate-600">Sin gluten declarado (sin validar)</span>}
                        {r.vegan && <span className="rounded-full bg-[#E7F5E9] px-2 py-1 text-[10px] text-[#216B43]">Vegana</span>}
                        {!r.vegan && r.vegetarian && <span className="rounded-full bg-[#E7F5E9] px-2 py-1 text-[10px] text-[#216B43]">Vegetariana</span>}
                        {r.lactose_free && <span className="rounded-full bg-[#E8F4FF] px-2 py-1 text-[10px] text-[#21689C]">Sin lactosa declarada</span>}
                      </div>

                      <p className="mt-auto border-t border-slate-100 pt-3 text-xs font-bold text-[#216B43]">
                        Ver preparación →
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
            {recipes?.length === 0 && (
              <p className="rounded-xl bg-white p-4 text-sm text-slate-500">No encontramos recetas para esta cocina.</p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
