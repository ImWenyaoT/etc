import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { initSchema } from "./db";
import { addScore, createScoreSchema, listScores } from "./scores";

let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  await initSchema(db);
});

afterEach(async () => {
  await db.close();
});

describe("PostgreSQL scores", () => {
  it("stores and ranks scores descending, tie-breaking by submission order", async () => {
    await addScore(db, { name: "Alice", score: 120 });
    await addScore(db, { name: "Bob", score: 250 });
    await addScore(db, { name: "Cara", score: 120 });

    const top = await listScores(db, 10);
    expect(top.map((s) => [s.name, s.score])).toEqual([
      ["Bob", 250],
      ["Alice", 120],
      ["Cara", 120],
    ]);
  });

  it("validates payload with Zod schema including perfect clear score", async () => {
    expect(
      createScoreSchema.safeParse({ name: "  Sam ", score: 40 }).data,
    ).toEqual({
      name: "Sam",
      score: 40,
    });
    expect(
      createScoreSchema.safeParse({ name: "Pro", score: 5730 }).success,
    ).toBe(true);
    expect(
      createScoreSchema.safeParse({ name: "TooHigh", score: 5740 }).success,
    ).toBe(false);
    expect(createScoreSchema.safeParse({ name: "", score: 40 }).success).toBe(
      false,
    );
    expect(
      createScoreSchema.safeParse({ name: "Sam", score: 15 }).success,
    ).toBe(false);

    const saved = await addScore(db, { name: "Pro", score: 5730 });
    expect(saved.score).toBe(5730);
  });
});
