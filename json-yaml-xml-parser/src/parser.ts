import path from "node:path";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { parse as parseYaml } from "yaml";

export type Format = "json" | "yaml" | "xml";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  processEntities: true,
});

export function detectFormat(filePath: string, explicit?: string): Format {
  const raw = (explicit || path.extname(filePath).slice(1)).toLowerCase();
  const normalized = raw === "yml" ? "yaml" : raw;
  if (normalized === "json" || normalized === "yaml" || normalized === "xml") {
    return normalized;
  }
  throw new Error(`unsupported format: "${raw}"`);
}

export function parseDocument(source: string, format: Format): unknown {
  switch (format) {
    case "json":
      return JSON.parse(source);
    case "yaml":
      return parseYaml(source);
    case "xml": {
      const check = XMLValidator.validate(source);
      if (check !== true) {
        throw new Error(`invalid XML: ${check.err.msg}`);
      }
      return xmlParser.parse(source);
    }
    default: {
      const unreachable: never = format;
      throw new Error(`unsupported format: ${String(unreachable)}`);
    }
  }
}
