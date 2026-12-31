import { readdir, stat } from "node:fs/promises";
import path from "node:path";

export interface SearchOptions {
  root: string;
  query: string;
  max?: number;
  ignored?: readonly string[];
  signal?: AbortSignal;
}

const DEFAULT_IGNORED = [".git", "node_modules", "dist", "coverage", ".next"];

/**
 * Case-insensitive filename substring search using iterative BFS (LeetCode 102/200 pattern).
 * Avoids recursion stack limits and stops as soon as `max` matches are found.
 */
export async function searchFiles(options: SearchOptions): Promise<string[]> {
  const { signal, max = 50 } = options;
  signal?.throwIfAborted();

  if (!Number.isInteger(max) || max < 1) {
    throw new RangeError("max must be a positive integer");
  }

  const root = path.resolve(options.root);
  if (!(await stat(root)).isDirectory()) {
    throw new Error(`not a directory: ${root}`);
  }

  const query = options.query.trim().toLowerCase();
  if (!query) return [];

  const ignored = new Set(options.ignored ?? DEFAULT_IGNORED);
  const results: string[] = [];
  const queue: string[] = [root];

  for (let head = 0; head < queue.length && results.length < max; head++) {
    signal?.throwIfAborted();
    const dir = queue[head]!;
    // oxlint-disable-next-line eslint/no-await-in-loop
    const entries = await readdir(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!ignored.has(entry.name)) {
          queue.push(path.join(dir, entry.name));
        }
      } else if (entry.isFile() && entry.name.toLowerCase().includes(query)) {
        results.push(path.join(dir, entry.name));
        if (results.length >= max) break;
      }
    }
  }

  return results;
}
