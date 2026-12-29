
"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { DAY_LABEL, MEAL_LABEL, type MealType } from "@/lib/menu";
import { changeRecipe } from "./actions";

type Recipe = {
  id: string;
  name: string;
  origin: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  prep_minutes: number | null;
} | null;

type Meal = {
  menuItemId: string;
  mealType: MealType;
  recipe: Recipe;
};

type Day = {
  dayIndex: number;
  meals: Meal[];
};

const MEAL_ORDER: MealType[] = [
  "desayuno",
  "almuerzo",
  "merienda",
  "cena",
];

const MEAL_STYLE: Record<
  MealType,
  { color: string; background: string; icon: string }
> = {
  desayuno: {
    color: "#805B12",
    background: "#FFF6DC",
    icon: "coffee",
  },
  almuerzo: {
    color: "#216B43",
    background: "#E7F5E9",
    icon: "food",
  },
  merienda: {
    color: "#21689C",
    background: "#E8F4FF",
    icon: "apple",
  },
  cena: {
    color: "#246D62",
    background: "#E5F5F2",
    icon: "moon",
  },
};

const MEAL_TARGET: Record<MealType, number> = {
  desayuno: 0.25,
  almuerzo: 0.35,
  merienda: 0.15,
  cena: 0.25,
};

