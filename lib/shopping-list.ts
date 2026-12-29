import { parseQuantity, displayQuantity, formatAmount, type IngredientLine } from "./ingredient-quantities";
export type { IngredientLine } from "./ingredient-quantities";

export const CATEGORY_ORDER = [
  "carnes_y_proteinas",
  "verduras",
  "frutas",
  "lacteos",
  "almacen",
  "condimentos",
] as const;

export type Category = (typeof CATEGORY_ORDER)[number];

export const CATEGORY_LABEL: Record<Category, string> = {
  carnes_y_proteinas: "Carnes y proteínas",
  verduras: "Verduras",
  frutas: "Frutas",
  lacteos: "Lácteos",
  almacen: "Almacén",
  condimentos: "Condimentos",
};

// Unifica variantes de un mismo ingrediente bajo un solo nombre de compra.
const ALIAS: Record<string, string> = {
  "queso parmesano": "parmesano",
  huevos: "huevo",
};

const CATEGORY_MAP: Record<string, Category> = {
  "claras de huevo": "carnes_y_proteinas",
  "pechuga de pollo": "carnes_y_proteinas",
  "carne picada magra": "carnes_y_proteinas",
  "carne magra": "carnes_y_proteinas",
  "huevo duro": "carnes_y_proteinas",
  huevos: "carnes_y_proteinas",
  huevo: "carnes_y_proteinas",
  "filet de pescado blanco": "carnes_y_proteinas",
  camarones: "carnes_y_proteinas",
  "filet de salmón": "carnes_y_proteinas",

  papa: "verduras",
  cilantro: "verduras",
  espinaca: "verduras",
  calabaza: "verduras",
  ajo: "verduras",
  cebolla: "verduras",
  "cebolla morada": "verduras",
  zanahoria: "verduras",
  morrón: "verduras",
  acelga: "verduras",
  tomate: "verduras",
  "tomates cherry": "verduras",
  brócoli: "verduras",
  rúcula: "verduras",
  nopales: "verduras",
  "zanahoria y apio": "verduras",
  "cebolla y cilantro": "verduras",
  pepino: "verduras",
  zucchini: "verduras",
  berenjena: "verduras",
  "zanahoria, apio y papa": "verduras",
  "espinaca y zucchini": "verduras",
  palmitos: "verduras",
  tomatillos: "verduras",
  "chile verde y orégano": "verduras",
  perejil: "verduras",
  "romero y ajo": "verduras",
  "ajo y aceite de oliva": "verduras",
  "cilantro y jugo de lima": "verduras",
  "menta y jugo de limón": "verduras",
  albahaca: "verduras",

  banana: "frutas",
  palta: "frutas",
  "frutos rojos": "frutas",
  "pulpa de açaí congelada": "frutas",
  limón: "frutas",
  "jugo de limón": "frutas",
  "jugo de lima": "frutas",

  "leche vegetal": "lacteos",
  queso: "lacteos",
  "yogur natural descremado": "lacteos",
  "leche de coco": "lacteos",
  "queso fresco": "lacteos",
  "queso feta": "lacteos",
  "mozzarella fresca": "lacteos",
  parmesano: "lacteos",
  manteca: "lacteos",

  "pan integral": "almacen",
  "pan rallado integral": "almacen",
  "avena arrollada": "almacen",
  "semillas de chía": "almacen",
  "quinoa cocida": "almacen",
  lentejas: "almacen",
  "caldo de verduras": "almacen",
  "tapas de empanada integrales": "almacen",
  "granola casera": "almacen",
  granola: "almacen",
  miel: "almacen",
  "porotos negros": "almacen",
  "arroz integral cocido": "almacen",
  "harina de almendras": "almacen",
  "goma de tapioca hidratada": "almacen",
  "harina de mandioca": "almacen",
  "tortillas de maíz": "almacen",
  "maíz pozolero": "almacen",
  "garbanzos cocidos": "almacen",
  "aceitunas negras": "almacen",
  tahini: "almacen",
  "pasta integral": "almacen",
  "pasta chica integral": "almacen",
  "porotos blancos cocidos": "almacen",

  "aceite de oliva": "condimentos",
  "sal y pimienta": "condimentos",
  canela: "condimentos",
  orégano: "condimentos",
  "pimentón dulce": "condimentos",
  "nuez moscada": "condimentos",
  "pimentón y comino": "condimentos",
  laurel: "condimentos",
};

