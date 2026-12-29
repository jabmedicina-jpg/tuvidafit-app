"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CATEGORY_ORDER,CATEGORY_LABEL,type Category } from "@/lib/shopping-list";
import { regenerateList } from "./actions";

type Item={id:string;category:string;name:string;quantity:string|null;checked:boolean};
const COLORS:Record<Category,{bg:string;fg:string}>={
  carnes_y_proteinas:{bg:"#FFF6DC",fg:"#805B12"},
  verduras:{bg:"#E7F5E9",fg:"#216B43"},
  frutas:{bg:"#FFF0DE",fg:"#845319"},
  lacteos:{bg:"#E8F4FF",fg:"#21689C"},
  almacen:{bg:"#E5F5F2",fg:"#246D62"},
  condimentos:{bg:"#F0F2F3",fg:"#173E53"},
};
export default function ComprasView({weeklyMenuId,items}:{weeklyMenuId:string;items:Item[]}) {
  const router=useRouter();
  const [local,setLocal]=useState(items);
  const [busy,setBusy]=useState<string|null>(null);
  const [error,setError]=useState<string|null>(null);
  useEffect(()=>{setLocal(items);},[items]);
  const grouped=useMemo(()=>{
    const m=new Map<Category,Item[]>();
    for(const cat of CATEGORY_ORDER)m.set(cat,[]);
    for(const item of local){
      const cat=(CATEGORY_ORDER as readonly string[]).includes(item.category)?item.category as Category:"almacen";
      m.get(cat)!.push(item);
    }
    return m;
  },[local]);
  async function toggle(item:Item) {
    if(busy)return;
    setBusy(item.id);setError(null);
    setLocal(prev=>prev.map(i=>i.id===item.id?{...i,checked:!i.checked}:i));
    try{
      const {data,error:err}=await createClient().from("shopping_list_items").update({checked:!item.checked}).eq("id",item.id).select("id").maybeSingle();
      if(err||!data)throw new Error("No se guardó");
    }catch{setLocal(prev=>prev.map(i=>i.id===item.id?{...i,checked:item.checked}:i));setError("No pudimos guardar la marca. Intentá nuevamente.");}
    finally{setBusy(null);}
  }
  async function refresh(){
    if(busy)return;
    setBusy("refresh");setError(null);
    try{const res=await regenerateList(weeklyMenuId);if(res.error)setError(res.error);else router.refresh();}
    catch{setError("No pudimos actualizar la lista.");}finally{setBusy(null);}
  }
  return <main className="min-h-screen bg-[#F8FBFC] px-4 pt-5 pb-24 sm:px-6">
    <div className="mx-auto max-w-5xl">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-[#173E53]">Lista de compras</h1><p className="mt-1 text-sm text-slate-500">{local.filter(i=>i.checked).length}/{local.length} marcados · esta semana</p></div>
        <button type="button" disabled={busy!==null} onClick={refresh} className="rounded-xl bg-[#216B43] px-3 py-2.5 text-xs font-bold text-white disabled:opacity-50">{busy==="refresh"?"Actualizando…":"Actualizar desde menú"}</button>
      </header>
      <p className="mb-4 rounded-xl bg-[#E8F4FF] p-3 text-xs leading-relaxed text-[#21689C]">Cantidades estimadas según las porciones del menú y el rendimiento declarado de cada receta (aún por validar). Revisá pesos crudos/cocidos, equivalencias y cantidades a gusto antes de comprar.</p>
      {error&&<p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {CATEGORY_ORDER.map(cat=>{
          const group=grouped.get(cat)??[],colors=COLORS[cat];
          if(!group.length)return null;
          return <section key={cat} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <h2 style={{background:colors.bg,color:colors.fg}} className="px-4 py-3 text-sm font-bold">{CATEGORY_LABEL[cat]} · {group.length}</h2>
            <div className="divide-y divide-slate-100 px-3">
              {group.map(i=><label key={i.id} className="flex items-start gap-3 py-3">
                <input type="checkbox" checked={i.checked} disabled={busy!==null} onChange={()=>toggle(i)} className="mt-1 h-4 w-4 accent-[#32945C]"/>
                <span className={`min-w-0 flex-1 text-sm ${i.checked?"line-through text-slate-400":"text-[#173E53]"}`}>
                  <span className="font-semibold">{i.name}</span>{i.quantity&&<span className="mt-0.5 block break-words text-xs text-slate-500">{i.quantity}</span>}
                </span>
              </label>)}
            </div>
          </section>;
        })}
      </div>
      {!local.length&&<p className="text-sm text-slate-500">Todavía no hay ingredientes disponibles.</p>}
    </div>
  </main>;
}
