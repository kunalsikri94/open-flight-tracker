# Contributing

Contributions should preserve the source policy:

- no secrets in git
- no captcha or login bypass
- source attempts must be logged
- adapters must report blocked/error states honestly
- tests should cover parsing or normalization logic

Run before opening a pull request:

```bash
npm test
npm run build
npm run lint:secrets
```
