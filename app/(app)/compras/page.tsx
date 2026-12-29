import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { activeMenu } from "@/lib/menu-server";
import { generateShoppingList } from "@/lib/shopping-server";
import ComprasView from "./ComprasView";

function Message({message}:{message:string}) {return <main className="bg-[#F8FBFC] px-5 pt-6 pb-24"><h1 className="text-2xl font-bold text-[#173E53]">Lista de compras</h1><p role="status" className="mt-4 rounded-xl bg-[#FFF6DC] p-4 text-sm text-[#805B12]">{message}</p><a href="/menu" className="mt-4 inline-block text-sm font-bold text-[#216B43]">Ir a Mi Menú →</a></main>;}
export default async function ComprasPage() {
  const supabase=createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  const {data:weekly,error}=await activeMenu(supabase,user.id);
  if(error) return <Message message="No pudimos consultar tu menú. Intentá nuevamente."/>;
  if(!weekly) return <Message message="Primero generá tu menú semanal." />;
  const sync=await generateShoppingList(supabase,user.id,weekly.id);
  if(sync.error) return <Message message={sync.error}/>;
  const {data:items,error:readError}=await supabase.from("shopping_list_items")
    .select("id,category,name,quantity,checked").eq("weekly_menu_id",weekly.id).eq("user_id",user.id).order("category").order("name");
  if(readError) return <Message message="No pudimos leer tu lista. Volvé a intentar."/>;
  return <ComprasView weeklyMenuId={weekly.id} items={(items??[]).map(i=>({...i,checked:i.checked===true}))}/>;
}
