import type { AppConfig } from "../config";
import type { SourceAdapter } from "../types";
import { AmadeusSource } from "./amadeusSource";
import { buildBrowserProbeSources } from "./browserProbeSource";
import { DemoSource } from "./demoSource";
import { SerpApiGoogleFlightsSource } from "./serpApiGoogleFlightsSource";

export function buildSources(config: AppConfig): SourceAdapter[] {
  const sources: SourceAdapter[] = [
    new AmadeusSource(config.sources.amadeus),
    new SerpApiGoogleFlightsSource(config.sources.serpApi),
    ...buildBrowserProbeSources(config.sources.browserProbesEnabled)
  ];

  if (config.sources.demoEnabled) {
    sources.unshift(new DemoSource());
  }

  return sources;
}
