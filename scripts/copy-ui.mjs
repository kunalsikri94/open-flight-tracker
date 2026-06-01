import { cp, mkdir } from "node:fs/promises";

await mkdir("dist/src/ui", { recursive: true });
await cp("src/ui", "dist/src/ui", { recursive: true });
