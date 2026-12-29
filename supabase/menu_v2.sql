-- TuVidaFit únicamente. Ejecutar una vez en SQL Editor ANTES de publicar código.
-- Reutiliza columnas añadidas previamente; mantiene usuarios y menús existentes.
BEGIN;
ALTER TABLE public.menu_items ADD COLUMN IF NOT EXISTS portion_multiplier numeric(5,2) NOT NULL DEFAULT 1.00 CHECK (portion_multiplier > 0);
ALTER TABLE public.menu_items ADD COLUMN IF NOT EXISTS meal_order integer NOT NULL DEFAULT 0;
ALTER TABLE public.recipes ADD COLUMN IF NOT EXISTS min_portion numeric(5,2) NOT NULL DEFAULT 0.75 CHECK (min_portion > 0);
ALTER TABLE public.recipes ADD COLUMN IF NOT EXISTS max_portion numeric(5,2) NOT NULL DEFAULT 1.50 CHECK (max_portion >= min_portion);
ALTER TABLE public.recipes ADD COLUMN IF NOT EXISTS allergens text[];
ALTER TABLE public.recipes ADD COLUMN IF NOT EXISTS allergens_verified boolean NOT NULL DEFAULT false;
ALTER TABLE public.weekly_menus ADD COLUMN IF NOT EXISTS planner_version integer NOT NULL DEFAULT 1;
UPDATE public.menu_items SET meal_order=CASE meal_type WHEN 'desayuno' THEN 1 WHEN 'almuerzo' THEN 3 WHEN 'merienda' THEN 4 WHEN 'cena' THEN 6 ELSE 0 END WHERE meal_order=0;

-- Invoker: RLS sigue activa. Bloqueo por usuario/semana, más bloqueo de fila.
CREATE OR REPLACE FUNCTION public.save_menu_v2(p_week date, p_rows jsonb, p_replace boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE
  uid uuid := auth.uid();
  wid uuid;
  matching integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'No autenticado'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(uid::text || ':' || p_week::text,0));
  SELECT count(*) INTO matching FROM public.weekly_menus WHERE user_id=uid AND week_start=p_week;
  IF matching > 1 THEN RAISE EXCEPTION 'Menús duplicados; revisar antes de continuar'; END IF;
  SELECT id INTO wid FROM public.weekly_menus WHERE user_id=uid AND week_start=p_week FOR UPDATE;
  IF wid IS NOT NULL AND NOT p_replace AND EXISTS (SELECT 1 FROM public.menu_items WHERE weekly_menu_id=wid) THEN RETURN wid; END IF;
  IF jsonb_typeof(p_rows) IS DISTINCT FROM 'array' OR jsonb_array_length(p_rows) NOT BETWEEN 28 AND 42 THEN
    RAISE EXCEPTION 'Plan incompleto';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_to_recordset(p_rows) AS x(day_of_week int,meal_order int,meal_type text,recipe_id uuid,portion_multiplier numeric)
    LEFT JOIN public.recipes r ON r.id=x.recipe_id
    WHERE x.day_of_week IS NULL OR x.day_of_week NOT BETWEEN 0 AND 6 OR x.meal_order IS NULL OR x.meal_order NOT BETWEEN 1 AND 6
      OR x.meal_type IS DISTINCT FROM (CASE x.meal_order WHEN 1 THEN 'desayuno' WHEN 2 THEN 'snack' WHEN 3 THEN 'almuerzo' WHEN 4 THEN 'merienda' WHEN 5 THEN 'snack' WHEN 6 THEN 'cena' END)
      OR r.id IS NULL OR NOT coalesce(x.meal_type=ANY(r.meal_types),false)
      OR x.portion_multiplier IS NULL OR x.portion_multiplier < greatest(r.min_portion,0.75) OR x.portion_multiplier > least(r.max_portion,1.50)
  ) THEN RAISE EXCEPTION 'Comidas o porciones inválidas'; END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_to_recordset(p_rows) AS x(day_of_week int,meal_order int,recipe_id uuid)
    GROUP BY day_of_week HAVING count(*)<>count(DISTINCT meal_order) OR count(*)<>count(DISTINCT recipe_id) OR count(*) FILTER (WHERE meal_order IN (1,3,4,6))<>4
  ) OR (SELECT count(DISTINCT (x->>'day_of_week')) FROM jsonb_array_elements(p_rows) x)<>7 THEN
    RAISE EXCEPTION 'Plan incompleto o duplicado';
  END IF;
  IF wid IS NULL THEN
    INSERT INTO public.weekly_menus(user_id,week_start,planner_version) VALUES(uid,p_week,2) RETURNING id INTO wid;
  ELSE
    DELETE FROM public.menu_items WHERE weekly_menu_id=wid;
    UPDATE public.weekly_menus SET planner_version=2 WHERE id=wid AND user_id=uid;
  END IF;
  INSERT INTO public.menu_items(weekly_menu_id,day_of_week,meal_order,meal_type,recipe_id,portion_multiplier)
  SELECT wid,x.day_of_week,x.meal_order,x.meal_type,x.recipe_id,x.portion_multiplier
  FROM jsonb_to_recordset(p_rows) AS x(day_of_week int,meal_order int,meal_type text,recipe_id uuid,portion_multiplier numeric);
  RETURN wid;
