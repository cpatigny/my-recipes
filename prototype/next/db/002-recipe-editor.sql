BEGIN;

ALTER TABLE public.recipes ADD COLUMN revision integer NOT NULL DEFAULT 0;

CREATE FUNCTION public.save_recipe(
  recipe_id text,
  expected_revision integer,
  editor_recipe jsonb,
  editor_groups jsonb,
  editor_ingredients jsonb,
  editor_steps jsonb
)
RETURNS void
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  draft public.recipes;
BEGIN
  draft := jsonb_populate_record(NULL::public.recipes, editor_recipe);

  IF expected_revision IS NULL THEN
    INSERT INTO public.recipes (id, slug, title, category_id, cook_time_minutes,
                               servings, servings_unit, created_at, photo_key)
    VALUES (recipe_id, draft.slug, draft.title, draft.category_id, draft.cook_time_minutes,
            draft.servings, draft.servings_unit, now(), draft.photo_key);
  ELSE
    UPDATE public.recipes r
    SET slug = draft.slug, title = draft.title, category_id = draft.category_id,
        cook_time_minutes = draft.cook_time_minutes, servings = draft.servings,
        servings_unit = draft.servings_unit, photo_key = draft.photo_key,
        revision = r.revision + 1
    WHERE r.id = save_recipe.recipe_id AND r.revision = expected_revision;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Recipe was changed or removed' USING ERRCODE = '40001';
    END IF;

    DELETE FROM public.recipe_ingredients i WHERE i.recipe_id = save_recipe.recipe_id;
    DELETE FROM public.recipe_groups g WHERE g.recipe_id = save_recipe.recipe_id;
    DELETE FROM public.recipe_steps s WHERE s.recipe_id = save_recipe.recipe_id;
  END IF;

  INSERT INTO public.recipe_groups (recipe_id, id, position, name)
  SELECT save_recipe.recipe_id, g.id, g.position, g.name
  FROM jsonb_populate_recordset(NULL::public.recipe_groups, editor_groups) g;

  INSERT INTO public.recipe_ingredients (recipe_id, id, position, quantity, unit_id,
                                         details_id, group_id, preposition, additional_info)
  SELECT save_recipe.recipe_id, i.id, i.position, i.quantity, i.unit_id,
         i.details_id, i.group_id, i.preposition, i.additional_info
  FROM jsonb_populate_recordset(NULL::public.recipe_ingredients, editor_ingredients) i;

  INSERT INTO public.recipe_steps (recipe_id, id, position, content)
  SELECT save_recipe.recipe_id, s.id, s.position, s.content
  FROM jsonb_populate_recordset(NULL::public.recipe_steps, editor_steps) s;
END;
$$;

COMMIT;
