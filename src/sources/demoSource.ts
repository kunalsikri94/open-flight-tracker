import type { SourceAdapter, SourceStatus, Watch } from "../types";

export class DemoSource implements SourceAdapter {
  readonly name = "demo-fixture";

  status(): SourceStatus {
    return {
      name: this.name,
      enabled: true,
      configured: true,
      type: "demo",
      policy: ["local fixture", "no network"],
      reason: "Deterministic demo source for first run and tests"
    };
  }

  async search(watch: Watch) {
    const basePrice = watch.origin === "YYZ" && watch.destination === "YVR" ? 596 : 420;
    const priceAmount = Math.max(99, basePrice + Math.max(0, watch.adults - 1) * 75);
    return {
      kind: "price" as const,
      sourceName: this.name,
      priceAmount,
      currency: watch.currency,
      bookingUrl: null,
      exact: false,
      airline: "Demo Airlines",
      riskFlags: ["demo-data"],
      message: "Demo fixture price, not a live fare",
      raw: { watchId: watch.id }
    };
  }
}
