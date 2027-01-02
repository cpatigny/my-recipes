INSERT INTO recipes (id, slug, title, servings, servings_unit, created_at)
SELECT 'scroll-' || n, 'scroll-' || n, 'Essai défilement ' || n, '2', 'parts', '2020-01-01'
FROM generate_series(1, 41) AS n;
