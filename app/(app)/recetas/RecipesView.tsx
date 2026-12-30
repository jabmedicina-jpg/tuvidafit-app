"use client";

import { useEffect, useMemo, useState } from "react";
import RecipeImage from "../RecipeImage";
import RecipeActions from "./RecipeActions";
import { MEALS, ORIGINS, matchesRecipe, type CatalogRecipe } from "@/lib/recipe-catalog";

const fmt = (value: number) => Number(value).toLocaleString("es-AR", { maximumFractionDigits: 1 });
const chip = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold sm:text-sm";

export default function RecipesView({ recipes, initialOrigin, initialFavorites, favoritesAvailable }: {
  recipes: CatalogRecipe[];
  initialOrigin: string;
  initialFavorites: string[];
  favoritesAvailable: boolean;
}) {
  const [search, setSearch] = useState("");
  const [origin, setOrigin] = useState(initialOrigin);
  const [meal, setMeal] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState(() => new Set(initialFavorites));
  useEffect(() => setFavoriteIds(new Set(initialFavorites)), [initialFavorites]);
  useEffect(() => setOrigin(initialOrigin), [initialOrigin]);
  const shown = useMemo(() => recipes.filter(r => matchesRecipe(r, { search, origin, meal, favoritesOnly }, favoriteIds)), [recipes, search, origin, meal, favoritesOnly, favoriteIds]);
  const filtered = Boolean(search.trim() || origin || meal || favoritesOnly);
  function reset() { setSearch(""); setOrigin(""); setMeal(""); setFavoritesOnly(false); }
  function favoriteChanged(id: string, value: boolean) {
    setFavoriteIds(prev => {
      const next = new Set(prev);
      if (value) next.add(id); else next.delete(id);
      return next;
    });
  }

  return (
    <>
      <div className="mb-4 space-y-3 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm sm:p-4">
        <label htmlFor="recipe-search" className="sr-only">Buscar por receta o ingrediente</label>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FBFC] px-3 focus-within:border-[#216B43]">
          <svg className="shrink-0 text-slate-500" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4" strokeLinecap="round"/></svg>
          <input id="recipe-search" value={search} onChange={e => setSearch(e.target.value)} type="search" placeholder="Buscar nombre o ingrediente"
            className="min-w-0 flex-1 bg-transparent py-3 text-base text-[#173E53] outline-none" />
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[145px] flex-1">
            <label htmlFor="recipe-meal" className="mb-1 block text-xs font-semibold text-[#173E53]">Tipo de comida</label>
            <select id="recipe-meal" value={meal} onChange={e => setMeal(e.target.value)}
              className="w-full min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#173E53]">
              <option value="">Todas las comidas</option>
              {MEALS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>
          <button type="button" disabled={!favoritesAvailable} onClick={() => setFavoritesOnly(v => !v)} aria-pressed={favoritesOnly}
            className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-semibold disabled:opacity-50 ${favoritesOnly ? "border-rose-200 bg-rose-50 text-rose-700" : "border-slate-200 text-[#173E53]"}`}>
            <span aria-hidden="true">{favoritesOnly ? "♥" : "♡"}</span> Favoritas ({favoriteIds.size})
          </button>
        </div>
        {!favoritesAvailable && <p role="status" className="text-xs text-slate-500">No pudimos cargar tus favoritas. El resto del catálogo sigue disponible.</p>}
        <div className="flex flex-wrap gap-2" aria-label="Filtrar por cocina" role="group">
          <button type="button" aria-pressed={!origin} onClick={() => setOrigin("")} className={chip} style={{ backgroundColor: !origin ? "#216B43" : "#E5F5F2", color: !origin ? "#fff" : "#246D62" }}>Todas</button>
          {Object.entries(ORIGINS).map(([value, item]) =>
            <button type="button" key={value} aria-pressed={origin === value} onClick={() => setOrigin(value)} className={chip}
              style={{ backgroundColor: origin === value ? "#216B43" : item.bg, color: origin === value ? "#fff" : item.fg }}>
              <span aria-hidden="true">{item.emoji}</span>{item.label}
            </button>)}
        </div>
      </div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" className="text-xs font-semibold text-[#216B43]">{shown.length} de {recipes.length} recetas</p>
        {filtered && <button type="button" onClick={reset} className="min-h-10 rounded-lg px-2 text-xs font-semibold text-[#216B43] underline">Limpiar filtros</button>}
        <p className="w-full text-xs text-slate-500 sm:w-auto">Imágenes ilustrativas · valores estimados por porción</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(r => {
          const cuisine = ORIGINS[r.origin] ?? { label: r.origin, emoji: "", bg: "#E7F5E9", fg: "#216B43" };
          return (
            <article key={r.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
              <a href={`/recetas/${r.id}`} className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#216B43]">
                <RecipeImage src={r.image_url} name={r.name} className="aspect-[3/2] w-full" />
              </a>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <span className="self-start rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ backgroundColor: cuisine.bg, color: cuisine.fg }}>{cuisine.emoji} {cuisine.label}</span>
                <h2 className="text-base font-bold leading-snug text-[#173E53]"><a href={`/recetas/${r.id}`}>{r.name}</a></h2>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#216B43]">{fmt(r.calories)} kcal</span>
                  {r.prep_minutes != null && <span className="text-xs text-slate-500">{r.prep_minutes} min</span>}
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  {[
                    { value: r.protein_g, label: "Proteínas", classes: "bg-[#E7F5E9] text-[#216B43]" },
                    { value: r.carbs_g, label: "Carbos", classes: "bg-[#E8F4FF] text-[#21689C]" },
                    { value: r.fat_g, label: "Grasas", classes: "bg-[#FFF6DC] text-[#805B12]" },
                  ].map(m => <div key={m.label} className={`rounded-xl px-1 py-2 ${m.classes}`}><p className="text-sm font-bold">{fmt(m.value)} g</p><p className="text-[10px]">{m.label}</p></div>)}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {r.gluten_free && <span className="rounded-full bg-slate-50 px-2 py-1 text-[10px] text-slate-600">Sin gluten declarado (sin validar)</span>}
                  {r.vegan && <span className="rounded-full bg-[#E7F5E9] px-2 py-1 text-[10px] text-[#216B43]">Vegana</span>}
                  {!r.vegan && r.vegetarian && <span className="rounded-full bg-[#E7F5E9] px-2 py-1 text-[10px] text-[#216B43]">Vegetariana</span>}
                  {r.lactose_free && <span className="rounded-full bg-[#E8F4FF] px-2 py-1 text-[10px] text-[#21689C]">Sin lactosa declarada</span>}
                </div>
                <RecipeActions recipe={r} initialFavorite={favoriteIds.has(r.id)} available={favoritesAvailable} onFavoriteChange={favoriteChanged} />
                <a href={`/recetas/${r.id}`} className="border-t border-slate-100 pt-3 text-xs font-bold text-[#216B43]">Ver preparación →</a>
              </div>
            </article>
          );
        })}
      </div>
      {shown.length === 0 && <div className="rounded-xl bg-white p-5 text-center text-sm text-slate-500">
        {favoritesOnly && favoriteIds.size === 0 ? "Todavía no guardaste ninguna receta. Tocá el corazón de una receta para agregarla." : "No encontramos recetas con estos filtros."}
        {filtered && <button type="button" onClick={reset} className="mt-3 block w-full font-semibold text-[#216B43]">Ver todas las recetas</button>}
      </div>}
    </>
  );
}
