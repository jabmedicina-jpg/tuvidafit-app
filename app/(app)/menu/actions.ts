"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { pickAlternative, type RecipeForMenu } from "@/lib/menu";
import { activeMenu, compatibleRows, menuContext, menuRows, savePlan } from "@/lib/menu-server";

export async function regenerateMenu() {
  const supabase=createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) return {error:"No autenticado"};
  const ctx=await menuContext(supabase,user.id);
  if("error" in ctx) return {error:ctx.error??"No pudimos cargar tu perfil."};
  const saved=await savePlan(supabase,ctx,true);
  if(saved.error) return {error:saved.error};
  revalidatePath("/menu"); revalidatePath("/compras"); revalidatePath("/dashboard");
  return {ok:true};
}

export async function changeRecipe(menuItemId:string) {
  const supabase=createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) return {error:"No autenticado"};
  const ctx=await menuContext(supabase,user.id);
  if("error" in ctx) return {error:ctx.error??"No pudimos cargar tu perfil."};
  const {data:weekly,error}=await activeMenu(supabase,user.id);
  if(error||!weekly) return {error:"No encontramos tu menú de esta semana."};
  const read=await menuRows(supabase,weekly.id);
  if(read.error||!compatibleRows(read.rows,ctx.byId,ctx.prefs)) return {error:"Regenerá el menú para adaptarlo a tu perfil actual."};
  const item=read.rows.find(r=>r.id===menuItemId);
  if(!item) return {error:"La comida ya no está en tu menú actual."};
  const siblings=read.rows.filter(r=>r.day_of_week===item.day_of_week&&r.id!==item.id)
    .map(r=>({recipe:ctx.byId.get(r.recipe_id) as RecipeForMenu,portion:Number(r.portion_multiplier)}));
  const alternative=pickAlternative(ctx.recipes,item.meal_type,ctx.nutrition,ctx.prefs,item.recipe_id,siblings,item.meal_order);
  if(!alternative) return {error:"No hay otra receta compatible para esta comida."};
  const {error:updateError}=await supabase.rpc("change_menu_item_v2",{
    p_item:item.id,p_old:item.recipe_id,p_old_portion:Number(item.portion_multiplier),
    p_new:alternative.recipe.id,p_portion:alternative.portion
  });
  if(updateError) return {error:"No pudimos cambiar la receta. Actualizá la página e intentá nuevamente."};
  revalidatePath("/menu"); revalidatePath("/compras"); revalidatePath("/dashboard");
  return {ok:true};
}