// Para ingredientes que no estén en el mapa (recetas nuevas a futuro).
function guessCategory(name: string): Category {
  const n = name.toLowerCase();
  if (/\b(pollo|carne|pescado|salm[oó]n|camarones?|huevos?|res|cerdo)\b/.test(n))
    return "carnes_y_proteinas";
  if (/(leche|queso|yogur|manteca|crema)/.test(n)) return "lacteos";
  if (/(banana|manzana|frutilla|naranja|lim[oó]n|lima|palta|frutos)/.test(n))
    return "frutas";
  if (
    /\b(sal|pimienta|or[eé]gano|comino|canela|laurel|piment[oó]n|condimentos?|especias?)\b/.test(
      n
    )
  )
    return "condimentos";
  if (
    /(papa|tomate|cebolla|zanahoria|morr[oó]n|espinaca|acelga|zucchini|berenjena|br[oó]coli|apio|pepino|r[uú]cula|ajo|perejil|cilantro)/.test(
      n
    )
  )
    return "verduras";
  return "almacen";
}


export type ShoppingItem={category:Category;name:string;quantity:[...[...v.quantities].sort(([a],[b])=>a.localeCompare(b)).map(([unit,amount])=>displayQuantity({unit,amount:Math.ceil(Number(amount.toFixed(9)))})),;
export type IngredientBatch={ingredients:IngredientLine[];factor:number};
export function aggregateIngredients(batches:IngredientBatch[]):ShoppingItem[] {
  const map=new Map<string,{category:Category;name:string;quantities:Map<string,number>;manual:Map<string,number>}>();
  for(const batch of batches) {
    if(!Number.isFinite(batch.factor)||batch.factor<=0) throw new Error("Factor de porción inválido");
    for(const ing of batch.ingredients) {
      const raw=ing.item?.trim();
      if(!raw) throw new Error("Ingrediente inválido");
      const lower=raw.toLowerCase();
      const canonical=ALIAS[lower]??lower;
      const category=CATEGORY_MAP[canonical]??guessCategory(canonical);
      const key=category+":"+canonical;
      if(!map.has(key)) map.set(key,{category,name:canonical.charAt(0).toUpperCase()+canonical.slice(1),quantities:new Map(),manual:new Map()});
      const entry=map.get(key)!;
      const quantity=ing.cantidad?.trim()??"";
      const parsed=parseQuantity(quantity);
      if(parsed) entry.quantities.set(parsed.unit,(entry.quantities.get(parsed.unit)??0)+parsed.amount*batch.factor);
      else {
        const label=/^(a gusto|para dippear)$/i.test(quantity)?quantity.toLowerCase():
          quantity?quantity+" (base; ajuste × "+formatAmount(batch.factor)+")":"Cantidad a revisar";
        entry.manual.set(label,(entry.manual.get(label)??0)+1);
      }
    }
  }
  return [...map.values()].map(v=>({category:v.category,name:v.name,
    quantity:[...[...v.quantities].sort(([a],[b])=>a.localeCompare(b)).map(([unit,amount])=>displayQuantity({unit,amount:Math.ceil(Number(amount.toFixed(9)))}),
      ...[...v.manual].sort(([a],[b])=>a.localeCompare(b)).map(([label,n])=>label+(n>1&&!/^(a gusto|para dippear)$/.test(label)?" × "+n+" usos":""))].join(" + ")
  })).sort((a,b)=>a.category.localeCompare(b.category)||a.name.localeCompare(b.name,"es"));
}
