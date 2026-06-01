import { describe, expect, it } from "vitest";

import { buildKayakUrl, buildTripComFallbackUrl, classifyBlocked, lowestPriceFromText } from "../src/sources/utils";

describe("source utils", () => {
  it("extracts the lowest visible CAD price", () => {
    expect(lowestPriceFromText("Direct C$ 596 1 stop C$ 580", "CAD")).toEqual({
      amount: 580,
      currency: "CAD"
    });
  });

  it("classifies bot pages", () => {
    expect(classifyBlocked("Bot or Not?", "Show us your human side")).toBe(true);
  });

  it("builds source URLs without secrets", () => {
    expect(buildKayakUrl("YYZ", "YVR", "2026-05-13", "2026-05-20")).toContain(
      "/flights/YYZ-YVR/2026-05-13/2026-05-20"
    );
    expect(buildTripComFallbackUrl("YYZ", "YVR", "2026-05-13", "2026-05-20", 2)).toContain(
      "quantity=2"
    );
  });
});
