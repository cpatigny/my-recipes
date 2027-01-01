BEGIN;

INSERT INTO recipe_categories VALUES ('plats', 'Plats', 'plats');
INSERT INTO ingredient_details VALUES
  ('carotte', 'carotte', 'carottes'),
  ('tahini', 'tahini', NULL),
  ('sel', 'sel', NULL);
INSERT INTO ingredient_units VALUES ('gramme', 'gramme', 'grammes', 'g');

INSERT INTO recipes (
  id, slug, title, category_id, cook_time_minutes, servings, servings_unit, created_at, photo_key
) VALUES
  ('demo-carottes', 'carottes-roties-au-tahini', 'Carottes rôties au tahini',
    'plats', 35, '2 à 3', 'personnes', '2026-01-02T12:00:00Z',
    'recipes/demo-carottes/photo.webp'),
  ('demo-bouillon', 'bouillon-minute', 'Bouillon minute',
    NULL, NULL, '1', 'bol', '2026-01-01T12:00:00Z', NULL);

INSERT INTO recipe_groups VALUES
  ('demo-carottes', 'sauce', 2, 'Sauce'),
  ('demo-carottes', 'legumes', 1, 'Légumes');

INSERT INTO recipe_ingredients (
  recipe_id, id, position, quantity, unit_id, details_id, group_id, preposition, additional_info
) VALUES
  ('demo-carottes', 'i-2', 2, 1.5, 'gramme', 'tahini', 'sauce', 'de', NULL),
  ('demo-carottes', 'i-1', 1, 200, 'gramme', 'carotte', 'legumes', 'de', 'en bâtonnets'),
  ('demo-carottes', 'i-3', 3, NULL, NULL, 'sel', NULL, NULL, 'au goût');

INSERT INTO recipe_steps VALUES
  ('demo-carottes', 's-2', 2, 'Servir avec le tahini.'),
  ('demo-carottes', 's-1', 1, 'Faire **rôtir** les carottes.');

COMMIT;
