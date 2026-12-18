import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const DB_PATH =
  process.env.DAAD_DB_PATH ?? path.resolve(process.cwd(), "..", "data", "daad.sqlite");

declare global {
  var __daadDb: DatabaseSync | undefined;
  var __daadDbPath: string | undefined;
}

export function getDb(): DatabaseSync {
  if (!globalThis.__daadDb || globalThis.__daadDbPath !== DB_PATH) {
    if (!fs.existsSync(DB_PATH)) {
      throw new Error(
        `SQLite database not found at ${DB_PATH}. Run the scraper first (see README).`,
      );
    }
    const db = new DatabaseSync(DB_PATH, { readOnly: true });
    db.exec("PRAGMA busy_timeout = 8000");
    globalThis.__daadDb = db;
    globalThis.__daadDbPath = DB_PATH;
  }
  return globalThis.__daadDb;
}

export type SqlParam = string | number | null | bigint | Uint8Array;

export function all<T>(sql: string, params: SqlParam[] = []): T[] {
  const rows = getDb().prepare(sql).all(...params);
  // node:sqlite returns null-prototype objects; copy them so they can cross the
  // Server -> Client Component boundary as plain objects.
  return rows.map((row) => ({ ...row })) as unknown as T[];
}

export function get<T>(sql: string, params: SqlParam[] = []): T | undefined {
  const row = getDb().prepare(sql).get(...params);
  return row ? ({ ...row } as unknown as T) : undefined;
}

export function run(sql: string, params: SqlParam[] = []): void {
  getDb().prepare(sql).run(...params);
}
