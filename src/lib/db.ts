import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { drizzle as postgres } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { migrate as migrateLocal } from "drizzle-orm/pglite/migrator";
import { migrate as migratePG } from "drizzle-orm/node-postgres/migrator";
export function connect() {
  const config = { migrationsFolder: "./migrations" };
  if (process.env.DATABASE_URL) {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 8,
    });
    const db = postgres(pool, { schema });
    return {
      db,
      close: () => pool.end(),
      migrate: () => migratePG(db, config),
    };
  }
  if (
    !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(
      process.env.BETTER_AUTH_URL || "",
    )
  )
    throw Error("DATABASE_URL required outside localhost");
  const file = new PGlite(
    (process.env.SP_TEST_DIR || "./.local") + "/postgres",
  );
  const db = drizzle(file, { schema });
  return {
    db,
    file,
    close: () => file.close(),
    migrate: () => migrateLocal(db, config),
  };
}
const cache = globalThis as typeof globalThis & {
  spDatabase?: ReturnType<typeof connect>;
};
export const database = () => (cache.spDatabase ??= connect()).db;

export function localFile() {
  const d = cache.spDatabase;
  return d && "file" in d ? d.file : null;
}
