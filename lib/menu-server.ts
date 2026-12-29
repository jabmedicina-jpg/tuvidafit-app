import "server-only";
import { createClient } from "@/lib/supabase/server";
import { checkedNutrition } from "@/lib/nutrition";
import { currentWeekStart, preferenceBlock, RECIPE_MENU_SELECT, generateWeeklyMenu,
  compatibleRecipe, validPortion, type MenuPreferences, type RecipeForMenu, type MealType } from "@/lib/menu";
type Client = ReturnType<typeof createClient>;

export type MenuItemRow = { id:string; weekly_menu_id:string; day_of_week:number; meal_type:MealType; meal_order:number; recipe_id:string; portion_multiplier:number };
export async function menuContext(supabase: Client, userId: string) {
  const {data:profile,error}=await supabase.from("profiles")
    .select("age,sex,height_cm,weight_kg,activity_level,goal,diet_restrictions,cuisine_pref,allergies,excluded_foods")
    .eq("id",userId).maybeSingle();
  if(error) return {error:"No pudimos cargar tu perfil."} as const;
  const nutrition=checkedNutrition(profile);
  if(!nutrition) return {error:"Revisá tu perfil. La planificación automática es solo para adultos con datos válidos y estimaciones dentro de los límites del prototipo."} as const;
  const prefs:MenuPreferences={restrictions:profile?.diet_restrictions??[], cuisinePref:profile?.cuisine_pref??"ambas",
    allergies:profile?.allergies??null,excludedFoods:profile?.excluded_foods??null};
  const blocked=preferenceBlock(prefs);
  if(blocked) return {error:blocked} as const;
  const {data,error:recipeError}=await supabase.from("recipes").select(RECIPE_MENU_SELECT);
  if(recipeError||!data) return {error:"No pudimos cargar la biblioteca de recetas."} as const;
  const recipes=data as RecipeForMenu[];
  return {nutrition,prefs,recipes,byId:new Map(recipes.map(r=>[r.id,r]))} as const;
}
export async function activeMenu(supabase:Client,userId:string) {
  return supabase.from("weekly_menus").select("id,planner_version").eq("user_id",userId).eq("week_start",currentWeekStart()).maybeSingle();
}
export async function menuRows(supabase:Client,menuId:string) {
  const {data,error}=await supabase.from("menu_items").select("id,weekly_menu_id,day_of_week,meal_type,meal_order,recipe_id,portion_multiplier").eq("weekly_menu_id",menuId);
  return {rows:(data??[]) as MenuItemRow[],error};
}
export function compatibleRows(rows:MenuItemRow[],byId:Map<string,RecipeForMenu>,prefs:MenuPreferences) {
  return rows.every(row=>{
    const r=byId.get(row.recipe_id);
    return r && compatibleRecipe(r,row.meal_type,prefs)&&validPortion(r,Number(row.portion_multiplier));
  });
}
export async function savePlan(supabase:Client,ctx:Exclude<Awaited<ReturnType<typeof menuContext>>,{error:string}>,replace:boolean) {
  const rows=generateWeeklyMenu(ctx.recipes,ctx.nutrition,ctx.prefs);
  if(!rows) return {error:"No hay suficientes recetas compatibles para completar los siete días. No se modificó tu menú."};
  const {data,error}=await supabase.rpc("save_menu_v2",{p_week:currentWeekStart(),p_rows:rows,p_replace:replace});
  if(error||!data) return {error:"No pudimos guardar el menú. Verificá que la actualización SQL esté aplicada."};
  return {id:data as string};
}
