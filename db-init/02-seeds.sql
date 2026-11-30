INSERT INTO recipe (title, minutes, portions, difficulty, created_at)
  SELECT seed.title, seed.minutes, seed.portions, seed.difficulty, now()
  FROM (
    VALUES
      ('Spaghetti Carbonara', 20, 2, null),
      ('Linsen-Curry', 35, 4, null),
      ('Maultaschen', 15, 3, 'Einfach')
  ) AS seed(title, minutes, portions, difficulty)
  WHERE NOT EXISTS (
    SELECT 1 FROM recipe existing WHERE existing.title = seed.title
  );

  INSERT INTO ingredient (name, created_at) VALUES
  ('Spaghetti', now()), 
  ('Ei', now()), 
  ('Speck', now()), 
  ('Linsen', now()), 
  ('Kokosmilch', now()), 
  ('Zwiebel', now()),
  ('Mehl', now()),
  ('Petersilie', now()),
  ('Spinat', now()),
  ('Brötchen', now())
  ON CONFLICT (name) DO NOTHING;
  

  INSERT INTO recipe_ingredient (recipe_id, ingredient_id, amount, created_at)
  SELECT r.id, i.id, amounts.amount, now()
  FROM (
    VALUES
      ('Spaghetti Carbonara', 'Spaghetti', '200 g'),
      ('Spaghetti Carbonara', 'Ei', '2 Stück'),
      ('Spaghetti Carbonara', 'Speck', '100 g'),
      ('Linsen-Curry', 'Linsen', '250 g'),
      ('Linsen-Curry', 'Kokosmilch', '400 ml'),
      ('Linsen-Curry', 'Zwiebel', '1 Stück'),
      ('Maultaschen', 'Mehl', '200 g'),
      ('Maultaschen', 'Ei', '3 Stück'),
      ('Maultaschen', 'Petersilie', '50 g'),
      ('Maultaschen', 'Spinat', '500 g'),
      ('Maultaschen', 'Brötchen', '1 Stück')
  ) AS amounts(recipe_title, ingredient_name, amount)
  JOIN recipe r ON r.title = amounts.recipe_title
  JOIN ingredient i ON i.name = amounts.ingredient_name
  ON CONFLICT (recipe_id, ingredient_id) DO NOTHING;
  

-- Eine Kategorie kann vielen Rezepten zugeordnet sein; jedes Rezept verweist auf eine Kategorie.
INSERT INTO recipe_category (name)
VALUES ('Vegetarisch')
ON CONFLICT (name) DO NOTHING;


UPDATE recipe
SET category_id = recipe_category.id
FROM recipe_category
WHERE recipe_category.name = 'Vegetarisch'
  AND recipe.title = 'Linsen-Curry'
  AND recipe.category_id IS DISTINCT FROM recipe_category.id;