function Icon({
  name,
  size = 22,
}: {
  name: string;
  size?: number;
}) {
  const paths: Record<string, React.ReactNode> = {
    coffee: (
      <>
        <path d="M3 8h14v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" />
        <path d="M17 9h2a3 3 0 0 1 0 6h-2M6 2v3M10 2v3M14 2v3" />
      </>
    ),
    food: (
      <path d="M3 2v7a4 4 0 0 0 8 0V2M7 2v20M21 2v20M21 2c-4 3-5 7-5 11h5" />
    ),
    apple: (
      <>
        <path d="M12 7c-5-5-11 0-8 8 2 6 5 8 8 5 3 3 6 1 8-5 3-8-3-13-8-8z" />
        <path d="M12 7c0-3 2-5 5-5" />
      </>
    ),
    moon: (
      <path d="M21 13A9 9 0 0 1 11 3 9 9 0 1 0 21 13z" />
    ),
    flame: (
      <path d="M12 22c-5 0-8-3-8-7 0-5 5-7 7-13 4 3 7 7 7 11 1-1 2-2 2-4 2 4 2 7 0 10-2 2-4 3-8 3z" />
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M6 7a7 7 0 0 1 12-1l2 6M4 12l2 6a7 7 0 0 0 12-1" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 2v6M17 2v6M3 11h18" />
      </>
    ),
    book: (
      <>
        <path d="M4 3h6a2 2 0 0 1 2 2v16a3 3 0 0 0-3-3H4z" />
        <path d="M20 3h-6a2 2 0 0 0-2 2v16a3 3 0 0 1 3-3h5z" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function todayIndex() {
  const jsDay = new Date().getDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

function weekDate(weekStart: string, index: number) {
  const date = new Date(weekStart + "T00:00:00");
  date.setDate(date.getDate() + index);
  return date;
}

function formatNumber(value: number) {
  return Math.round(value).toLocaleString("es-AR");
}

export default function MenuView({
  days,
  dailyCalories,
  weekStart,
}: {
  days: Day[];
  dailyCalories: number;
  weekStart: string;
}) {
  const router = useRouter();

  const [selected, setSelected] = useState(todayIndex);
  const [pending, startTransition] = useTransition();
  const [changingId, setChangingId] = useState<string | null>(null);
  const [errorId, setErrorId] = useState<string | null>(null);

  const day = days[selected];

  const mealsByType = useMemo(() => {
    const map = new Map<MealType, Meal>();

    for (const meal of day?.meals ?? []) {
      map.set(meal.mealType, meal);
    }

    return map;
  }, [day]);

  // RESUMEN NUTRICIONAL REAL DEL DÍA

  const totals = useMemo(() => {
    const result = {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      count: 0,
    };

    for (const mealType of MEAL_ORDER) {
      const recipe = mealsByType.get(mealType)?.recipe;

      if (!recipe) continue;

      result.calories += Number(recipe.calories) || 0;
      result.protein += Number(recipe.protein_g) || 0;
      result.carbs += Number(recipe.carbs_g) || 0;
      result.fat += Number(recipe.fat_g) || 0;
      result.count += 1;
    }

    return result;
  }, [mealsByType]);

  const percentage =
    dailyCalories > 0
      ? Math.round((totals.calories / dailyCalories) * 100)
      : 0;

  const difference = Math.round(dailyCalories - totals.calories);

  const macros = [
    {
      label: "Proteínas",
      value: totals.protein,
      color: "#216B43",
      background: "#E7F5E9",
    },
    {
      label: "Carbohidratos",
      value: totals.carbs,
      color: "#21689C",
      background: "#E8F4FF",
    },
    {
      label: "Grasas",
      value: totals.fat,
      color: "#805B12",
      background: "#FFF6DC",
    },
  ];

  function handleChange(meal: Meal) {
    if (!meal.recipe || pending || changingId) return;

    const recipeId = meal.recipe.id;

    setErrorId(null);
    setChangingId(meal.menuItemId);

    startTransition(async () => {
      try {
        const target =
          dailyCalories * MEAL_TARGET[meal.mealType];

        const res = await changeRecipe(
          meal.menuItemId,
          meal.mealType,
          recipeId,
          target
        );

        if (res?.error) {
          setErrorId(meal.menuItemId);
        } else {
          router.refresh();
        }
      } catch {
        setErrorId(meal.menuItemId);
      } finally {
        setChangingId(null);
      }
    });
  }

  return (
    <main className="min-h-screen w-full bg-[#F8FBFC] px-4 pt-5 pb-24 sm:px-6">

      <div className="mx-auto w-full max-w-5xl">

        {/* ENCABEZADO */}

        <header className="mb-5">

          <h1 className="text-2xl font-bold tracking-tight text-[#173E53] sm:text-3xl">
            Mi Menú
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Tu alimentación, organizada a tu medida.
          </p>

          <div className="mt-3 flex items-center gap-2 text-xs font-medium text-[#216B43]">

            <Icon name="calendar" size={17} />

            <span>
              Semana del{" "}
              {weekDate(weekStart, 0).toLocaleDateString(
                "es-AR",
                { day: "2-digit", month: "2-digit" }
              )}
              {" al "}
              {weekDate(weekStart, 6).toLocaleDateString(
                "es-AR",
                { day: "2-digit", month: "2-digit" }
              )}
            </span>

          </div>

        </header>

        {/* SELECTOR SEMANAL */}

        <div className="mb-4 grid grid-cols-7 gap-1.5">

          {DAY_LABEL.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={selected === i}
              onClick={() => setSelected(i)}
              className={`flex min-w-0 flex-col items-center justify-center rounded-xl px-1 py-2.5 transition-colors ${
                selected === i
                  ? "bg-[#32945C] text-white shadow-sm"
                  : "bg-[#E7F5E9] text-[#216B43]"
              }`}
            >
              <span className="text-[10px] font-medium sm:text-xs">
                {label.slice(0, 3)}
              </span>

              <span className="mt-1 text-base font-bold">
                {weekDate(weekStart, i).getDate()}
              </span>
            </button>
          ))}

        </div>

        {/* RESUMEN NUTRICIONAL */}

        <section className="mb-5 rounded-2xl border border-[#DDECE2] bg-white p-4 shadow-sm">

          <div className="flex items-center justify-between gap-2">

            <div>
              <h2 className="text-base font-bold text-[#173E53]">
                Resumen nutricional
              </h2>

              <p className="mt-1 text-xs capitalize text-slate-500">
                {weekDate(weekStart, selected).toLocaleDateString(
                  "es-AR",
                  {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  }
                )}
              </p>
            </div>

            <div className="text-[#E9A23B]">
              <Icon name="flame" size={26} />
            </div>

          </div>

          <div className="mt-4 flex items-end justify-between">

            <div>
              <span className="text-3xl font-bold tracking-tight text-[#173E53]">
                {formatNumber(totals.calories)}
              </span>

              <span className="ml-1 text-xs text-slate-500">
                / {formatNumber(dailyCalories)} kcal
              </span>
            </div>

            <span className="text-sm font-bold text-[#216B43]">
              {percentage}%
            </span>

          </div>

          <div
            className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#E7F5E9]"
            role="progressbar"
            aria-label="Calorías planificadas respecto del objetivo"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.max(0, percentage))}
          >
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.min(100, Math.max(0, percentage))}%`,
                backgroundColor:
                  percentage > 110 ? "#D99A36" : "#32945C",
              }}
            />
          </div>

          <p className="mt-2 text-xs text-slate-500">
            {totals.count === 0
              ? "Todavía no hay comidas planificadas."
              : difference > 0
              ? `El menú está ${formatNumber(difference)} kcal por debajo del objetivo.`
              : difference < 0
              ? `El menú está ${formatNumber(Math.abs(difference))} kcal por encima del objetivo.`
              : "El menú coincide con tu objetivo calórico."}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2">

            {macros.map((macro) => (
              <div
                key={macro.label}
                style={{
                  backgroundColor: macro.background,
                  color: macro.color,
                }}
                className="min-w-0 rounded-xl px-1 py-3 text-center"
              >
                <p className="text-lg font-bold">
                  {formatNumber(macro.value)} g
                </p>

                <p className="mt-1 text-[10px] font-medium sm:text-xs">
                  {macro.label}
                </p>
              </div>
            ))}

          </div>

          <p className="mt-3 text-center text-[10px] leading-relaxed text-slate-500">
            Valores estimados de las comidas planificadas.
            No representan alimentos consumidos.
          </p>

        </section>

        {/* COMIDAS DEL DÍA */}

        <h2 className="mb-3 text-base font-bold text-[#173E53]">
          Tus comidas
        </h2>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

          {MEAL_ORDER.map((mealType) => {
            const meal = mealsByType.get(mealType);
            const recipe = meal?.recipe;
            const style = MEAL_STYLE[mealType];

            const isChanging =
              changingId === meal?.menuItemId;

            return (
              <article
                key={mealType}
                className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"
              >

                {/* TIPO DE COMIDA */}

                <div
                  className="flex items-center gap-3 px-4 py-3"
                  style={{
                    backgroundColor: style.background,
                    color: style.color,
                  }}
                >

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/60">
                    <Icon name={style.icon} />
                  </div>

                  <div className="flex-1">
                    <h3 className="text-xs font-bold uppercase tracking-wide">
                      {MEAL_LABEL[mealType]}
                    </h3>

                    <p className="mt-1 text-[10px]">
                      Objetivo aproximado:{" "}
                      {formatNumber(
                        dailyCalories * MEAL_TARGET[mealType]
                      )}{" "}
                      kcal
                    </p>
                  </div>

                </div>

                <div className="p-4">

                  {recipe ? (
                    <>

                      {/* NOMBRE DEL PLATO */}

                      <h4 className="text-base font-bold leading-snug text-[#173E53]">
                        {recipe.name}
                      </h4>

                      {/* CALORÍAS Y TIEMPO */}

                      <div className="mt-3 flex items-center justify-between">

                        <div className="flex items-center gap-1.5 text-[#D99A36]">
                          <Icon name="flame" size={18} />

                          <span className="text-sm font-bold text-[#173E53]">
                            {formatNumber(recipe.calories)} kcal
                          </span>
                        </div>

                        {recipe.prep_minutes != null && (
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <Icon name="clock" size={16} />

                            <span className="text-xs">
                              {recipe.prep_minutes} min
                            </span>
                          </div>
                        )}

                      </div>

                      {/* MACRONUTRIENTES DEL PLATO */}

                      <div className="mt-3 grid grid-cols-3 gap-2">

                        <div className="rounded-lg bg-[#E7F5E9] p-2 text-center text-[#216B43]">
                          <p className="text-sm font-bold">
                            {recipe.protein_g} g
                          </p>

                          <p className="text-[10px]">
                            Proteínas
                          </p>
                        </div>

                        <div className="rounded-lg bg-[#E8F4FF] p-2 text-center text-[#21689C]">
                          <p className="text-sm font-bold">
                            {recipe.carbs_g} g
                          </p>

                          <p className="text-[10px]">
                            Carbos
                          </p>
                        </div>

                        <div className="rounded-lg bg-[#FFF6DC] p-2 text-center text-[#805B12]">
                          <p className="text-sm font-bold">
                            {recipe.fat_g} g
                          </p>

                          <p className="text-[10px]">
                            Grasas
                          </p>
                        </div>

                      </div>

                      {/* MENSAJE DE ERROR */}

                      {meal && errorId === meal.menuItemId && (
                        <p
                          role="alert"
                          className="mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-700"
                        >
                          No pudimos cambiar esta receta.
                          Puede que no haya otra opción compatible.
                          Intentá nuevamente.
                        </p>
                      )}

                      {/* BOTONES */}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">

                        <a
                          href={`/recetas/${recipe.id}`}
                          className="flex items-center gap-1.5 py-2 text-xs font-semibold text-[#216B43]"
                        >
                          <Icon name="book" size={17} />
                          Ver preparación
                        </a>

                        <button
                          type="button"
                          disabled={pending || changingId !== null}
                          onClick={() => meal && handleChange(meal)}
                          className="flex items-center gap-1.5 rounded-xl bg-[#E7F5E9] px-3 py-2.5 text-xs font-semibold text-[#216B43] disabled:opacity-50"
                        >
                          <Icon name="refresh" size={16} />

                          {isChanging
                            ? "Cambiando…"
                            : "Cambiar receta"}
                        </button>

                      </div>

                    </>
                  ) : (
                    <p className="text-sm leading-relaxed text-slate-500">
                      Todavía no encontramos una receta
                      compatible para esta comida.
                    </p>
                  )}

                </div>

              </article>
            );
          })}

        </div>

        {/* MENSAJE FINAL */}

        <section className="mt-5 rounded-2xl bg-gradient-to-br from-[#DCEFFB] via-[#E5F5E9] to-[#FFF1C5] p-4">

          <h2 className="text-sm font-bold text-[#173E53]">
            Comer saludable también es disfrutar.
          </h2>

          <p className="mt-1 text-xs leading-relaxed text-[#486575]">
            Explorá nuevas recetas y construí hábitos
            saludables a tu propio ritmo.
          </p>

        </section>

      </div>

    </main>
  );
}
