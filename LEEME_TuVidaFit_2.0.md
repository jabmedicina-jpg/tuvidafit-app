# TuVidaFit 2.0 — actualización del motor y compras

**Paquete de actualización**, no un segundo proyecto ni una instalación completa.
Base: ZIP original `tuvidafit-app-main.zip` (commit b8eb062b544502d3d6ca703aca23bcdf29e63b86).
Repositorio exclusivo: `jabmedicina-jpg/tuvidafit-app`, rama `main`.
Supabase: proyecto TuVidaFit (ref `bjtlhwebdtgosygckcta`).
No contiene credenciales. No tocar JB-Petrosar, visitas-medicas ni sus variables de entorno.

## Instalación en Windows (sin terminal)

1. Confirmá que GitHub Desktop esté conectado a **jabmedicina-jpg** y que el repositorio seleccionado sea **tuvidafit-app**. Si no tenés el repositorio local: File → Clone repository → URL, pegá https://github.com/jabmedicina-jpg/tuvidafit-app y elegí una carpeta personal independiente de JB-Petrosar. Si ya lo tenés, hacé Fetch origin y Pull origin para partir de main actualizado. No descartes cambios locales sin revisarlos. Si main avanzó respecto del ZIP original, compará los archivos antes de sobrescribir.
2. Guardá una copia de la carpeta local como respaldo. En Supabase, si está disponible, conservá una copia de seguridad de la base. Ingresá exclusivamente al proyecto TuVidaFit.
3. Extraé este ZIP en una carpeta temporal de Windows. Abrí **supabase/menu_v2.sql** con Bloc de notas. Copiá todo el SQL y ejecutalo en Supabase → SQL Editor → New query. Esperá que termine correctamente. No vuelvas a ejecutar schema.sql ni los seed_recipes*.sql. La nueva migración es adicional, idempotente y no borra menús existentes.
4. En GitHub Desktop: Repository → Show in Explorer. Copiá desde la carpeta temporal el contenido del paquete (carpetas app, lib, supabase, tests y este LEEME) dentro de esa carpeta raíz, aceptando reemplazar los archivos cuando Windows lo pregunte. No reemplaces la carpeta raíz, .git ni .env.local. No uses el repositorio de JB-Petrosar.
5. Revisá que GitHub Desktop muestre cambios solo en los archivos de TuVidaFit. Commit to main con el mensaje "Motor de menú y compras TuVidaFit 2.0"; después Push origin. Vercel debería desplegar desde el repositorio personal habitual. No cambies los vínculos de Vercel ni las credenciales.
6. En Vercel verificá el estado Ready. Abrí https://tuvidafit-app.vercel.app y recargá (Ctrl+F5). Abrí Mi Menú y comprobá que el menú anterior siga visible si es compatible. El botón Regenerar semana solicita confirmación y reemplaza únicamente las comidas de la semana actual. Probá Cambiar receta y Lista de compras. La lista se sincroniza al abrir y conserva marcas si nombre, categoría y cantidades no cambiaron.

Si la compilación falla, no ejecutes otra migración ni borres datos. Conservá el mensaje de error y compartilo para revisarlo. El SQL añadido es compatible con el código anterior; en caso de necesitar volver atrás, se puede revertir el commit de la aplicación sin borrar las nuevas columnas. **Revertir código no recupera un menú ya regenerado**.

## Qué incluye

- Optimización heurística diaria de calorías y macronutrientes, con preferencia por variedad semanal y sin duplicar una receta dentro de un día.
- Cuatro comidas principales y hasta dos colaciones, según disponibilidad y aproximación al objetivo. Multiplicadores provisionales de 0,75–1,50, sin exceder los límites de la receta.
- Regeneración confirmada y transaccional; cambio de receta en servidor, con comprobación de propiedad y exclusiones.
- Resumen diario basado en las porciones asignadas, ingredientes de preparación ajustados al acceder desde el menú y fotos si ya existe image_url.
- Lista de compras basada en todas las apariciones del menú, no solo recetas únicas. Suma números y fracciones en unidades compatibles, conserva estados crudo/cocido declarados, maneja "a gusto" y cantidades no cuantificadas, corrige las categorías de papa, cilantro, pan integral y pan rallado integral.
- Las marcas de compra se conservan para cantidades sin cambios; al cambiar una cantidad se desmarca ese producto. La lista se revalida al abrirla y al solicitar actualización.
- Continúan el diseño del dashboard, autenticación, perfil, fotos de progreso y navegación. Se añade validación defensiva de datos del perfil.

## Importante: datos nutricionales y seguridad

Revisión de la base aportada: los nutrientes parecen corresponder a una porción individual y los ingredientes a la preparación de `servings` porciones. Se implementó ESA CONVENCIÓN PROVISIONAL y se muestra una advertencia dentro de la app. **No se validaron nutricionalmente todas las recetas.** Confirmar o corregir los datos antes de presentar menús como recomendaciones. Si no se alcanza el margen del 5%, la app lo señala; no garantiza suficiencia nutricional ni una dieta clínicamente válida. El plan es un borrador orientativo para adultos; situaciones clínicas, embarazo/lactancia y otros casos particulares necesitan revisión profesional. Los bloqueos antropométricos y límites de ajuste son salvaguardas provisionales, no reglas clínicas validadas.

Celiaquía y alergias declaradas: se bloquea el menú automático, incluso si una receta lleva una etiqueta "sin gluten", hasta poder verificar ingredientes, alérgenos y contaminación cruzada. No se modificaron ni certificaron registros de alérgenos. Las exclusiones por gusto buscan texto normalizado en nombres e ingredientes; no son una detección de alérgenos ni sustituyen revisión. Las preferencias vegetarianas, veganas y sin lactosa dependen de las etiquetas existentes. No se inventaron cantidades, fotografías ni datos médicos nuevos.

Las cantidades de compra son aproximadas. No se transforman gramos cocidos a crudos, tazas a gramos ni recetas de ingredientes combinados en componentes individuales; las cantidades sin unidad conocida quedan para revisión. Los pasos y tiempos de cocina siguen siendo los de la receta base. No se amplió la biblioteca ni se cargaron nuevas fotos. Tampoco se agregó todavía el menú real del día al dashboard.

La dependencia original Next.js 14.2.5 fue mantenida para no ampliar el alcance de este cambio. npm emitió una advertencia de seguridad sobre esa versión. Planificar una actualización de dependencias y una auditoría de seguridad antes de abrir la app a nuevos usuarios.

## Verificaciones realizadas (locales)

- Instalación de dependencias de la versión original y compilación completa `npm run build`: OK (con URL/clave de ejemplo; sin acceso a Supabase real).
- TypeScript: OK.
- Siete pruebas automatizadas del motor (incluye todas las cantidades numéricas observadas, suma de repeticiones, porciones, filtros, menús, alternativas, validación del perfil): OK.
- Migración SQL aplicada dos veces y funciones probadas sobre PostgreSQL local mediante PGlite, esquema original y recetas de los archivos seed: OK. Incluyó intento de acceso de otro usuario, rollback de regeneración inválida, actualización de receta, lista sincronizada conservando marcas y rechazo de una lista calculada sobre menú antiguo.
- No se ejecutó la migración contra Supabase real, no se publicó en GitHub/Vercel, no se probó una sesión real ni se comprobó el resultado visual en un teléfono. Validar estos pasos tras instalar.

Para quien mantenga el código: `node --test tests/menu-v2.test.cjs` (requiere npm install). El test SQL opcional `node tests/menu-v2-db.test.mjs` requiere instalar `@electric-sql/pglite` como dependencia temporal de pruebas, no se necesita en producción.
