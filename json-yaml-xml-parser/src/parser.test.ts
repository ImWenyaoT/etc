import { describe, expect, it } from "vitest";
import { detectFormat, parseDocument } from "./parser.ts";

describe("detectFormat", () => {
  it("normalizes extension and explicit format", () => {
    expect(detectFormat("config.yml")).toBe("yaml");
    expect(detectFormat("data.JSON")).toBe("json");
    expect(detectFormat("feed.txt", "XML")).toBe("xml");
  });

  it("throws on unsupported format", () => {
    expect(() => detectFormat("notes.txt")).toThrow("unsupported format");
  });
});

describe("parseDocument", () => {
  it("parses JSON, YAML, and XML", () => {
    expect(parseDocument('{"a":1,"b":[true]}', "json")).toEqual({
      a: 1,
      b: [true],
    });
    expect(parseDocument("name: demo\ncount: 3\n", "yaml")).toEqual({
      name: "demo",
      count: 3,
    });
    expect(
      parseDocument('<book id="1"><title>TS</title></book>', "xml"),
    ).toEqual({
      book: { "@_id": "1", title: "TS" },
    });
  });

  it("rejects malformed documents", () => {
    expect(() => parseDocument("{bad", "json")).toThrow();
    expect(() => parseDocument("<a><b></a>", "xml")).toThrow("invalid XML");
  });
});
