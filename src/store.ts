import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

import type { AppData, AppSettings, Deal, SourceAttempt, Watch } from "./types";

const DEFAULT_SETTINGS: AppSettings = {
  pollMinutes: 30
};

export class JsonStore {
  private readonly filePath: string;

  constructor(dataDir: string) {
    this.filePath = path.join(dataDir, "flight-tracker.json");
  }

  async read(): Promise<AppData> {
    try {
      const text = await readFile(this.filePath, "utf8");
      const parsed = JSON.parse(text) as Partial<AppData>;
      return {
        watches: parsed.watches ?? [],
        deals: parsed.deals ?? [],
        attempts: parsed.attempts ?? [],
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) }
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return { watches: [], deals: [], attempts: [], settings: DEFAULT_SETTINGS };
      }
      throw error;
    }
  }

  async write(data: AppData) {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    const tmpPath = `${this.filePath}.${process.pid}.tmp`;
    await writeFile(tmpPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    await rename(tmpPath, this.filePath);
  }

  async listWatches() {
    return (await this.read()).watches;
  }

  async upsertWatch(input: Omit<Watch, "id" | "createdAt" | "updatedAt"> & { id?: string }) {
    const data = await this.read();
    const now = new Date().toISOString();
    const existingIndex = input.id ? data.watches.findIndex((watch) => watch.id === input.id) : -1;
    const watch: Watch = {
      ...input,
      id: input.id ?? randomUUID(),
      createdAt: existingIndex >= 0 ? data.watches[existingIndex].createdAt : now,
      updatedAt: now
    };

    if (existingIndex >= 0) {
      data.watches[existingIndex] = watch;
    } else {
      data.watches.push(watch);
    }

    await this.write(data);
    return watch;
  }

  async addAttempt(input: Omit<SourceAttempt, "id" | "capturedAt">) {
    const data = await this.read();
    const attempt: SourceAttempt = {
      ...input,
      id: randomUUID(),
      capturedAt: new Date().toISOString()
    };
    data.attempts.unshift(attempt);
    data.attempts = data.attempts.slice(0, 500);
    await this.write(data);
    return attempt;
  }

  async addDeal(input: Omit<Deal, "id" | "capturedAt">) {
    const data = await this.read();
    const deal: Deal = {
      ...input,
      id: randomUUID(),
      capturedAt: new Date().toISOString()
    };
    data.deals.unshift(deal);
    data.deals = dedupeDeals(data.deals).slice(0, 500);
    await this.write(data);
    return deal;
  }

  async updateSettings(settings: Partial<AppSettings>) {
    const data = await this.read();
    data.settings = { ...data.settings, ...settings };
    await this.write(data);
    return data.settings;
  }
}

function dedupeDeals(deals: Deal[]) {
  const seen = new Set<string>();
  return deals.filter((deal) => {
    const key = [
      deal.watchId,
      deal.sourceName,
      deal.origin,
      deal.destination,
      deal.departureDate,
      deal.returnDate ?? "",
      deal.priceAmount,
      deal.currency,
      deal.bookingUrl ?? ""
    ].join("|");
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}
