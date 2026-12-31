import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { searchFiles } from "./search.ts";

let root: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "file-search-"));
  await mkdir(path.join(root, "sub"), { recursive: true });
  await mkdir(path.join(root, "node_modules"), { recursive: true });
  await writeFile(path.join(root, "Report.txt"), "a");
  await writeFile(path.join(root, "sub", "report-2.md"), "b");
  await writeFile(path.join(root, "node_modules", "report.js"), "c");
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("searchFiles", () => {
  it("matches case-insensitively and ignores default directories", async () => {
    const found = await searchFiles({ root, query: "REPORT" });
    expect(found).toEqual([
      path.join(root, "Report.txt"),
      path.join(root, "sub", "report-2.md"),
    ]);
  });

  it("respects max limit", async () => {
    const found = await searchFiles({ root, query: "report", max: 1 });
    expect(found).toEqual([path.join(root, "Report.txt")]);
  });

  it("returns empty array for blank query", async () => {
    expect(await searchFiles({ root, query: "   " })).toEqual([]);
  });

  it("rejects non-directory root and aborted signal", async () => {
    await expect(
      searchFiles({ root: path.join(root, "Report.txt"), query: "report" }),
    ).rejects.toThrow("not a directory");

    const controller = new AbortController();
    controller.abort(new Error("cancelled"));
    await expect(
      searchFiles({ root, query: "report", signal: controller.signal }),
    ).rejects.toThrow("cancelled");
  });
});
