import type { OllamaClient } from "./ollama";
import type { JsonStore } from "./store";
import type { Deal, MonitorSummary, SourceAdapter, SourceAttemptStatus, SourceSearchResult, Watch } from "./types";

export class Monitor {
  private running = false;
  private lastSummary: MonitorSummary | null = null;

  constructor(
    private readonly store: JsonStore,
    private readonly sources: SourceAdapter[],
    private readonly ollama: OllamaClient
  ) {}

  status() {
    return {
      running: this.running,
      lastSummary: this.lastSummary,
      sources: this.sources.map((source) => source.status())
    };
  }

  async runOnce(): Promise<MonitorSummary> {
    if (this.running) {
      throw new Error("Monitor is already running");
    }

    this.running = true;
    const startedAt = new Date().toISOString();
    let sourceChecks = 0;
    let pricesFound = 0;
    let blocked = 0;
    let errors = 0;

    try {
      const watches = (await this.store.listWatches()).filter((watch) => watch.enabled);
      for (const watch of watches) {
        for (const source of this.sources) {
          const result = await source.search(watch);
          sourceChecks += 1;
          await this.logAttempt(watch, result);

          if (result.kind === "price") {
            pricesFound += 1;
            const deal = await this.buildDeal(watch, result);
            await this.store.addDeal(deal);
          } else if (result.kind === "blocked") {
            blocked += 1;
          } else if (result.kind === "error") {
            errors += 1;
          }
        }
      }

      this.lastSummary = {
        startedAt,
        finishedAt: new Date().toISOString(),
        watchCount: watches.length,
        sourceChecks,
        pricesFound,
        blocked,
        errors
      };
      return this.lastSummary;
    } finally {
      this.running = false;
    }
  }

  private async buildDeal(watch: Watch, result: Extract<SourceSearchResult, { kind: "price" }>) {
    const deal: Omit<Deal, "id" | "capturedAt"> = {
      watchId: watch.id,
      sourceName: result.sourceName,
      origin: watch.origin,
      destination: watch.destination,
      departureDate: watch.departureDate,
      returnDate: watch.returnDate,
      tripMode: watch.tripMode,
      adults: watch.adults,
      priceAmount: result.priceAmount,
      currency: result.currency,
      bookingUrl: result.bookingUrl,
      exact: result.exact,
      airline: result.airline,
      riskFlags: addPriceRiskFlags(watch, result),
      summary: null,
      raw: result.raw
    };

    deal.summary = await this.ollama.summarizeDeal(watch, deal);
    return deal;
  }

  private async logAttempt(watch: Watch, result: SourceSearchResult) {
    await this.store.addAttempt({
      watchId: watch.id,
      sourceName: result.sourceName,
      status: mapAttemptStatus(result),
      url: result.kind === "price" ? result.bookingUrl : result.url,
      priceAmount: result.kind === "price" ? result.priceAmount : null,
      currency: result.kind === "price" ? result.currency : null,
      message: result.message
    });
  }
}

function mapAttemptStatus(result: SourceSearchResult): SourceAttemptStatus {
  if (result.kind === "price") {
    return "price_found";
  }
  if (result.kind === "no_price") {
    return "no_price";
  }
  return result.kind;
}

function addPriceRiskFlags(watch: Watch, result: Extract<SourceSearchResult, { kind: "price" }>) {
  const flags = [...result.riskFlags];
  if (watch.maxPrice !== null && result.priceAmount > watch.maxPrice) {
    flags.push("above-watch-max-price");
  }
  if (!result.exact) {
    flags.push("not-exact-result");
  }
  return [...new Set(flags)];
}
