"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import RecipeImage from "../RecipeImage";
import { DAY_LABEL, slotLabel, todayIndex, totalNutrition, scaledNutrition, type MealType, type RecipeForMenu } from "@/lib/menu";
import type { NutritionResult } from "@/lib/nutrition";
import { changeRecipe, regenerateMenu } from "./actions";

type Meal = {menuItemId:string; mealType:MealType; mealOrder:number; portion:number; recipe:RecipeForMenu|null};
type Day = {dayIndex:number;meals:Meal[]};
const STYLES:Record<MealType,{bg:string;fg:string;icon:string}> = {
  desayuno:{bg:"#FFF6DC",fg:"#805B12",icon:"☕"},
  almuerzo:{bg:"#E7F5E9",fg:"#216B43",icon:"🍽️"},
  merienda:{bg:"#E8F4FF",fg:"#21689C",icon:"🍎"},
  cena:{bg:"#E5F5F2",fg:"#246D62",icon:"🌙"},
  snack:{bg:"#FDF1CE",fg:"#805B12",icon:"🥜"},
};
const fmt=(n:number,digits=0)=>Number(n).toLocaleString("es-AR",{maximumFractionDigits:digits});
function dateFor(start:string,i:number) {const d=new Date(start+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+i);return d;}
const dateLabel=(d:Date,options:Intl.DateTimeFormatOptions)=>d.toLocaleDateString("es-AR",{...options,timeZone:"UTC"});

