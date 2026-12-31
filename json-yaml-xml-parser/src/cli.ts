#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { detectFormat, parseDocument } from "./parser.ts";

const USAGE = "usage: pnpm cli <file> [--format|-f json|yaml|xml]";

try {
  const { values, positionals } = parseArgs({
    options: {
      format: { type: "string", short: "f" },
      help: { type: "boolean", short: "h", default: false },
    },
    allowPositionals: true,
  });

  if (values.help || positionals.length !== 1) {
    console.error(USAGE);
    process.exit(values.help ? 0 : 1);
  }

  const filePath = path.resolve(positionals[0]!);
  const format = detectFormat(filePath, values.format);
  const source = await readFile(filePath, "utf8");
  const data = parseDocument(source, format);
  console.log(JSON.stringify(data, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
