// Planificador de borradores de menú. Los nutrientes se interpretan por porción
// individual; los ingredientes de la receta corresponden a servings porciones.
// Esta convención provisional requiere auditoría de la biblioteca.
import type { NutritionResult } from "./nutrition";

export type MealType = "desayuno" | "almuerzo" | "merienda" | "cena" | "snack";
export const MEAL_TYPES: MealType[] = ["desayuno", "almuerzo", "merienda", "cena", "snack"];
export const MEAL_LABEL: Record<MealType, string> = {
  desayuno: "Desayuno", almuerzo: "Almuerzo", merienda: "Merienda", cena: "Cena", snack: "Colación",
};
export const DAY_LABEL = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
export const SLOT_TYPES: Record<number, MealType> = {
  1: "desayuno", 2: "snack", 3: "almuerzo", 4: "merienda", 5: "snack", 6: "cena",
};
export function slotLabel(order: number, type: MealType) {
  return type === "snack" ? order === 5 ? "Colación de tarde" : order === 2 ? "Colación de mañana" : "Colación" : MEAL_LABEL[type];
}
export type IngredientLine = { item: string; cantidad?: string };
export type RecipeForMenu = {
  id: string; name: string; origin: string; calories: number;
  protein_g: number; carbs_g: number; fat_g: number; prep_minutes: number | null;
  gluten_free: boolean | null; vegetarian: boolean | null; vegan: boolean | null;
  lactose_free: boolean | null; meal_types: string[] | null;
  servings: number | null; ingredients: IngredientLine[];
  min_portion: number; max_portion: number; image_url: string | null;
  allergens: string[] | null; allergens_verified: boolean;
};
export const RECIPE_MENU_SELECT = "id,name,origin,calories,protein_g,carbs_g,fat_g,prep_minutes,gluten_free,vegetarian,vegan,lactose_free,meal_types,servings,ingredients,min_portion,max_portion,image_url,allergens,allergens_verified";
export type CuisinePref = "argentina" | "brasil" | "ambas" | "todas" | null;
export type MenuPreferences = {
  restrictions: string[]; cuisinePref: CuisinePref; allergies: string | null; excludedFoods: string | null;
};
export type PlannedMeal = {
  day_of_week: number; meal_order: number; meal_type: MealType; recipe_id: string; portion_multiplier: number;
};
export type Totals = { calories: number; protein_g: number; carbs_g: number; fat_g: number };
const ZERO: Totals = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
const KEYS = ["calories", "protein_g", "carbs_g", "fat_g"] as const;
export function scaledNutrition(recipe: Totals, portion: number): Totals {
  return { calories: Number(recipe.calories)*portion, protein_g: Number(recipe.protein_g)*portion,
    carbs_g: Number(recipe.carbs_g)*portion, fat_g: Number(recipe.fat_g)*portion };
}
function add(a: Totals, b: Totals): Totals {
  return { calories:a.calories+b.calories, protein_g:a.protein_g+b.protein_g, carbs_g:a.carbs_g+b.carbs_g, fat_g:a.fat_g+b.fat_g };
}
export function totalNutrition(meals: {recipe: Totals; portion: number}[]): Totals {
  return meals.reduce((sum, m) => add(sum, scaledNutrition(m.recipe,m.portion)), {...ZERO});
}
export function normalizeText(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
}
export function preferenceBlock(prefs: MenuPreferences): string | null {
  // No inferir seguridad médica por texto libre ni por una bandera no auditada.
  if (prefs.allergies?.trim() && !/^(ninguna?|no|sin alergias|ninguno)$/i.test(prefs.allergies.trim()))
    return "El menú automático está pausado: las alergias necesitan revisión profesional de ingredientes y contaminación cruzada.";
  if (prefs.restrictions.includes("sin_gluten"))
    return "El menú automático para celiaquía está pausado hasta validar ingredientes certificados y contaminación cruzada.";
  if (prefs.restrictions.some(r => !["vegetariano","vegano","sin_lactosa"].includes(r)))
    return "Hay restricciones que todavía necesitan revisión antes de generar el menú.";
  if (prefs.cuisinePref && !["argentina","brasil","ambas","todas"].includes(prefs.cuisinePref))
    return "Revisá tu preferencia gastronómica.";
  return null;
}
function matchesCuisine(r: RecipeForMenu, pref: CuisinePref) {
  if (!pref || pref === "todas") return true;
  return pref === "ambas" ? ["argentina","brasil"].includes(r.origin) : r.origin === pref;
}
function portionLimits(r: RecipeForMenu): [number, number] {
  // Límites de ajuste conservadores del prototipo; no reemplazan revisión.
  return [Math.max(0.75, Number(r.min_portion)), Math.min(1.5, Number(r.max_portion))];
}
export function compatibleRecipe(r: RecipeForMenu, type: MealType, prefs: MenuPreferences) {
  if (preferenceBlock(prefs)) return false;
  if (!(r.meal_types ?? []).includes(type) || !matchesCuisine(r,prefs.cuisinePref)) return false;
  if (prefs.restrictions.includes("vegano") && r.vegan !== true) return false;
  if (prefs.restrictions.includes("vegetariano") && r.vegetarian !== true && r.vegan !== true) return false;
  if (prefs.restrictions.includes("sin_lactosa") && r.lactose_free !== true) return false;
  if (!Array.isArray(r.ingredients) || !r.ingredients.length || r.ingredients.some(i => !i || typeof i.item !== "string" || !i.item.trim())) return false;
  const excluded = normalizeText(prefs.excludedFoods ?? "").split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean);
  const haystack = normalizeText([r.name, ...r.ingredients.map(i=>i.item)].join(" "));
  if (excluded.some(s=>haystack.includes(s))) return false;
  const [lo,hi] = portionLimits(r);
  return Number.isFinite(lo) && Number.isFinite(hi) && lo <= hi &&
    Number.isInteger(Number(r.servings)) && Number(r.servings)>0 &&
    KEYS.every(k=>r[k]!=null && Number.isFinite(Number(r[k])) && Number(r[k])>=0) && Number(r.calories)>0;
}
export function validPortion(r: RecipeForMenu, portion: number) {
  const [lo,hi] = portionLimits(r);
  return Number.isFinite(portion) && portion >= lo && portion <= hi;
}
// Compartimentos de tiempo, no prescripción de distribución alimentaria.
const PATTERNS: number[][] = [[1,3,4,6],[1,2,3,4,6],[1,3,4,5,6],[1,2,3,4,5,6]];
const SHARES: Record<number,number> = {1: 0.21,2:0.09,3:0.29,4:0.13,5:0.09,6:0.19};
function shares(slots: number[]) {
  const sum = slots.reduce((s,i)=>s+SHARES[i],0);
  return slots.map(i=>SHARES[i]/sum);
}
function distance(total: Totals, target: Totals, fraction = 1) {
  return KEYS.reduce((score,k,i)=>{
    const desired = target[k]*fraction;
    const d = (total[k]-desired)/Math.max(target[k],1);
    return score + (i===0 ? 5 : 0.7)*Math.abs(d);
  },0);
}
function options(r: RecipeForMenu, target: number) {
  const [lo,hi]=portionLimits(r);
  const low=Math.ceil(lo*100-1e-6), high=Math.floor(hi*100+1e-6);
  const best=Math.round(100*target/Number(r.calories));
  const values=[low,high,100,best,best-10,best+10];
  return [...new Set(values.map(x=>Math.min(high,Math.max(low,x))))].map(x=>x/100);
}
type Pick = {slot: number; recipe: RecipeForMenu; portion: number};
type State = {picks: Pick[]; totals: Totals; penalty:number; score:number};
function bestDay(recipes: RecipeForMenu[], target: NutritionResult, prefs: MenuPreferences, used: Map<string,number>): State | null {
  let best: State | null = null;
  for (const slots of PATTERNS) {
    const split=shares(slots);
    let fraction=0;
    let beam: State[]=[{picks:[],totals:{...ZERO},penalty:0,score:0}];
    for (let i=0;i<slots.length;i++) {
      const slot=slots[i], type=SLOT_TYPES[slot], targetSlot=target.calories*split[i];
      fraction+=split[i];
      const pool=recipes.filter(r=>compatibleRecipe(r,type,prefs)).flatMap(recipe=>
        options(recipe,targetSlot).map(portion=>({recipe,portion,slot,totals:scaledNutrition(recipe,portion)})));
      const next: State[]=[];
      for (const b of beam) for (const option of pool) {
        if (b.picks.some(p=>p.recipe.id===option.recipe.id)) continue;
        const totals=add(b.totals,option.totals);
        const penalty=b.penalty+0.025*(used.get(option.recipe.id)??0)+0.008*Math.abs(option.portion-1)
          +0.015*Math.abs(option.totals.calories-targetSlot)/Math.max(target.calories,1);
        next.push({picks:[...b.picks,{slot,recipe:option.recipe,portion:option.portion}],totals,penalty,
          score:distance(totals,target,fraction)+penalty});
      }
      next.sort((a,b)=>a.score-b.score);
      beam=next.slice(0,64);
      if (!beam.length) break;
    }
    if (!beam.length || beam[0].picks.length!==slots.length) continue;
    const candidate={...beam[0],score:beam[0].score+0.025*(slots.length-4)};
    if (!best || candidate.score<best.score) best=candidate;
  }
  return best;
}
export function generateWeeklyMenu(recipes: RecipeForMenu[], target: NutritionResult, prefs: MenuPreferences): PlannedMeal[] | null {
  if (preferenceBlock(prefs) || !KEYS.every(k=>Number.isFinite(target[k])&&target[k]>0)) return null;
  const rows: PlannedMeal[]=[];
  const used=new Map<string,number>();
  const sorted=[...recipes].sort((a,b)=>a.id.localeCompare(b.id));
  for (let day=0;day<7;day++) {
    const chosen=bestDay(sorted,target,prefs,used);
    if (!chosen) return null;
    for (const p of chosen.picks) {
      rows.push({day_of_week:day,meal_order:p.slot,meal_type:SLOT_TYPES[p.slot],recipe_id:p.recipe.id,portion_multiplier:p.portion});
      used.set(p.recipe.id,(used.get(p.recipe.id)??0)+1);
    }
  }
  return rows;
}
export function pickAlternative(recipes: RecipeForMenu[], type: MealType, target: NutritionResult, prefs: MenuPreferences,
  currentId: string, siblings: {recipe: RecipeForMenu; portion: number}[], slot: number) {
  const base=totalNutrition(siblings);
  const excluded=new Set([currentId,...siblings.map(s=>s.recipe.id)]);
  let best: {recipe: RecipeForMenu; portion:number; score:number} | null=null;
  for (const recipe of recipes) {
    if (excluded.has(recipe.id)||!compatibleRecipe(recipe,type,prefs)) continue;
    const remaining=target.calories-base.calories;
    for (const portion of options(recipe,remaining)) {
      const score=distance(add(base,scaledNutrition(recipe,portion)),target)+0.008*Math.abs(portion-1)
        +0.015*Math.abs(recipe.calories*portion-target.calories*(SHARES[slot]??0.1))/target.calories;
      if (!best||score<best.score) best={recipe,portion,score};
    }
  }
  return best;
}
export function localDate(date = new Date()): string {
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Argentina/Buenos_Aires",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
  const get=(type:string)=>parts.find(p=>p.type===type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
export function currentWeekStart(): string {
  const d=new Date(localDate()+"T00:00:00Z");
  d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
  return d.toISOString().slice(0,10);
}
export function todayIndex(weekStart: string) {
  const diff=(Date.parse(localDate()+"T00:00:00Z")-Date.parse(weekStart+"T00:00:00Z"))/86400000;
  return Number.isFinite(diff)?Math.max(0,Math.min(6,Math.floor(diff))):0;
}
