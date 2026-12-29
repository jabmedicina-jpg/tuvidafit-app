"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { generateShoppingList } from "@/lib/shopping-server";

export async function regenerateList(weeklyMenuId:string):Promise<{error?:string;ok?:boolean}> {
  const supabase=createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) return {error:"No autenticado"};
  const result=await generateShoppingList(supabase,user.id,weeklyMenuId);
  if(result.error) return result;
  revalidatePath("/compras");
  return {ok:true};
}
