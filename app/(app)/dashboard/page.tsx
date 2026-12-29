
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { calculateNutrition, type NutritionInput } from "@/lib/nutrition";

export default async function DashboardPage() {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, age, sex, height_cm, weight_kg, activity_level, goal")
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
      description: "Tu plan semanal personalizado",
      icon: "🍽️",
      href: "/menu",
      color: "#E7F5E9",
      iconBg: "#CDEBD3",
      textColor: "#216B43",
    },
    {
      title: "Mi Progreso",
      description: "Cada paso cuenta",
      icon: "📈",
      href: "/progreso",
      color: "#E8F4FF",
      iconBg: "#CCE6FA",
      textColor: "#21689C",
    },
    {
      title: "Recetas",
      description: "Explorá, cociná y disfrutá",
      icon: "🥗",
      href: "/recetas",
      color: "#FFF6DC",
      iconBg: "#FFE8A3",
      textColor: "#805B12",
    },
    {
      title: "Lista de compras",
      description: "Organizá tu semana",
      icon: "🛒",
      href: "/compras",
      color: "#E5F5F2",
      iconBg: "#C7EAE2",
      textColor: "#246D62",
    },
  ];

  return (
    <main className="min-h-screen bg-[#F8FBFC] px-5 pt-6 pb-8">
      <div className="mx-auto flex max-w-xl flex-col gap-6">

        {/* ENCABEZADO */}

        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#DDF2E3] text-2xl">
              🌿
            </div>

            <div>
              <div className="text-xl font-bold tracking-tight text-[#173E53]">
                TuVida<span className="text-[#32945C]">Fit</span>
              </div>
              <p className="text-[10px] text-slate-500">
                Tu comida. Tu objetivo. Tu ritmo.
              </p>
            </div>
          </div>

          <a
            href="/perfil"
            aria-label="Mi perfil"
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-[#DCEFFB] text-lg font-bold text-[#21689C] shadow-sm"
          >
            {firstName?.charAt(0).toUpperCase() || "👤"}
          </a>
        </header>

        {/* SALUDO PERSONALIZADO */}

        <section>
          <h1 className="text-3xl font-bold tracking-tight text-[#173E53]">
            Hola{firstName ? `, ${firstName}` : ""} 👋
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Hoy es un gran día para cuidar de vos.
          </p>
        </section>

        {/* PERFIL INCOMPLETO */}

        {!profileComplete && (
          <a
            href="/perfil"
            className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-[#FFF6DC] p-4"
          >
            <span className="text-2xl">👤</span>

            <div className="flex-1">
              <p className="text-sm font-bold text-[#805B12]">
                Completá tu perfil
              </p>
              <p className="mt-1 text-xs text-[#805B12]">
                Calculá tu objetivo calórico y personalizá tu menú.
              </p>
            </div>

            <span className="text-xl text-[#805B12]">›</span>
          </a>
        )}

        {/* OBJETIVO CALÓRICO */}

        <section className="rounded-3xl border border-[#DDECE2] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#173E53]">
                Tu objetivo diario
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Nutrición personalizada
              </p>
            </div>

            <span className="rounded-full bg-[#E7F5E9] px-3 py-1 text-xs font-semibold text-[#216B43]">
              Estimación
            </span>
          </div>

          <div className="my-6 flex items-center justify-center">
            <div className="relative flex h-44 w-44 items-center justify-center rounded-full bg-gradient-to-br from-[#48AD70] via-[#8BCF9B] to-[#D9F1DE] p-3">

              <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
                <span className="mb-1 text-2xl">🔥</span>

                <span className="text-4xl font-bold tracking-tight text-[#173E53]">
                  {nutrition
                    ? nutrition.calories.toLocaleString("es-AR")
                    : "—"}
                </span>

                <span className="text-sm font-semibold text-[#32945C]">
                  kcal / día
                </span>
              </div>

            </div>
          </div>

          {/* MACRONUTRIENTES */}

          {nutrition ? (
            <div className="grid grid-cols-3 gap-2">

              <div className="rounded-2xl bg-[#E7F5E9] px-2 py-4 text-center">
                <div className="mb-2 text-xl">💪</div>

                <p className="text-lg font-bold text-[#216B43]">
                  {nutrition.protein_g} g
                </p>

                <p className="mt-1 text-xs font-medium text-[#216B43]">
                  Proteínas
                </p>
              </div>

              <div className="rounded-2xl bg-[#E8F4FF] px-2 py-4 text-center">
                <div className="mb-2 text-xl">🌾</div>

                <p className="text-lg font-bold text-[#21689C]">
                  {nutrition.carbs_g} g
                </p>

                <p className="mt-1 break-words text-[10px] font-medium text-[#21689C]">
                  Carbohidratos
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFF6DC] px-2 py-4 text-center">
                <div className="mb-2 text-xl">🥑</div>

                <p className="text-lg font-bold text-[#805B12]">
                  {nutrition.fat_g} g
                </p>

                <p className="mt-1 text-xs font-medium text-[#805B12]">
                  Grasas
                </p>
              </div>

            </div>
          ) : (
            <p className="text-center text-sm text-slate-500">
              Completá tu perfil para conocer tus objetivos nutricionales.
            </p>
          )}

          {nutrition && (
            <p className="mt-4 text-center text-[11px] leading-relaxed text-slate-500">
              Estimación orientativa. No reemplaza una consulta médica o nutricional.
            </p>
          )}

        </section>

        {/* ACCESOS PRINCIPALES */}

        <section>
          <h2 className="mb-3 text-lg font-bold text-[#173E53]">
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
                className="flex min-h-[155px] flex-col rounded-3xl p-4 transition-transform active:scale-95"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div
                    style={{ backgroundColor: item.iconBg }}
                    className="flex h-12 w-12 items-center justify-center rounded-2xl text-2xl"
                  >
                    {item.icon}
                  </div>

                  <span className="text-2xl opacity-60">›</span>
                </div>

                <h3 className="text-base font-bold leading-tight">
                  {item.title}
                </h3>

                <p className="mt-1 text-xs leading-relaxed">
                  {item.description}
                </p>
              </a>
            ))}
          </div>
        </section>

        {/* BANNER MOTIVACIONAL */}

        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#DCEFFB] via-[#E5F5E9] to-[#FFF1C5] p-5">

          <div
            aria-hidden="true"
            className="absolute -right-5 -top-5 h-32 w-32 rounded-full bg-white/40"
          />

          <div className="relative flex items-center gap-4">

            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#32945C]">
                Tu bienestar
              </p>

              <h2 className="mt-2 text-xl font-bold leading-tight text-[#173E53]">
                Pequeños pasos, grandes cambios.
              </h2>

              <p className="mt-2 text-xs leading-relaxed text-[#486575]">
                Construí hábitos saludables a tu ritmo y disfrutá del camino.
              </p>
            </div>

            <span className="text-5xl">🌱</span>

          </div>
        </section>

        {/* ACCESO AL MENÚ DEL DÍA */}

        <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">

          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#173E53]">
                Tu menú de hoy
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Organizá tus comidas
              </p>
            </div>

            <span className="text-3xl">🍲</span>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            {[
              { icon: "☕", label: "Desayuno" },
              { icon: "🍽️", label: "Almuerzo" },
              { icon: "🍎", label: "Merienda" },
              { icon: "🌙", label: "Cena" },
            ].map((meal) => (
              <div
                key={meal.label}
                className="rounded-xl bg-[#F8FBFC] px-1 py-3"
              >
                <div className="text-xl">{meal.icon}</div>

                <p className="mt-2 text-[10px] font-medium text-slate-600">
                  {meal.label}
                </p>
              </div>
            ))}
          </div>

          <a
            href="/menu"
            className="mt-4 flex items-center justify-center rounded-2xl bg-[#32945C] px-4 py-3 text-sm font-semibold text-white"
          >
            Ver mi menú →
          </a>

        </section>

        {/* CERRAR SESIÓN */}

        <form
          action="/auth/signout"
          method="post"
          className="pb-4 text-center"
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

