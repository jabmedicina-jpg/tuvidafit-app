import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentWeekStart } from "@/lib/menu";
import { activeMenu, compatibleRows, menuContext, menuRows, savePlan } from "@/lib/menu-server";
import MenuView from "./MenuView";

function ErrorView({message}:{message:string}) {
  return <main className="bg-[#F8FBFC] px-5 pt-6 pb-24">
    <h1 className="text-2xl font-bold text-[#173E53]">Mi Menú</h1>
    <p className="mt-4 rounded-2xl border border-amber-200 bg-[#FFF6DC] p-4 text-sm text-[#805B12]">{message}</p>
    <a href="/perfil" className="mt-4 inline-block text-sm font-bold text-[#216B43]">Revisar mi perfil →</a>
  </main>;
}
export default async function MenuPage() {
  const supabase=createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  const ctx=await menuContext(supabase,user.id);
  if("error" in ctx) return <ErrorView message={ctx.error??"No pudimos preparar tu menú."}/>;
  const {data:weekly,error}=await activeMenu(supabase,user.id);
  if(error) return <ErrorView message="No pudimos cargar tu menú. No se modificaron los datos." />;
  let menuId=weekly?.id as string|undefined;
  let version=Number(weekly?.planner_version??1);
  let warning:string|null=null;
  if(!menuId) {
    const saved=await savePlan(supabase,ctx,false);
    if(saved.error) warning=saved.error;
    else { menuId=saved.id; version=2; }
  }
  const read=menuId?await menuRows(supabase,menuId):{rows:[],error:null};
  if(read.error) return <ErrorView message="No pudimos cargar las comidas. Intentá nuevamente." />;
  const compatible=compatibleRows(read.rows,ctx.byId,ctx.prefs);
  if(!compatible) warning="El menú guardado ya no coincide con tu perfil o la biblioteca actual. Regeneralo para ver opciones compatibles. No se borró tu menú anterior.";
  const days=Array.from({length:7},(_,dayIndex)=>({
    dayIndex,
    meals:(compatible?read.rows:[]).filter(r=>r.day_of_week===dayIndex)
      .sort((a,b)=>a.meal_order-b.meal_order)
      .map(r=>({menuItemId:r.id,mealType:r.meal_type,mealOrder:r.meal_order,portion:Number(r.portion_multiplier),recipe:ctx.byId.get(r.recipe_id)??null}))
  }));
  return <MenuView days={days} target={ctx.nutrition} weekStart={currentWeekStart()} version={version} warning={warning}/>;
}
