export type TripMode = "round_trip" | "one_way";

export type Watch = {
  id: string;
  name: string;
  enabled: boolean;
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string | null;
  tripMode: TripMode;
  adults: number;
  currency: string;
  maxPrice: number | null;
  createdAt: string;
  updatedAt: string;
};

export type Deal = {
  id: string;
  watchId: string;
  sourceName: string;
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string | null;
  tripMode: TripMode;
  adults: number;
  priceAmount: number;
  currency: string;
  bookingUrl: string | null;
  exact: boolean;
  airline: string | null;
  riskFlags: string[];
  summary: string | null;
  capturedAt: string;
  raw: unknown;
};

export type SourceAttemptStatus = "price_found" | "no_price" | "blocked" | "error" | "skipped";

export type SourceAttempt = {
  id: string;
  watchId: string;
  sourceName: string;
  status: SourceAttemptStatus;
  url: string | null;
  priceAmount: number | null;
  currency: string | null;
  message: string;
  capturedAt: string;
};

export type AppSettings = {
  pollMinutes: number;
};

export type AppData = {
  watches: Watch[];
  deals: Deal[];
  attempts: SourceAttempt[];
  settings: AppSettings;
};

export type SourceStatus = {
  name: string;
  enabled: boolean;
  configured: boolean;
  type: "demo" | "browser" | "api";
  policy: string[];
  reason: string;
};

export type SourceSearchResult =
  | {
      kind: "price";
      sourceName: string;
      priceAmount: number;
      currency: string;
      bookingUrl: string | null;
      exact: boolean;
      airline: string | null;
      riskFlags: string[];
      message: string;
      raw: unknown;
    }
  | {
      kind: "no_price" | "blocked" | "error" | "skipped";
      sourceName: string;
      url: string | null;
      message: string;
      raw?: unknown;
    };

export type SourceAdapter = {
  name: string;
  status(): SourceStatus;
  search(watch: Watch): Promise<SourceSearchResult>;
};

export type MonitorSummary = {
  startedAt: string;
  finishedAt: string;
  watchCount: number;
  sourceChecks: number;
  pricesFound: number;
  blocked: number;
  errors: number;
};
