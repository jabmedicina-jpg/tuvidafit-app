
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { calculateNutrition, type NutritionInput } from "@/lib/nutrition";

function AppIcon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    menu: (
      <>
        <path d="M3 2v7a4 4 0 0 0 8 0V2M7 2v20M21 2v20M21 2c-4 3-5 7-5 11h5" />
      </>
    ),
    progress: (
      <>
        <path d="M3 3v18h18M7 15l5-5 4 4 5-7" />
        <path d="M17 7h4v4" />
      </>
    ),
    recipes: (
      <>
        <path d="M4 3h6a2 2 0 0 1 2 2v16a3 3 0 0 0-3-3H4z" />
        <path d="M20 3h-6a2 2 0 0 0-2 2v16a3 3 0 0 1 3-3h5z" />
      </>
    ),
    shopping: (
      <>
        <path d="M2 3h3l3 12h12l2-9H6" />
        <circle cx="9" cy="20" r="1.5" />
        <circle cx="19" cy="20" r="1.5" />
      </>
    ),
    flame: (
      <path d="M12 22c-5 0-8-3-8-7 0-5 5-7 7-13 4 3 7 7 7 11 1-1 2-2 2-4 2 4 2 7 0 10-2 2-4 3-8 3z" />
    ),
    leaf: (
      <>
        <path d="M20 3c-10 0-16 5-16 12a6 6 0 0 0 6 6c7 0 12-8 10-18z" />
        <path d="M3 22 15 10" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 22v-3a8 8 0 0 1 16 0v3" />
      </>
    ),
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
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

