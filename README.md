# Open Flight Tracker

Open Flight Tracker is a local-first flight price monitor. It stores watches on your machine, checks configured sources on a schedule, logs every source visit, and optionally uses a local Ollama model to summarize deals.

The LLM is not the price source. Prices come from source adapters: official APIs, optional public page probes, and demo fixtures.

## What It Does

- Create one-way or round-trip flight watches.
- Track source visits in a visible log.
- Capture prices from enabled sources.
- Summarize deals with a local Ollama model.
- Run fully local by default, with no committed secrets.

## What It Does Not Do

- It does not book tickets.
- It does not store payment details.
- It does not solve captchas.
- It does not bypass login, paywalls, bot protections, or private APIs.
- It does not guarantee fares are still available at checkout.

## Quick Start

```bash
git clone <your-fork-url>
cd open-flight-tracker
npm install
cp .env.example .env
npm run dev
```

Open:

```text
http://127.0.0.1:3777
```

Add a watch, then click `Run Check`.

## Optional Local LLM

Install Ollama from https://ollama.com and pull a model:

```bash
ollama pull llama3.1
```

Then set:

```bash
OLLAMA_ENABLED=true
OLLAMA_MODEL=llama3.1
```

If Ollama is unavailable, the tracker still works. Deal summaries will be blank.

## Source Modes

By default, the repo enables the demo source and disables browser probes.

```bash
ENABLE_DEMO_SOURCE=true
ENABLE_BROWSER_PROBES=false
```

To try public page probes:

```bash
ENABLE_BROWSER_PROBES=true
```

Public page probes are low-frequency, personal-use collectors. They log blocks and failures instead of trying to evade them.

## Official API Sources

Set your own credentials in `.env`. Never commit `.env`.

```bash
AMADEUS_CLIENT_ID=
AMADEUS_CLIENT_SECRET=
SERPAPI_KEY=
```

Amadeus is preferred for structured live shopping. SerpApi can provide Google Flights data through a third-party API.

## Scripts

```bash
npm run dev
npm run build
npm start
npm test
npm run lint:secrets
```

## Data Storage

Local data is stored in:

```text
.local-data/flight-tracker.json
```

This path is gitignored.

## Security

This repo intentionally includes:

- `.env.example` with blank credentials
- `.gitignore` for `.env`, `.env.local`, `.local-data`, `dist`, and logs
- `npm run lint:secrets` for basic secret-pattern checks

Before publishing, run:

```bash
npm run lint:secrets
git status --short
```

## Source Policy

See [docs/SOURCE_POLICY.md](docs/SOURCE_POLICY.md).

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
