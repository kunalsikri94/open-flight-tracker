import type { AppConfig } from "../config";
import type { SourceAdapter, SourceStatus, Watch } from "../types";
import { sourceError } from "./utils";

export class SerpApiGoogleFlightsSource implements SourceAdapter {
  readonly name = "serpapi-google-flights";

  constructor(private readonly config: AppConfig["sources"]["serpApi"]) {}

  status(): SourceStatus {
    const configured = Boolean(this.config.apiKey);
    return {
      name: this.name,
      enabled: configured,
      configured,
      type: "api",
      policy: ["third-party API", "requires own API key"],
      reason: configured ? "Configured with local SerpApi key" : "Missing SERPAPI_KEY"
    };
  }

  async search(watch: Watch) {
    if (!this.status().configured) {
      return {
        kind: "skipped" as const,
        sourceName: this.name,
        url: null,
        message: "SerpApi key is not configured"
      };
    }

    const url = new URL(this.config.baseUrl);
    url.searchParams.set("engine", "google_flights");
    url.searchParams.set("departure_id", watch.origin);
    url.searchParams.set("arrival_id", watch.destination);
    url.searchParams.set("outbound_date", watch.departureDate);
    if (watch.returnDate) {
      url.searchParams.set("return_date", watch.returnDate);
    }
    url.searchParams.set("currency", watch.currency);
    url.searchParams.set("adults", String(watch.adults));
    url.searchParams.set("api_key", this.config.apiKey);

    try {
      const response = await fetch(url);
      if (!response.ok) {
        return {
          kind: "error" as const,
          sourceName: this.name,
          url: redactApiKey(url),
          message: `SerpApi returned HTTP ${response.status}`,
          raw: await response.text().catch(() => null)
        };
      }

      const payload = (await response.json()) as {
        best_flights?: Array<{ price?: number; airline?: string }>;
        other_flights?: Array<{ price?: number; airline?: string }>;
      };
      const allFlights = [...(payload.best_flights ?? []), ...(payload.other_flights ?? [])];
      const cheapest = allFlights
        .map((flight) => ({ ...flight, price: Number(flight.price) }))
        .filter((flight) => Number.isFinite(flight.price))
        .sort((left, right) => left.price - right.price)[0];

      if (!cheapest) {
        return {
          kind: "no_price" as const,
          sourceName: this.name,
          url: redactApiKey(url),
          message: "SerpApi returned no priced flights",
          raw: payload
        };
      }

      return {
        kind: "price" as const,
        sourceName: this.name,
        priceAmount: cheapest.price,
        currency: watch.currency,
        bookingUrl: null,
        exact: true,
        airline: cheapest.airline ?? null,
        riskFlags: [],
        message: "Google Flights result returned by SerpApi",
        raw: cheapest
      };
    } catch (error) {
      return sourceError(this.name, redactApiKey(url), error);
    }
  }
}

function redactApiKey(url: URL) {
  const clone = new URL(url.toString());
  clone.searchParams.set("api_key", "REDACTED");
  return clone.toString();
}
