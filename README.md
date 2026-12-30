# GridPulse

A dashboard for exploring renewable forecasting, feeder health, grid alerts and neighbourhood flexibility programmes across Indian regions.

> **Demo data:** all readings and forecasts are synthetic. Do not use them for real grid operations.

## Features

- Overview, forecasts, feeders, alerts and programmes views
- Feeder search and CSV export
- Neighbourhood battery and demand-response planner
- Shareable region links (`?region=Karnataka`)
- Alert acknowledgements saved in your browser
- Shortcuts: `1`–`5` switch views, `R` refreshes, `L` pauses or resumes live updates

## Tech stack

React, TypeScript, Vite, Recharts and Express.

## Getting started

```bash
pnpm install
pnpm dev      # development server
pnpm check    # type check
pnpm build    # production build
pnpm start    # serve the build
```

## Deployment

```bash
docker build -t gridpulse .
docker run -p 3000:3000 gridpulse
```

Health check: `GET /api/health`

## Testing

```bash
pnpm test
pnpm check
```

## Project structure

- `client/` React app
- `server/` Express server
- `shared/` shared constants

## License

Copyright (c) 2026 DEBABRATA. All rights reserved.

## Analytics tools

Standalone tools for synthetic data, separate from the web app.

- C++ engine: see `engine/README.md`
- Python backtests: `python -m analytics` (tests: `python -m unittest discover tests`)
