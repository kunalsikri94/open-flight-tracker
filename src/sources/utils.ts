import type { SourceSearchResult } from "../types";

export function lowestPriceFromText(text: string, preferredCurrency = "CAD") {
  const matches = [...text.matchAll(/(?:CA\$|C\$|CAD|USD|\$)\s*([0-9][0-9,]*(?:\.[0-9]{2})?)/gi)];
  const prices = matches
    .map((match) => ({
      amount: Number(match[1].replace(/,/g, "")),
      currency: normalizeCurrency(match[0], preferredCurrency)
    }))
    .filter((price) => Number.isFinite(price.amount) && price.amount > 0);

  prices.sort((left, right) => left.amount - right.amount);
  return prices[0] ?? null;
}

export function normalizeCurrency(text: string, preferredCurrency: string) {
  if (/USD/i.test(text)) {
    return "USD";
  }
  if (/CA\$|C\$|CAD/i.test(text)) {
    return "CAD";
  }
  return preferredCurrency.toUpperCase();
}

export function classifyBlocked(title: string, body: string) {
  return /bot|captcha|challenge|unusual traffic|access denied|verify you are human|are you a person or a robot|blocked|whaleguard/i.test(
    `${title}\n${body.slice(0, 4000)}`
  );
}

export function sourceError(sourceName: string, url: string | null, error: unknown): SourceSearchResult {
  return {
    kind: "error",
    sourceName,
    url,
    message: error instanceof Error ? error.message : String(error),
    raw: null
  };
}

export function buildKayakUrl(origin: string, destination: string, departureDate: string, returnDate: string | null) {
  const datePart = returnDate ? `${departureDate}/${returnDate}` : departureDate;
  return `https://www.ca.kayak.com/flights/${origin}-${destination}/${datePart}?sort=bestflight_a`;
}

export function buildTripComFallbackUrl(
  origin: string,
  destination: string,
  departureDate: string,
  returnDate: string | null,
  adults: number
) {
  const route = tripComRoute(origin, destination);
  const url = new URL(`https://ca.trip.com/flights/${route.originSlug}-to-${route.destinationSlug}/tickets-${route.originCode.toLowerCase()}-${route.destinationCode.toLowerCase()}/`);
  url.searchParams.set("ddate", departureDate);
  if (returnDate) {
    url.searchParams.set("rdate", returnDate);
  }
  url.searchParams.set("dcity", route.originCode);
  url.searchParams.set("acity", route.destinationCode);
  url.searchParams.set("dairport", origin);
  url.searchParams.set("aairport", destination);
  url.searchParams.set("flighttype", returnDate ? "rt" : "s");
  url.searchParams.set("class", "y");
  url.searchParams.set("quantity", String(adults));
  url.searchParams.set("searchboxarg", "t");
  url.searchParams.set("sort", "recommended");
  return url.toString();
}

function tripComRoute(origin: string, destination: string) {
  return {
    originSlug: CITY_SLUGS[origin] ?? origin.toLowerCase(),
    destinationSlug: CITY_SLUGS[destination] ?? destination.toLowerCase(),
    originCode: CITY_CODES[origin] ?? origin,
    destinationCode: CITY_CODES[destination] ?? destination
  };
}

const CITY_CODES: Record<string, string> = {
  YYZ: "YTO",
  YTZ: "YTO",
  YHM: "YTO",
  YVR: "YVR",
  YXX: "YVR"
};

const CITY_SLUGS: Record<string, string> = {
  YYZ: "toronto",
  YTZ: "toronto",
  YHM: "toronto",
  YVR: "vancouver",
  YXX: "vancouver"
};
