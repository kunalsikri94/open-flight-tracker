# Source Policy

This project is designed for compliant, transparent collection.

## Allowed

- Official APIs using your own credentials.
- Public pages at low frequency where access is not blocked.
- Logging source blocks and backing off.
- Local-only storage and personal-use monitoring.

## Not Allowed

- Captcha solving or bypass.
- Login-wall bypass.
- Paywall bypass.
- Private API reverse engineering.
- Aggressive polling.
- Misrepresenting source status.

## Public Page Probes

Public page probes are intentionally simple:

- open a public URL
- read visible page text
- extract displayed prices
- log the exact URL and outcome

If a site returns a bot/challenge page, the result is recorded as `blocked`.

## Recommended Production Path

For a serious public deployment, prefer:

- Amadeus or another official travel API for live shopping
- direct airline APIs where available
- affiliate or partner APIs for metasearch
- public page probes only as optional personal-use helpers
