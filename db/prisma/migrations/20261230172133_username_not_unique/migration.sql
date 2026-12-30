-- DropIndex
DROP INDEX "users_username_key";

-- Username is a display name; only email must be unique
DROP INDEX IF EXISTS "users_username_ci_key";
