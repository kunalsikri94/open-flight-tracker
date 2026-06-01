import type { AppConfig } from "../config";
import type { SourceAdapter, SourceStatus, Watch } from "../types";
import { sourceError } from "./utils";

export class AmadeusSource implements SourceAdapter {
  readonly name = "amadeus";

  constructor(private readonly config: AppConfig["sources"]["amadeus"]) {}

  status(): SourceStatus {
    const configured = Boolean(this.config.clientId && this.config.clientSecret);
    return {
      name: this.name,
      enabled: configured,
      configured,
      type: "api",
      policy: ["official API", "requires own credentials"],
      reason: configured ? "Configured with local Amadeus credentials" : "Missing AMADEUS_CLIENT_ID or AMADEUS_CLIENT_SECRET"
    };
  }

  async search(watch: Watch) {
    if (!this.status().configured) {
      return {
        kind: "skipped" as const,
        sourceName: this.name,
        url: null,
        message: "Amadeus credentials are not configured"
      };
    }

    const url = new URL(`${this.config.baseUrl}/v2/shopping/flight-offers`);
    url.searchParams.set("originLocationCode", watch.origin);
    url.searchParams.set("destinationLocationCode", watch.destination);
    url.searchParams.set("departureDate", watch.departureDate);
    if (watch.returnDate) {
      url.searchParams.set("returnDate", watch.returnDate);
    }
    url.searchParams.set("adults", String(watch.adults));
    url.searchParams.set("currencyCode", watch.currency);
    url.searchParams.set("max", "10");

    try {
      const token = await this.getToken();
      const response = await fetch(url, {
        headers: { authorization: `Bearer ${token}` }
      });
      if (!response.ok) {
        return {
          kind: "error" as const,
          sourceName: this.name,
          url: url.toString(),
          message: `Amadeus returned HTTP ${response.status}`,
          raw: await response.text().catch(() => null)
        };
      }

      const payload = (await response.json()) as {
        data?: Array<{
          price?: { grandTotal?: string; currency?: string };
          validatingAirlineCodes?: string[];
        }>;
      };
      const offers = payload.data ?? [];
      const cheapest = offers
        .map((offer) => ({
          amount: Number(offer.price?.grandTotal),
          currency: offer.price?.currency ?? watch.currency,
          airline: offer.validatingAirlineCodes?.join(", ") || null,
          raw: offer
        }))
        .filter((offer) => Number.isFinite(offer.amount))
        .sort((left, right) => left.amount - right.amount)[0];

      if (!cheapest) {
        return {
          kind: "no_price" as const,
          sourceName: this.name,
          url: url.toString(),
          message: "Amadeus returned no priced offers",
          raw: payload
        };
      }

      return {
        kind: "price" as const,
        sourceName: this.name,
        priceAmount: cheapest.amount,
        currency: cheapest.currency,
        bookingUrl: null,
        exact: true,
        airline: cheapest.airline,
        riskFlags: [],
        message: "Priced offer returned by Amadeus",
        raw: cheapest.raw
      };
    } catch (error) {
      return sourceError(this.name, url.toString(), error);
    }
  }

  private async getToken() {
    const response = await fetch(`${this.config.baseUrl}/v1/security/oauth2/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret
      })
    });

    if (!response.ok) {
      throw new Error(`Amadeus token request failed with HTTP ${response.status}`);
    }

    const payload = (await response.json()) as { access_token?: string };
    if (!payload.access_token) {
      throw new Error("Amadeus token response did not include access_token");
    }
    return payload.access_token;
  }
}
