import { mkdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";

/** Opens a database and creates any missing tables. With no folder, it lives in memory (for tests). */
export async function openDb(folder?: string) {
  if (folder) mkdirSync(path.dirname(folder), { recursive: true });
  const db = drizzle({ client: new PGlite(folder), schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return db;
}

type Db = Awaited<ReturnType<typeof openDb>>;

// `next dev` reloads this file on every edit. Keeping the connection on globalThis
// stops it from opening the same database folder twice.
const store = globalThis as typeof globalThis & { codevivaDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  store.codevivaDb ??= openDb(path.join(process.cwd(), ".data", "pglite")).catch((error) => {
    store.codevivaDb = undefined; // let the next request try again
    throw error;
  });
  return store.codevivaDb;
}
