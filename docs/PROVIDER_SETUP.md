# Provider Setup

## Amadeus

Create an app in the Amadeus developer portal and set:

```bash
AMADEUS_CLIENT_ID=
AMADEUS_CLIENT_SECRET=
AMADEUS_BASE_URL=https://test.api.amadeus.com
```

Use the test environment first. Production access and data behavior depend on your Amadeus account.

## SerpApi Google Flights

Create a SerpApi account and set:

```bash
SERPAPI_KEY=
SERPAPI_BASE_URL=https://serpapi.com/search.json
```

This is a third-party API. Check their pricing and usage rules before enabling frequent polling.

## Browser Probes

Enable with:

```bash
ENABLE_BROWSER_PROBES=true
```

Browser probes require Playwright. If browsers are missing:

```bash
npx playwright install chromium
```

Use conservative polling. Do not use this project to bypass source restrictions.
