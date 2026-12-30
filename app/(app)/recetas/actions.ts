"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function setRecipeFavorite(recipeId: string, favorite: boolean): Promise<{ ok: boolean; error?: string }> {
  if (typeof recipeId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(recipeId) || typeof favorite !== "boolean") {
    return { ok: false, error: "Receta no válida." };
  }
  const supabase = createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (!user || authError) return { ok: false, error: "Volvé a iniciar sesión." };

  const result = favorite
    ? await supabase.from("recipe_favorites").upsert(
        { user_id: user.id, recipe_id: recipeId },
        { onConflict: "user_id,recipe_id", ignoreDuplicates: true }
      )
    : await supabase.from("recipe_favorites").delete().eq("user_id", user.id).eq("recipe_id", recipeId);

  if (result.error) return { ok: false, error: "No pudimos guardar el cambio. Volvé a intentarlo." };
  revalidatePath("/recetas");
  revalidatePath("/recetas/" + recipeId);
  return { ok: true };
}