END $$;

CREATE OR REPLACE FUNCTION public.change_menu_item_v2(p_item uuid,p_old uuid,p_old_portion numeric,p_new uuid,p_portion numeric)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE
  wid uuid;
  d integer;
  mt text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'No autenticado'; END IF;
  SELECT m.weekly_menu_id INTO wid FROM public.menu_items m JOIN public.weekly_menus w ON w.id=m.weekly_menu_id
    WHERE m.id=p_item AND w.user_id=auth.uid();
  IF wid IS NULL THEN RAISE EXCEPTION 'Comida no encontrada'; END IF;
  PERFORM 1 FROM public.weekly_menus WHERE id=wid AND user_id=auth.uid() FOR UPDATE;
  SELECT day_of_week,meal_type INTO d,mt FROM public.menu_items WHERE id=p_item AND recipe_id=p_old AND portion_multiplier=p_old_portion;
  IF NOT FOUND THEN RAISE EXCEPTION 'El menú cambió; volver a cargar'; END IF;
  IF p_new=p_old OR EXISTS(SELECT 1 FROM public.menu_items WHERE weekly_menu_id=wid AND day_of_week=d AND id<>p_item AND recipe_id=p_new) THEN RAISE EXCEPTION 'Receta repetida'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.recipes WHERE id=p_new AND mt=ANY(meal_types) AND p_portion BETWEEN greatest(min_portion,0.75) AND least(max_portion,1.50)) THEN RAISE EXCEPTION 'Receta o porción inválida'; END IF;
  UPDATE public.menu_items SET recipe_id=p_new,portion_multiplier=p_portion WHERE id=p_item;
  RETURN true;
END $$;

-- Sincronización atómica. Conserva id y checked de ingredientes sin cambios.
-- Compara el menú leído por el servidor con el actual antes de escribir.
CREATE OR REPLACE FUNCTION public.sync_shopping_v2(p_menu uuid,p_expected jsonb,p_items jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE
  uid uuid:=auth.uid();
  actual jsonb;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'No autenticado'; END IF;
  PERFORM 1 FROM public.weekly_menus WHERE id=p_menu AND user_id=uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Menú no encontrado'; END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'recipe_id',recipe_id,'portion_multiplier',portion_multiplier) ORDER BY id),'[]'::jsonb)
    INTO actual FROM public.menu_items WHERE weekly_menu_id=p_menu;
  IF actual IS DISTINCT FROM p_expected THEN RAISE EXCEPTION 'El menú cambió; volver a cargar'; END IF;
  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Lista inválida'; END IF;
  IF jsonb_array_length(p_items)=0 THEN RAISE EXCEPTION 'Lista vacía; no se modifica'; END IF;
  IF EXISTS(SELECT 1 FROM jsonb_to_recordset(p_items) AS x(category text,name text,quantity text) GROUP BY category,name HAVING count(*)>1) THEN RAISE EXCEPTION 'Ingredientes duplicados'; END IF;
  -- Quitar duplicados históricos, conservando el registro de menor id.
  DELETE FROM public.shopping_list_items a USING public.shopping_list_items b
    WHERE a.weekly_menu_id=p_menu AND b.weekly_menu_id=p_menu AND a.user_id=uid AND b.user_id=uid AND a.category=b.category AND a.name=b.name AND a.id>b.id;
  DELETE FROM public.shopping_list_items a WHERE a.weekly_menu_id=p_menu AND a.user_id=uid
    AND NOT EXISTS (SELECT 1 FROM jsonb_to_recordset(p_items) AS x(category text,name text,quantity text) WHERE x.category=a.category AND x.name=a.name);
  UPDATE public.shopping_list_items a SET quantity=x.quantity,checked=false
    FROM jsonb_to_recordset(p_items) AS x(category text,name text,quantity text)
    WHERE a.weekly_menu_id=p_menu AND a.user_id=uid AND a.category=x.category AND a.name=x.name AND a.quantity IS DISTINCT FROM x.quantity;
  INSERT INTO public.shopping_list_items(user_id,weekly_menu_id,category,name,quantity,checked)
    SELECT uid,p_menu,x.category,x.name,x.quantity,false FROM jsonb_to_recordset(p_items) AS x(category text,name text,quantity text)
    WHERE NOT EXISTS(SELECT 1 FROM public.shopping_list_items a WHERE a.weekly_menu_id=p_menu AND a.user_id=uid AND a.category=x.category AND a.name=x.name);
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.save_menu_v2(date,jsonb,boolean) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.change_menu_item_v2(uuid,uuid,numeric,uuid,numeric) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.sync_shopping_v2(uuid,jsonb,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_menu_v2(date,jsonb,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.change_menu_item_v2(uuid,uuid,numeric,uuid,numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_shopping_v2(uuid,jsonb,jsonb) TO authenticated;
COMMIT;
