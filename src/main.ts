import { loadConfig } from "./config";
import { Monitor } from "./monitor";
import { OllamaClient } from "./ollama";
import { createApp } from "./server";
import { buildSources } from "./sources";
import { JsonStore } from "./store";

const config = loadConfig();
const store = new JsonStore(config.dataDir);
const sources = buildSources(config);
const monitor = new Monitor(store, sources, new OllamaClient(config.ollama));
const app = createApp(config, store, monitor);

const server = app.listen(config.port, config.host, () => {
  console.log(`Open Flight Tracker running at http://${config.host}:${config.port}`);
});

let timer: NodeJS.Timeout | null = null;
async function scheduleNextRun() {
  const data = await store.read();
  const delayMs = data.settings.pollMinutes * 60_000;
  timer = setTimeout(async () => {
    try {
      await monitor.runOnce();
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
    } finally {
      void scheduleNextRun();
    }
  }, delayMs);
}

void scheduleNextRun();

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    if (timer) {
      clearTimeout(timer);
    }
    server.close(() => process.exit(0));
  });
}