export default function MenuView({days,target,weekStart,version,warning}:{
  days:Day[];target:NutritionResult;weekStart:string;version:number;warning:string|null
}) {
  const router=useRouter();
  const [selected,setSelected]=useState(()=>todayIndex(weekStart));
  const [busy,setBusy]=useState<string|null>(null);
  const [error,setError]=useState<string|null>(null);
  const [confirm,setConfirm]=useState(false);
  const meals=days[selected]?.meals??[];
  const totals=totalNutrition(meals.flatMap(m=>m.recipe?[{recipe:m.recipe,portion:m.portion}]:[]));
  const coverage=target.calories>0?100*totals.calories/target.calories:0;
  const difference=totals.calories-target.calories;
  const complete=["desayuno","almuerzo","merienda","cena"].every(t=>meals.some(m=>m.mealType===t&&m.recipe));
  const macros=[
    {label:"Proteínas",value:totals.protein_g,target:target.protein_g,bg:"#E7F5E9",fg:"#216B43"},
    {label:"Carbohidratos",value:totals.carbs_g,target:target.carbs_g,bg:"#E8F4FF",fg:"#21689C"},
    {label:"Grasas",value:totals.fat_g,target:target.fat_g,bg:"#FFF6DC",fg:"#805B12"}
  ];
  async function run(id:string,action:()=>Promise<{error?:string;ok?:boolean}>) {
    if(busy) return;
    setBusy(id);setError(null);
    try {
      const res=await action();
      if(res.error) setError(res.error);
      else {setConfirm(false);router.refresh();}
    } catch {setError("No pudimos completar la operación. Volvé a intentarlo.");}
    finally {setBusy(null);}
  }
  return <main className="min-h-screen bg-[#F8FBFC] px-4 pt-5 pb-24 sm:px-6">
    <div className="mx-auto max-w-5xl">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#173E53] sm:text-3xl">Mi Menú</h1>
          <p className="mt-1 text-xs font-medium text-[#216B43]">Semana del {dateLabel(dateFor(weekStart,0),{day:"2-digit",month:"2-digit"})} al {dateLabel(dateFor(weekStart,6),{day:"2-digit",month:"2-digit"})}</p>
        </div>
        <button type="button" disabled={busy!==null} onClick={()=>setConfirm(true)} className="rounded-xl bg-[#216B43] px-3 py-2.5 text-xs font-semibold text-white disabled:opacity-50">
          {busy==="regenerate"?"Generando…":"Regenerar semana"}
        </button>
      </header>
      {confirm && <div role="alert" className="mb-4 rounded-xl border border-amber-200 bg-[#FFF6DC] p-3 text-sm text-[#805B12]">
        <p>Esto reemplaza las comidas guardadas de esta semana. La lista de compras se sincronizará al abrirla. ¿Continuar?</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button disabled={busy!==null} onClick={()=>run("regenerate",regenerateMenu)} className="rounded-lg bg-[#216B43] px-3 py-2 font-bold text-white disabled:opacity-50">Confirmar</button>
          <button disabled={busy!==null} onClick={()=>setConfirm(false)} className="rounded-lg border border-amber-300 px-3 py-2 font-semibold">Cancelar</button>
        </div>
      </div>}
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {warning && <p role="status" className="mb-4 rounded-xl bg-[#FFF6DC] p-3 text-sm text-[#805B12]">{warning}</p>}
      {version<2 && meals.length>0 && <p className="mb-4 rounded-xl bg-[#E8F4FF] p-3 text-xs text-[#21689C]">Estás viendo el menú anterior. Regenerá la semana si querés probar porciones y colaciones personalizadas.</p>}
      <div className="mb-4 grid grid-cols-7 gap-1.5">
        {DAY_LABEL.map((label,i)=><button key={label} type="button" onClick={()=>setSelected(i)} aria-pressed={selected===i}
          className={`flex min-w-0 flex-col items-center rounded-xl px-1 py-2.5 ${selected===i?"bg-[#216B43] text-white":"bg-[#E7F5E9] text-[#216B43]"}`}>
          <span className="text-[10px] font-semibold sm:text-xs">{label.slice(0,3)}</span>
          <span className="mt-1 text-base font-bold">{dateFor(weekStart,i).getUTCDate()}</span>
        </button>)}
      </div>
      <section className="mb-4 rounded-2xl border border-[#DDECE2] bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div><h2 className="text-base font-bold text-[#173E53]">Resumen del menú</h2>
            <p className="mt-1 text-xs capitalize text-slate-500">{dateLabel(dateFor(weekStart,selected),{weekday:"long",day:"numeric",month:"long"})}</p></div>
          <span className="rounded-full bg-[#E8F4FF] px-2.5 py-1 text-[11px] font-semibold text-[#21689C]">Estimación</span>
        </div>
        {meals.length>0 ? <>
          <div className="mt-3 flex items-end justify-between gap-2">
            <p><span className="text-3xl font-bold tracking-tight text-[#173E53]">{fmt(totals.calories)}</span><span className="ml-1 text-xs text-slate-500">/ {fmt(target.calories)} kcal</span></p>
            <span className="text-sm font-bold text-[#173E53]">{fmt(coverage)}%</span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#E7F5E9]" role="meter" aria-label="Relación estimada del menú con el objetivo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0,Math.min(100,Math.round(coverage)))} aria-valuetext={fmt(coverage)+"%"}>
            <div className="h-full rounded-full" style={{width:`${Math.max(0,Math.min(100,coverage))}%`,backgroundColor:Math.abs(coverage-100)<=5?"#32945C":"#D99A36"}}/>
          </div>
          <p className="mt-2 text-xs text-slate-600">{!complete?"El menú está incompleto. ":Math.abs(coverage-100)>5?`El menú está fuera del margen buscado: ${fmt(Math.abs(difference))} kcal ${difference<0?"por debajo":"por encima"} de la estimación. `:"El menú se aproxima al objetivo estimado. "}{!complete||Math.abs(coverage-100)>5?"No se considera un plan nutricional completo; requiere revisión.":""}</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {macros.map(m=><div key={m.label} style={{background:m.bg,color:m.fg}} className="min-w-0 rounded-xl px-1 py-3 text-center">
              <p className="text-base font-bold">{fmt(m.value,1)} g</p>
              <p className="text-[10px]">de {fmt(m.target)} g</p>
              <p className="mt-1 break-words text-[10px] font-semibold">{m.label}</p>
            </div>)}
          </div>
        </>:<p className="mt-3 text-sm text-slate-500">Todavía no hay comidas disponibles para este día.</p>}
        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">Borrador orientativo. Los datos de las recetas y la base de sus porciones aún requieren validación profesional. Son comidas planificadas, no consumidas. No reemplaza una consulta nutricional.</p>
      </section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-1"><h2 className="text-base font-bold text-[#173E53]">Tus comidas</h2><p className="text-xs text-slate-500">Imágenes ilustrativas</p></div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {meals.map(meal=>{
          const r=meal.recipe, style=STYLES[meal.mealType];
          const n=r?scaledNutrition(r,meal.portion):null;
          return <article key={meal.menuItemId} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className="flex items-center gap-3 px-4 py-2.5" style={{background:style.bg,color:style.fg}}>
              <span className="text-xl" aria-hidden="true">{style.icon}</span>
              <p className="flex-1 text-xs font-bold uppercase tracking-wide">{slotLabel(meal.mealOrder,meal.mealType)}</p>
              <span className="text-xs font-semibold">{fmt(meal.portion,2)} {meal.portion===1?"porción":"porciones"}</span>
            </div>
            {r && n ? <div className="p-4">
              <div className="flex gap-3">
                <RecipeImage src={r.image_url} name={r.name} className="h-[84px] w-[112px] shrink-0 rounded-xl sm:h-[92px] sm:w-[138px]" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold leading-snug text-[#173E53]">{r.name}</h3>
                  <p className="mt-2 text-sm font-bold text-[#216B43]">{fmt(n.calories)} kcal {r.prep_minutes!=null&&<span className="ml-2 text-xs font-normal text-slate-500">· {r.prep_minutes} min (receta base)</span>}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[[n.protein_g,"Proteínas","#E7F5E9","#216B43"],[n.carbs_g,"Carbos","#E8F4FF","#21689C"],[n.fat_g,"Grasas","#FFF6DC","#805B12"]].map(([value,label,bg,fg])=><div key={String(label)} style={{background:String(bg),color:String(fg)}} className="rounded-lg p-2 text-center">
                  <p className="text-sm font-bold">{fmt(Number(value),1)} g</p><p className="text-[10px]">{label}</p>
                </div>)}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <a href={`/recetas/${r.id}?menuItem=${encodeURIComponent(meal.menuItemId)}`} className="py-2 text-xs font-bold text-[#216B43]">Ver preparación →</a>
                <button type="button" disabled={busy!==null} onClick={()=>run(meal.menuItemId,()=>changeRecipe(meal.menuItemId))} className="rounded-xl bg-[#E7F5E9] px-3 py-2.5 text-xs font-semibold text-[#216B43] disabled:opacity-50">{busy===meal.menuItemId?"Cambiando…":"Cambiar receta"}</button>
              </div>
            </div>:<p className="p-4 text-sm text-slate-500">Receta no disponible.</p>}
          </article>;
        })}
      </div>
      <a href="/compras" className="mt-5 block rounded-xl bg-[#216B43] p-3 text-center text-sm font-bold text-white">Ver lista de compras →</a>
    </div>
  </main>;
}
