BEGIN;

CREATE TABLE recipe_categories (
  id text PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL UNIQUE
);

CREATE TABLE ingredient_details (
  id text PRIMARY KEY,
  name text NOT NULL,
  plural text
);

CREATE TABLE ingredient_units (
  id text PRIMARY KEY,
  singular text NOT NULL,
  plural text NOT NULL,
  symbol text
);

CREATE TABLE recipes (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  category_id text REFERENCES recipe_categories (id),
  cook_time_minutes integer,
  servings text NOT NULL,
  servings_unit text NOT NULL,
  created_at timestamptz NOT NULL,
  photo_key text CHECK (photo_key ~ '^recipes/[A-Za-z0-9_-]+/[A-Za-z0-9_.-]+[.](webp|avif|jpeg|jpg|png)$')
);

CREATE TABLE recipe_groups (
  recipe_id text REFERENCES recipes (id) ON DELETE CASCADE,
  id text,
  position integer NOT NULL,
  name text NOT NULL,
  PRIMARY KEY (recipe_id, id)
);

CREATE TABLE recipe_ingredients (
  recipe_id text REFERENCES recipes (id) ON DELETE CASCADE,
  id text,
  position integer NOT NULL,
  quantity numeric,
  unit_id text REFERENCES ingredient_units (id),
  details_id text NOT NULL REFERENCES ingredient_details (id),
  group_id text,
  preposition text,
  additional_info text,
  PRIMARY KEY (recipe_id, id),
  FOREIGN KEY (recipe_id, group_id) REFERENCES recipe_groups (recipe_id, id)
);

CREATE TABLE recipe_steps (
  recipe_id text REFERENCES recipes (id) ON DELETE CASCADE,
  id text,
  position integer NOT NULL,
  content text NOT NULL,
  PRIMARY KEY (recipe_id, id)
);

COMMIT;
