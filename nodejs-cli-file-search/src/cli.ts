#!/usr/bin/env node
import { parseArgs } from "node:util";
import { searchFiles } from "./search.ts";

const USAGE = "usage: pnpm cli <keyword> [--root|-r dir] [--max|-m N]";

try {
  const { values, positionals } = parseArgs({
    options: {
      root: { type: "string", short: "r", default: "." },
      max: { type: "string", short: "m", default: "50" },
      help: { type: "boolean", short: "h", default: false },
    },
    allowPositionals: true,
  });

  if (values.help || positionals.length !== 1) {
    console.error(USAGE);
    process.exit(values.help ? 0 : 1);
  }

  const max = Number(values.max);
  const matches = await searchFiles({
    root: values.root,
    query: positionals[0]!,
    max,
  });

  for (const file of matches) {
    console.log(file);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
