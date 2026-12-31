import { Pool } from "pg";
import { MAX_SCORE } from "@/game/snake";

export interface QueryExecutor {
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<{ rows: T[] }>;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS snake_scores (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    score INTEGER NOT NULL CHECK (score >= 0 AND score <= ${MAX_SCORE}),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS snake_scores_rank_idx
    ON snake_scores (score DESC, id ASC)`,
];

const globalState = globalThis as typeof globalThis & {
  __snakePool?: Pool;
  __snakeInit?: Promise<void>;
};

export async function initSchema(db: QueryExecutor): Promise<void> {
  for (const sql of SCHEMA_STATEMENTS) {
    // oxlint-disable-next-line eslint/no-await-in-loop
    await db.query(sql);
  }
}

export async function getDb(): Promise<QueryExecutor> {
  if (!globalState.__snakePool) {
    globalState.__snakePool = new Pool({
      connectionString:
        process.env.DATABASE_URL ??
        "postgres://postgres:postgres@localhost:5432/etc",
    });
  }
  const pool = globalState.__snakePool;
  if (!globalState.__snakeInit) {
    globalState.__snakeInit = initSchema(pool).catch((err) => {
      globalState.__snakeInit = undefined;
      throw err;
    });
  }
  await globalState.__snakeInit;
  return pool;
}
