import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const files = execFileSync("git", ["ls-files"], { encoding: "utf8" })
  .split("\n")
  .filter(Boolean)
  .filter((file) => !file.startsWith("node_modules/") && !file.startsWith("dist/"));

const patterns = [
  /sk_live_[A-Za-z0-9]+/,
  /xox[baprs]-[A-Za-z0-9-]+/,
  /AIza[0-9A-Za-z_-]{35}/
];

const envSecretPattern = /^\s*(?:AMADEUS_CLIENT_SECRET|SERPAPI_KEY|OPENAI_API_KEY)\s*=\s*(.+?)\s*$/;

let failed = false;
for (const file of files) {
  const text = await readFile(file, "utf8").catch(() => "");
  for (const pattern of patterns) {
    if (pattern.test(text) && !file.endsWith(".env.example")) {
      console.error(`Potential secret in ${file}: ${pattern}`);
      failed = true;
    }
  }
  if (!file.endsWith(".env.example")) {
    for (const line of text.split("\n")) {
      const match = line.match(envSecretPattern);
      const value = match?.[1]?.trim();
      if (value && !/^your_|^REDACTED$|^<.+>$/.test(value)) {
        console.error(`Potential secret assignment in ${file}: ${line.trim()}`);
        failed = true;
      }
    }
  }
}

if (failed) {
  process.exit(1);
}

console.log("No obvious secrets found in tracked files.");
