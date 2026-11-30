CREATE TABLE IF NOT EXISTS "recipe_category"(
    "id" SERIAL PRIMARY KEY NOT NULL,
    "name" VARCHAR(255) NOT NULL
);
CREATE TABLE IF NOT EXISTS "recipe"(
    "id" SERIAL PRIMARY KEY NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "minutes" INTEGER NULL,
    "portions" INTEGER NULL,
    "difficulty" VARCHAR(255) NULL,
    "category_id" INTEGER NULL,
    "created_at" TIMESTAMP(0) WITH
        TIME zone NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "recipe_category_name_unique"
    ON "recipe_category"("name");
ALTER TABLE
    "recipe" ADD CONSTRAINT "recipe_category_id_foreign" FOREIGN KEY("category_id") REFERENCES "recipe_category"("id");
CREATE TABLE IF NOT EXISTS "ingredient"(
    "id" SERIAL PRIMARY KEY NOT NULL,
    "name" VARCHAR(255) NOT NULL UNIQUE,
    "created_at" TIMESTAMP(0) WITH
        TIME zone NOT NULL
);
ALTER TABLE
    "ingredient" ADD CONSTRAINT "ingredient_name_unique" UNIQUE("name");
CREATE TABLE IF NOT EXISTS "recipe_ingredient"(
    "recipe_id" BIGINT NOT NULL,
    "ingredient_id" BIGINT NOT NULL,
    "amount" VARCHAR(100) NOT NULL,
    "created_at" TIMESTAMP(0) WITH
        TIME zone NOT NULL,
    PRIMARY KEY("recipe_id", "ingredient_id")
);
ALTER TABLE
    "recipe_ingredient" ADD CONSTRAINT "recipe_ingredient_recipe_id_foreign" FOREIGN KEY("recipe_id") REFERENCES "recipe"("id") ON DELETE CASCADE;
ALTER TABLE
    "recipe_ingredient" ADD CONSTRAINT "recipe_ingredient_ingredient_id_foreign" FOREIGN KEY("ingredient_id") REFERENCES "ingredient"("id");
