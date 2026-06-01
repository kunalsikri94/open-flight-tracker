import path from "node:path";

import { z } from "zod";

const booleanFromEnv = z
  .string()
  .optional()
  .transform((value) => value === "true" || value === "1");

const numberFromEnv = z
  .string()
  .optional()
  .transform((value) => (value ? Number(value) : undefined));

const envSchema = z.object({
  PORT: numberFromEnv.default("3777" as never),
  HOST: z.string().optional().default("127.0.0.1"),
  DATA_DIR: z.string().optional().default(".local-data"),
  OLLAMA_BASE_URL: z.string().optional().default("http://127.0.0.1:11434"),
  OLLAMA_MODEL: z.string().optional().default("llama3.1"),
  OLLAMA_ENABLED: booleanFromEnv.default("true" as never),
  ENABLE_DEMO_SOURCE: booleanFromEnv.default("true" as never),
  ENABLE_BROWSER_PROBES: booleanFromEnv.default("false" as never),
  AMADEUS_CLIENT_ID: z.string().optional().default(""),
  AMADEUS_CLIENT_SECRET: z.string().optional().default(""),
  AMADEUS_BASE_URL: z.string().optional().default("https://test.api.amadeus.com"),
  SERPAPI_KEY: z.string().optional().default(""),
  SERPAPI_BASE_URL: z.string().optional().default("https://serpapi.com/search.json")
});

export type AppConfig = ReturnType<typeof loadConfig>;

export function loadConfig(env = process.env, cwd = process.cwd()) {
  const parsed = envSchema.parse(env);
  return {
    host: parsed.HOST,
    port: parsed.PORT ?? 3777,
    dataDir: path.resolve(cwd, parsed.DATA_DIR),
    ollama: {
      enabled: parsed.OLLAMA_ENABLED,
      baseUrl: parsed.OLLAMA_BASE_URL,
      model: parsed.OLLAMA_MODEL
    },
    sources: {
      demoEnabled: parsed.ENABLE_DEMO_SOURCE,
      browserProbesEnabled: parsed.ENABLE_BROWSER_PROBES,
      amadeus: {
        clientId: parsed.AMADEUS_CLIENT_ID,
        clientSecret: parsed.AMADEUS_CLIENT_SECRET,
        baseUrl: parsed.AMADEUS_BASE_URL
      },
      serpApi: {
        apiKey: parsed.SERPAPI_KEY,
        baseUrl: parsed.SERPAPI_BASE_URL
      }
    }
  };
}
