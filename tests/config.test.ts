import { describe, expect, it } from "vitest";

import { loadConfig } from "../src/config";

describe("loadConfig", () => {
  it("does not require secrets by default", () => {
    const config = loadConfig({}, "/tmp/open-flight-tracker-test");

    expect(config.sources.amadeus.clientId).toBe("");
    expect(config.sources.amadeus.clientSecret).toBe("");
    expect(config.sources.serpApi.apiKey).toBe("");
    expect(config.sources.browserProbesEnabled).toBe(false);
  });
});
