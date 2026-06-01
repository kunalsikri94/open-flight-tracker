# Architecture

The tracker separates price collection from LLM reasoning.

```text
Browser UI
  |
Express API
  |
Monitor
  |-- Source adapters
  |     |-- Demo fixture
  |     |-- Public page probes
  |     |-- Amadeus API
  |     |-- SerpApi Google Flights API
  |
  |-- JSON datastore
  |
  |-- Ollama summarizer
```

## Key Boundaries

`SourceAdapter` returns price data or a clear non-price outcome:

- `price`
- `no_price`
- `blocked`
- `error`
- `skipped`

Every source call is logged as a `SourceAttempt`. This makes it clear which sites were visited and what happened.

## Why JSON Storage

The public repo uses JSON storage to avoid native database install failures. It is enough for a local personal tracker. A SQLite adapter can be added later behind the same store boundary.

## Why Ollama Is Optional

Ollama is useful for summaries and explanations, but it should not be trusted as a fare source. The monitor continues to run if the model is absent.
