import { z } from "zod";
import { MAX_SCORE, POINTS_PER_FOOD } from "@/game/snake";
import type { QueryExecutor } from "./db";

export const createScoreSchema = z.object({
  name: z.string().trim().min(1).max(40),
  score: z
    .number()
    .int()
    .min(0)
    .max(MAX_SCORE)
    .refine(
      (n) => n % POINTS_PER_FOOD === 0,
      `score must be a multiple of ${POINTS_PER_FOOD}`,
    ),
});

export interface ScoreEntry {
  id: number;
  name: string;
  score: number;
  createdAt: string;
}

type ScoreRow = {
  id: number;
  name: string;
  score: number;
  created_at: Date | string;
};

const toEntry = (row: ScoreRow): ScoreEntry => ({
  id: row.id,
  name: row.name,
  score: row.score,
  createdAt:
    row.created_at instanceof Date
      ? row.created_at.toISOString()
      : row.created_at,
});

export async function listScores(
  db: QueryExecutor,
  limit = 10,
): Promise<ScoreEntry[]> {
  const { rows } = await db.query<ScoreRow>(
    "SELECT id, name, score, created_at FROM snake_scores ORDER BY score DESC, id ASC LIMIT $1",
    [limit],
  );
  return rows.map(toEntry);
}

export async function addScore(
  db: QueryExecutor,
  input: z.infer<typeof createScoreSchema>,
): Promise<ScoreEntry> {
  const { rows } = await db.query<ScoreRow>(
    "INSERT INTO snake_scores (name, score) VALUES ($1, $2) RETURNING id, name, score, created_at",
    [input.name, input.score],
  );
  return toEntry(rows[0]!);
}
