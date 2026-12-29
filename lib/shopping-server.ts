import "server-only";
import { createClient } from "@/lib/supabase/server";
import { activeMenu, compatibleRows, menuContext, menuRows } from "@/lib/menu-server";
import { aggregateIngredients } from "@/lib/shopping-list";

export async function generateShoppingList(supabase:ReturnType<typeof createClient>,userId:string,weeklyMenuId:string) {
  const {data:weekly,error}=await activeMenu(supabase,userId);
  if(error||!weekly||weekly.id!==weeklyMenuId) return {error:"No encontramos tu menú de esta semana."};
  const ctx=await menuContext(supabase,userId);
  if("error" in ctx) return {error:ctx.error??"Revisá tu perfil antes de generar la lista."};
  const read=await menuRows(supabase,weeklyMenuId);
  if(read.error||!read.rows.length||!compatibleRows(read.rows,ctx.byId,ctx.prefs))
    return {error:"El menú no está disponible o no coincide con tu perfil. Regeneralo antes de actualizar la lista."};
  // No presentar como completa una lista derivada de un menú incompleto.
  for(let day=0;day<7;day++){
    const meals=read.rows.filter(r=>r.day_of_week===day);
    if(!["desayuno","almuerzo","merienda","cena"].every(t=>meals.filter(m=>m.meal_type===t).length===1))
      return {error:"El menú semanal está incompleto. Revisalo antes de generar la lista."};
  }
  const items=aggregateIngredients(read.rows.map(row=>{
    const recipe=ctx.byId.get(row.recipe_id)!;
    return {ingredients:recipe.ingredients,factor:Number(row.portion_multiplier)/Number(recipe.servings)};
  }));
  if(!items.length) return {error:"No hay ingredientes disponibles. La lista anterior no se modificó."};
  const expected=read.rows.map(r=>({id:r.id,recipe_id:r.recipe_id,portion_multiplier:Number(r.portion_multiplier)})).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const {error:syncError}=await supabase.rpc("sync_shopping_v2",{p_menu:weeklyMenuId,p_expected:expected,p_items:items});
  if(syncError) return {error:"No pudimos sincronizar la lista. Volvé a cargar el menú y reintentá."};
  return {ok:true};
}