export default async function DashboardPage() {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "full_name, age, sex, height_cm, weight_kg, activity_level, goal"
    )
    .eq("id", user.id)
    .single();

  const firstName = profile?.full_name?.trim().split(" ")[0];

  const profileComplete = Boolean(
    profile?.age &&
      profile?.sex &&
      profile?.height_cm &&
      profile?.weight_kg &&
      profile?.activity_level &&
      profile?.goal
  );

  const nutrition = profileComplete
    ? calculateNutrition(profile as unknown as NutritionInput)
    : null;

  const shortcuts = [
    {
      title: "Mi Menú",
      description: "Tu plan semanal",
      icon: "menu",
      href: "/menu",
      color: "#E7F5E9",
      iconBg: "#CDEBD3",
      textColor: "#216B43",
    },
    {
      title: "Mi Progreso",
      description: "Cada paso cuenta",
      icon: "progress",
      href: "/progreso",
      color: "#E8F4FF",
      iconBg: "#CCE6FA",
      textColor: "#21689C",
    },
    {
      title: "Recetas",
      description: "Explorá y disfrutá",
      icon: "recipes",
      href: "/recetas",
      color: "#FFF6DC",
      iconBg: "#FFE8A3",
      textColor: "#805B12",
    },
    {
      title: "Lista de compras",
      description: "Organizá tu semana",
      icon: "shopping",
      href: "/compras",
      color: "#E5F5F2",
      iconBg: "#C7EAE2",
      textColor: "#246D62",
    },
  ];

  const macros = nutrition
    ? [
        {
          label: "Proteínas",
          value: nutrition.protein_g,
          color: "#216B43",
          background: "#E7F5E9",
        },
        {
          label: "Carbohidratos",
          value: nutrition.carbs_g,
          color: "#21689C",
          background: "#E8F4FF",
        },
        {
          label: "Grasas",
          value: nutrition.fat_g,
          color: "#805B12",
          background: "#FFF6DC",
        },
      ]
    : [];

  return (
    <main className="min-h-screen w-full bg-[#F8FBFC] px-4 pt-4 pb-24 sm:px-6">

      <div className="mx-auto w-full max-w-5xl">

        {/* SALUDO */}

        <section className="mb-4">
          <h1 className="text-2xl font-bold tracking-tight text-[#173E53] sm:text-3xl">
            Hola{firstName ? `, ${firstName}` : ""} 👋
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Hoy es un gran día para cuidar de vos.
          </p>
        </section>

        {/* PERFIL INCOMPLETO */}

        {!profileComplete && (
          <a
            href="/perfil"
            className="mb-4 flex items-center gap-3 rounded-2xl border border-amber-200 bg-[#FFF6DC] p-3 text-[#805B12]"
          >
            <AppIcon name="user" />

            <div className="flex-1">
              <p className="text-sm font-bold">
                Completá tu perfil
              </p>

              <p className="mt-1 text-xs">
                Personalizá tu objetivo nutricional.
              </p>
            </div>

            <span className="text-xl">›</span>
          </a>
        )}

        {/* DISTRIBUCIÓN RESPONSIVA */}

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">

          {/* OBJETIVO CALÓRICO */}

          <section className="rounded-2xl border border-[#DDECE2] bg-white p-4 shadow-sm">

            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#173E53]">
                  Tu objetivo diario
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Nutrición personalizada
                </p>
              </div>

              <span className="rounded-full bg-[#E7F5E9] px-2.5 py-1 text-[11px] font-semibold text-[#216B43]">
                Estimación
              </span>
            </div>

            {/* CÍRCULO CALÓRICO */}

            <div className="my-4 flex justify-center">

              <div className="flex h-36 w-36 items-center justify-center rounded-full bg-gradient-to-br from-[#48AD70] via-[#8BCF9B] to-[#D9F1DE] p-2.5">

                <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">

                  <div className="mb-1 text-[#E9A23B]">
                    <AppIcon name="flame" />
                  </div>

                  <span className="text-3xl font-bold tracking-tight text-[#173E53]">
                    {nutrition
                      ? nutrition.calories.toLocaleString("es-AR")
                      : "—"}
                  </span>

                  <span className="text-xs font-semibold text-[#32945C]">
                    kcal / día
                  </span>

                </div>

              </div>

            </div>

            {/* MACRONUTRIENTES */}

            {nutrition ? (
              <div className="grid grid-cols-3 gap-2">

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
                      {macro.value} g
                    </p>

                    <p className="mt-1 text-[10px] font-medium sm:text-xs">
                      {macro.label}
                    </p>
                  </div>
                ))}

              </div>
            ) : (
              <p className="text-center text-xs text-slate-500">
                Completá tu perfil para conocer tus objetivos.
              </p>
            )}

            {nutrition && (
              <p className="mt-3 text-center text-[10px] leading-relaxed text-slate-500">
                Estimación orientativa. No reemplaza una consulta médica o nutricional.
              </p>
            )}

          </section>

          {/* ACCESOS PRINCIPALES */}

          <section>

            <h2 className="mb-3 text-base font-bold text-[#173E53]">
              Tu espacio saludable
            </h2>

            <div className="grid grid-cols-2 gap-3">

              {shortcuts.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  style={{
                    backgroundColor: item.color,
                    color: item.textColor,
                  }}
                  className="flex min-h-[112px] flex-col rounded-2xl p-3 transition-transform active:scale-95 hover:shadow-sm"
                >

                  <div className="mb-2 flex items-center justify-between">

                    <div
                      style={{
                        backgroundColor: item.iconBg,
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                    >
                      <AppIcon name={item.icon} />
                    </div>

                    <span className="text-xl opacity-60">›</span>

                  </div>

                  <h3 className="text-sm font-bold leading-tight">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed">
                    {item.description}
                  </p>

                </a>
              ))}

            </div>

          </section>

          {/* MENÚ DEL DÍA */}

          <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">

            <div className="flex items-center justify-between">

              <div>
                <h2 className="text-base font-bold text-[#173E53]">
                  Tu menú de hoy
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Organizá tus comidas
                </p>
              </div>

              <div className="text-[#32945C]">
                <AppIcon name="menu" />
              </div>

            </div>

            <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">

              {[
                { icon: "☕", label: "Desayuno" },
                { icon: "🍽️", label: "Almuerzo" },
                { icon: "🍎", label: "Merienda" },
                { icon: "🌙", label: "Cena" },
              ].map((meal) => (
                <div
                  key={meal.label}
                  className="rounded-xl bg-[#F8FBFC] px-1 py-2"
                >
                  <div className="text-xl">{meal.icon}</div>

                  <p className="mt-1 text-[10px] font-medium text-slate-600">
                    {meal.label}
                  </p>
                </div>
              ))}

            </div>

            <a
              href="/menu"
              className="mt-3 flex items-center justify-center rounded-xl bg-[#32945C] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Ver mi menú →
            </a>

          </section>

          {/* BANNER MOTIVACIONAL */}

          <section className="rounded-2xl bg-gradient-to-br from-[#DCEFFB] via-[#E5F5E9] to-[#FFF1C5] p-4">

            <div className="flex items-center gap-3">

              <div className="flex-1">

                <p className="text-[10px] font-bold uppercase tracking-wider text-[#32945C]">
                  Tu bienestar
                </p>

                <h2 className="mt-1 text-base font-bold leading-tight text-[#173E53]">
                  Pequeños pasos, grandes cambios.
                </h2>

                <p className="mt-1 text-xs leading-relaxed text-[#486575]">
                  Construí hábitos saludables a tu ritmo.
                </p>

              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/60 text-[#32945C]">
                <AppIcon name="leaf" />
              </div>

            </div>

          </section>

        </div>

        {/* CERRAR SESIÓN */}

        <form
          action="/auth/signout"
          method="post"
          className="mt-5 text-center"
        >
          <button
            type="submit"
            className="text-xs font-medium text-slate-500 underline"
          >
            Cerrar sesión
          </button>
        </form>

      </div>

    </main>
  );
}
