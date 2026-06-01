import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { Monitor } from "../src/monitor";
import { OllamaClient } from "../src/ollama";
import { DemoSource } from "../src/sources/demoSource";
import { JsonStore } from "../src/store";

describe("Monitor", () => {
  it("logs source attempts and deals", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "open-flight-tracker-"));
    try {
      const store = new JsonStore(dir);
      await store.upsertWatch({
        name: "Test watch",
        enabled: true,
        origin: "YYZ",
        destination: "YVR",
        departureDate: "2026-05-13",
        returnDate: "2026-05-20",
        tripMode: "round_trip",
        adults: 2,
        currency: "CAD",
        maxPrice: null
      });

      const monitor = new Monitor(
        store,
        [new DemoSource()],
        new OllamaClient({ enabled: false, baseUrl: "http://127.0.0.1:11434", model: "llama3.1" })
      );
      const summary = await monitor.runOnce();
      const data = await store.read();

      expect(summary.pricesFound).toBe(1);
      expect(data.attempts).toHaveLength(1);
      expect(data.deals).toHaveLength(1);
      expect(data.deals[0].sourceName).toBe("demo-fixture");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
