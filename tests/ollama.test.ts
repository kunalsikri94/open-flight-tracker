import { describe, expect, it } from "vitest";

import { sanitizeOllamaText } from "../src/ollama";

describe("sanitizeOllamaText", () => {
  it("removes thinking text", () => {
    expect(sanitizeOllamaText("<think>internal</think>Deal summary")).toBe("Deal summary");
  });
});
