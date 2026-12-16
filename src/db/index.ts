import { mkdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";

/**
 * Локальная база: настоящий PostgreSQL (PGlite), файлы лежат в `.data/pgdata`.
 * Ставить и запускать отдельный сервер базы не нужно.
 *
 * PGlite открывает папку одним процессом, поэтому клиент хранится в globalThis,
 * иначе горячая перезагрузка Next.js открыла бы базу второй раз.
 */
// PGLITE_DATA_DIR=memory:// включает базу в памяти (так работают тесты)
const IN_MEMORY = process.env.PGLITE_DATA_DIR === "memory://";
const DATA_DIR = IN_MEMORY
  ? "memory://"
  : path.resolve(process.cwd(), ".data", "pgdata");
const MIGRATIONS_DIR = path.resolve(process.cwd(), "drizzle");

const globalForDb = globalThis as unknown as { __officeCrmPg?: PGlite };

function openClient(): PGlite {
  // PGlite создаёт только последнюю папку пути, родительскую делаем сами
  if (!IN_MEMORY) mkdirSync(path.dirname(DATA_DIR), { recursive: true });
  return new PGlite(DATA_DIR);
}

const client = globalForDb.__officeCrmPg ?? openClient();
globalForDb.__officeCrmPg = client;

export const db = drizzle(client, { schema });

/** Применяет миграции из папки `drizzle/`. Безопасно вызывать много раз. */
export async function runMigrations(): Promise<void> {
  await migrate(db, { migrationsFolder: MIGRATIONS_DIR });
}

export async function closeDb(): Promise<void> {
  await client.close();
  globalForDb.__officeCrmPg = undefined;
}
