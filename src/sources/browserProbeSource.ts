import type { SourceAdapter, SourceStatus, Watch } from "../types";
import { buildKayakUrl, buildTripComFallbackUrl, classifyBlocked, lowestPriceFromText, sourceError } from "./utils";

type BrowserProbeDefinition = {
  name: string;
  buildUrl(watch: Watch): string;
};

export class BrowserProbeSource implements SourceAdapter {
  readonly name: string;

  constructor(
    private readonly definition: BrowserProbeDefinition,
    private readonly enabled: boolean
  ) {
    this.name = definition.name;
  }

  status(): SourceStatus {
    return {
      name: this.name,
      enabled: this.enabled,
      configured: this.enabled,
      type: "browser",
      policy: ["public pages only", "low frequency", "no captcha bypass", "no login bypass"],
      reason: this.enabled
        ? "Public page probe enabled by ENABLE_BROWSER_PROBES"
        : "Disabled by default; set ENABLE_BROWSER_PROBES=true to use public page probes"
    };
  }

  async search(watch: Watch) {
    const url = this.definition.buildUrl(watch);
    if (!this.enabled) {
      return {
        kind: "skipped" as const,
        sourceName: this.name,
        url,
        message: "Browser probes are disabled"
      };
    }

    try {
      const { chromium } = await import("playwright");
      const browser = await chromium.launch({ headless: true });
      const page = await browser.newPage({
        locale: "en-CA",
        timezoneId: "America/Toronto",
        userAgent:
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0 Safari/537.36"
      });

      try {
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
        await page.waitForLoadState("networkidle", { timeout: 12_000 }).catch(() => undefined);
        const title = await page.title();
        const body = await page.locator("body").innerText().catch(() => "");

        if (classifyBlocked(title, body)) {
          return {
            kind: "blocked" as const,
            sourceName: this.name,
            url,
            message: "Source returned a bot/challenge/block page",
            raw: { title, snippet: body.slice(0, 500) }
          };
        }

        const price = lowestPriceFromText(body, watch.currency);
        if (!price) {
          return {
            kind: "no_price" as const,
            sourceName: this.name,
            url,
            message: "Page loaded but no price text was captured",
            raw: { title, snippet: body.slice(0, 500) }
          };
        }

        return {
          kind: "price" as const,
          sourceName: this.name,
          priceAmount: price.amount,
          currency: price.currency,
          bookingUrl: url,
          exact: true,
          airline: null,
          riskFlags: ["public-page-observed"],
          message: "Observed price on public result page",
          raw: { title }
        };
      } finally {
        await page.close().catch(() => undefined);
        await browser.close().catch(() => undefined);
      }
    } catch (error) {
      return sourceError(this.name, url, error);
    }
  }
}

export function buildBrowserProbeSources(enabled: boolean) {
  return [
    new BrowserProbeSource(
      {
        name: "kayak-public-page",
        buildUrl: (watch) => buildKayakUrl(watch.origin, watch.destination, watch.departureDate, watch.returnDate)
      },
      enabled
    ),
    new BrowserProbeSource(
      {
        name: "tripcom-public-page",
        buildUrl: (watch) =>
          buildTripComFallbackUrl(
            watch.origin,
            watch.destination,
            watch.departureDate,
            watch.returnDate,
            watch.adults
          )
      },
      enabled
    )
  ];
}
