"use client";

import { useEffect, useState } from "react";
import { recipeShareText, type RecipeShare } from "@/lib/recipe-catalog";
import { setRecipeFavorite } from "./actions";

export default function RecipeActions({ recipe, initialFavorite, available, onFavoriteChange, detail = false }: {
  recipe: RecipeShare;
  initialFavorite: boolean;
  available: boolean;
  onFavoriteChange?: (id: string, value: boolean) => void;
  detail?: boolean;
}) {
  const [favorite, setFavorite] = useState(initialFavorite);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setFavorite(initialFavorite), [initialFavorite]);

  async function toggle() {
    if (busy || !available) return;
    const next = !favorite;
    setBusy(true);
    setError("");
    try {
      const result = await setRecipeFavorite(recipe.id, next);
      if (!result.ok) {
        setError(result.error ?? "No pudimos guardar el cambio.");
      } else {
        setFavorite(next);
        onFavoriteChange?.(recipe.id, next);
      }
    } catch {
      setError("No pudimos guardar el cambio. Revisá tu conexión.");
    } finally {
      setBusy(false);
    }
  }
  const share = "https://wa.me/?text=" + encodeURIComponent(recipeShareText(recipe));
  return (
    <div className={detail ? "mb-4" : "mt-auto"}>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={toggle} disabled={busy || !available}
          aria-label={favorite ? "Quitar de favoritas: " + recipe.name : "Guardar en favoritas: " + recipe.name}
          aria-pressed={favorite}
          className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-semibold disabled:opacity-50 ${favorite ? "border-rose-200 bg-rose-50 text-rose-700" : "border-slate-200 bg-white text-[#173E53]"}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill={favorite ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 8.6c0 4.3-5.2 7.9-8.8 11.4-3.6-3.5-8.8-7.1-8.8-11.4C3.2 3.7 9 2.2 12 6.2c3-4 8.8-2.5 8.8 2.4Z"/></svg>
          {busy ? "Guardando…" : favorite ? "Guardada" : "Favorita"}
        </button>
        <a href={share} target="_blank" rel="noopener noreferrer" aria-label={"Compartir por WhatsApp: " + recipe.name}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#C8E5D3] bg-[#E7F5E9] px-2 py-2 text-xs font-semibold text-[#216B43]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.5 6.6-4m-6.6 7 6.6 4"/></svg>
          WhatsApp
        </a>
      </div>
      {detail && <p className="mt-1.5 text-xs text-slate-500">Se comparte la receta base, sin datos personales ni porciones de tu menú.</p>}
      {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
      {detail && !available && <p role="status" className="mt-2 text-xs text-slate-500">Favoritas temporalmente no disponibles.</p>}
    </div>
  );
}
