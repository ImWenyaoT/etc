#!/usr/bin/env node
import { parseArgs } from "node:util";
import { sortRandom } from "./rbtree.ts";

const USAGE = "usage: pnpm cli [--count|-n N]";

try {
  const { values, positionals } = parseArgs({
    options: {
      count: { type: "string", short: "n", default: "10000" },
      help: { type: "boolean", short: "h", default: false },
    },
    allowPositionals: true,
  });

  if (values.help || positionals.length > 0) {
    console.error(USAGE);
    process.exit(values.help ? 0 : 1);
  }

  const result = sortRandom(Number(values.count));
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
