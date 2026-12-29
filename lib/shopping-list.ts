
import {
  parseQuantity,
  displayQuantity,
  formatAmount,
  type IngredientLine,
} from "./ingredient-quantities";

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

// Variantes de nombres de ingredientes.

const ALIAS: Record<string, string> = {
  "queso parmesano": "parmesano",
  huevos: "huevo",
};

// Clasificación de ingredientes.

const CATEGORY_MAP: Record<string, Category> = {
  "claras de huevo": "carnes_y_proteinas",
  "pechuga de pollo": "carnes_y_proteinas",
  "pechuga de pollo grillada": "carnes_y_proteinas",
  "pollo desmenuzado": "carnes_y_proteinas",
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
  "queso rallado": "lacteos",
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

// Clasificación de nuevos ingredientes.

function guessCategory(name: string): Category {
  const n = name.toLowerCase();

  if (
    /\b(pollo|carne|pescado|salm[oó]n|camarones?|huevos?|res|cerdo)\b/.test(n)
  ) {
    return "carnes_y_proteinas";
  }

  if (/(leche|queso|yogur|manteca|crema)/.test(n)) {
    return "lacteos";
  }

  if (
    /(banana|manzana|frutilla|naranja|lim[oó]n|lima|palta|frutos)/.test(n)
  ) {
    return "frutas";
  }

  if (
    /\b(sal|pimienta|or[eé]gano|comino|canela|laurel|piment[oó]n|condimentos?|especias?)\b/.test(n)
  ) {
    return "condimentos";
  }

  if (
    /(papa|tomate|cebolla|zanahoria|morr[oó]n|espinaca|acelga|zucchini|berenjena|br[oó]coli|apio|pepino|r[uú]cula|ajo|perejil|cilantro)/.test(n)
  ) {
    return "verduras";
  }

  return "almacen";
}

export type ShoppingItem = {
  category: Category;
  name: string;
  quantity: string;
};

export type IngredientBatch = {
  ingredients: IngredientLine[];
  factor: number;
};

type AggregatedIngredient = {
  category: Category;
  name: string;
  quantities: Map<string, number>;
  manual: Map<string, number>;
};

// Redondeo hacia arriba exclusivamente para compras.

function roundPurchaseQuantity(amount: number): number {
  return Math.ceil(Number(amount.toFixed(9)));
}

// Acumula todos los ingredientes del menú semanal.

export function aggregateIngredients(
  batches: IngredientBatch[]
): ShoppingItem[] {
  const map = new Map<string, AggregatedIngredient>();

  for (const batch of batches) {
    if (!Number.isFinite(batch.factor) || batch.factor <= 0) {
      throw new Error("Factor de porción inválido");
    }

    for (const ing of batch.ingredients) {
      const raw = ing.item?.trim();

      if (!raw) {
        throw new Error("Ingrediente inválido");
      }

      const lower = raw.toLowerCase();

      const canonical = ALIAS[lower] ?? lower;

      const category =
        CATEGORY_MAP[canonical] ?? guessCategory(canonical);

      const key = category + ":" + canonical;

      if (!map.has(key)) {
        map.set(key, {
          category,
          name:
            canonical.charAt(0).toUpperCase() +
            canonical.slice(1),
          quantities: new Map(),
          manual: new Map(),
        });
      }

      const entry = map.get(key)!;

      const quantity = ing.cantidad?.trim() ?? "";

      const parsed = parseQuantity(quantity);

      if (parsed) {
        const previous =
          entry.quantities.get(parsed.unit) ?? 0;

        const adjusted =
          parsed.amount * batch.factor;

        entry.quantities.set(
          parsed.unit,
          previous + adjusted
        );
      } else {
        const label = /^(a gusto|para dippear)$/i.test(quantity)
          ? quantity.toLowerCase()
          : quantity
          ? quantity +
            " (base; ajuste × " +
            formatAmount(batch.factor) +
            ")"
          : "Cantidad a revisar";

        entry.manual.set(
          label,
          (entry.manual.get(label) ?? 0) + 1
        );
      }
    }
  }

  return Array.from(map.values())
    .map((entry) => {
      const numericalQuantities = Array.from(
        entry.quantities.entries()
      )
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([unit, amount]) =>
          displayQuantity({
            unit,
            amount: roundPurchaseQuantity(amount),
          })
        );

      const manualQuantities = Array.from(
        entry.manual.entries()
      )
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([label, count]) => {
          if (
            count > 1 &&
            !/^(a gusto|para dippear)$/.test(label)
          ) {
            return label + " × " + count + " usos";
          }

          return label;
        });

      return {
        category: entry.category,
        name: entry.name,
        quantity: [
          ...numericalQuantities,
          ...manualQuantities,
        ].join(" + "),
      };
    })
    .sort(
      (a, b) =>
        a.category.localeCompare(b.category) ||
        a.name.localeCompare(b.name, "es")
    );
}
