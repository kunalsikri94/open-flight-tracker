import path from "node:path";

import express from "express";
import { z } from "zod";

import type { AppConfig } from "./config";
import type { Monitor } from "./monitor";
import type { JsonStore } from "./store";

const watchSchema = z.object({
  name: z.string().trim().min(2),
  enabled: z.boolean().default(true),
  origin: z.string().trim().toUpperCase().length(3),
  destination: z.string().trim().toUpperCase().length(3),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  tripMode: z.enum(["round_trip", "one_way"]).default("round_trip"),
  adults: z.number().int().min(1).max(9),
  currency: z.string().trim().toUpperCase().length(3).default("CAD"),
  maxPrice: z.number().positive().nullable().optional()
});

export function createApp(config: AppConfig, store: JsonStore, monitor: Monitor) {
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, "ui")));

  app.get("/api/health", async (_request, response) => {
    const data = await store.read();
    response.json({
      ok: true,
      app: "open-flight-tracker",
      dataDir: config.dataDir,
      settings: data.settings,
      ollama: {
        enabled: config.ollama.enabled,
        baseUrl: config.ollama.baseUrl,
        model: config.ollama.model
      },
      monitor: monitor.status()
    });
  });

  app.get("/api/watches", async (_request, response) => {
    response.json((await store.read()).watches);
  });

  app.post("/api/watches", async (request, response, next) => {
    try {
      const payload = watchSchema.parse(request.body);
      const watch = await store.upsertWatch({
        ...payload,
        returnDate: payload.tripMode === "one_way" ? null : payload.returnDate ?? null,
        maxPrice: payload.maxPrice ?? null
      });
      response.status(201).json(watch);
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/deals", async (_request, response) => {
    response.json((await store.read()).deals);
  });

  app.get("/api/attempts", async (_request, response) => {
    response.json((await store.read()).attempts);
  });

  app.get("/api/sources", (_request, response) => {
    response.json(monitor.status().sources);
  });

  app.post("/api/monitor/run", async (_request, response, next) => {
    try {
      response.json(await monitor.runOnce());
    } catch (error) {
      next(error);
    }
  });

  app.patch("/api/settings", async (request, response, next) => {
    try {
      const payload = z.object({ pollMinutes: z.number().int().min(5).max(1440) }).parse(request.body);
      response.json(await store.updateSettings(payload));
    } catch (error) {
      next(error);
    }
  });

  app.get("*", (_request, response) => {
    response.sendFile(path.join(__dirname, "ui", "index.html"));
  });

  app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    response.status(400).json({
      error: error instanceof Error ? error.message : "Unknown error"
    });
  });

  return app;
}
