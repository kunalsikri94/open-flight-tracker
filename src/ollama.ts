import type { AppConfig } from "./config";
import type { Deal, Watch } from "./types";

export class OllamaClient {
  constructor(private readonly config: AppConfig["ollama"]) {}

  async summarizeDeal(watch: Watch, deal: Omit<Deal, "id" | "capturedAt">) {
    if (!this.config.enabled) {
      return null;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    try {
      const response = await fetch(`${this.config.baseUrl}/api/generate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: this.config.model,
          stream: false,
          prompt: [
            "Summarize this flight deal in one concise sentence.",
            "Do not invent facts. Mention price, route, dates, and source.",
            `Watch: ${watch.name}`,
            `Route: ${deal.origin} to ${deal.destination}`,
            `Dates: ${deal.departureDate}${deal.returnDate ? ` to ${deal.returnDate}` : ""}`,
            `Price: ${deal.priceAmount} ${deal.currency}`,
            `Source: ${deal.sourceName}`,
            `Risks: ${deal.riskFlags.join(", ") || "none"}`
          ].join("\n")
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        return null;
      }

      const payload = (await response.json()) as { response?: string };
      return sanitizeOllamaText(payload.response ?? "");
    } catch (_error) {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }
}

export function sanitizeOllamaText(value: string) {
  return value
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<\/think>/gi, "")
    .trim();
}
