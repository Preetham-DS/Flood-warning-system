# Karnataka Flood Watch

A flood-safety and community-response application focused on Karnataka. The repository has one application at its root: a TanStack Start frontend and a Python FastAPI backend.

The product brief is in [docs/project-brief.md](docs/project-brief.md). Developer setup and route guidance are in [backend/README.md](backend/README.md) and [docs/routing-conventions.md](docs/routing-conventions.md).

**Data and model status:** The Predictions page shows a seven-day GloFAS river-discharge outlook for a representative point in the selected district. It labels flow Normal, Medium, or High by comparing each forecast with historical flow for the same model grid cell and calendar month. These are relative river-flow categories, not a probability of flooding, district-wide inundation prediction, or official warning. The nearby model grid cell may not represent the district's river. The backend also exposes CWC station forecasts where available; The Alerts page shows a separate experimental river-flow advisory alongside official NDMA SACHET alerts. Users can opt in to email updates after verifying their account email; email delivery requires SMTP configuration and a running worker. Flow emails are experimental updates, not operational flood warnings. SMS and push notifications are not implemented. Environmental rainfall readings are provider estimates for representative points, not district-wide station observations.

Community reports are stored in the local SQLite database, visible in the public Community feed, and require a signed-in account to submit. They remain unverified and are not sent to emergency responders; authors can withdraw their own reports from the feed. Users should not include personal or sensitive information.

## Development

### Frontend

Requirements: Node.js and npm.

```sh
npm ci
npm run dev
```

### Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Build the app with Vite. |
| `npm run build:dev` | Build with Vite in development mode. |
| `npm run preview` | Preview the Vite production build locally. |
| `npm run lint` | Run ESLint. |
| `npm run typecheck` | Run the TypeScript compiler without emitting files. |
| `npm run format` | Format the repository with Prettier. This writes files. |

The project delays installing newly published npm packages for one day. The safeguard requires npm 11.10.0 or newer.

### Backend

See [backend setup and run instructions](backend/README.md). It covers authentication, environmental readings, rainfall history, the Open-Meteo GloFAS forecast, synthetic predictions, the historical high-flow replay, and the experimental severity endpoints. The replay is a separate retrospective proxy experiment; the severity endpoint is separate from the user-facing Predictions page.

### Runtime and deployment

The frontend uses TanStack Start, React, Tailwind CSS, and Nitro with a Cloudflare module build preset. The repository does not identify a confirmed deployment environment or live deployment; the deployment target is unknown.
## Official CWC district forecast coverage

The GET /flood-forecast/cwc/{district_id} endpoint reads the Central Water Commission Advisory Flood Forecast portal's published station table and returns only forecast stations whose reported state/district match the selected Karnataka district (with explicit source-name aliases). It carries CWC's own seven-day station forecast values and condition labels, plus the station's published warning, danger, and highest-flood levels. It does not convert those values into app-created Low/Medium/High classes. Districts without a matching station return coverage: not_covered; this is not a low-risk result. The source table is cached in memory for three minutes and is not copied into the repository.

Station forecasts are not district-wide guarantees. Source timestamps are preserved as published; observations older than one day are marked stale in the response. Follow the CWC portal and NDMA SACHET for official public warnings. See the CWC Advisory Flood Forecast (https://aff.india-water.gov.in/) and the CWC appraisal report (https://cwc.gov.in/sites/default/files/appraisal-report-2024-publicationcompressed.pdf) for the forecasting context.

### Official alerts

The Alerts page reads flood-related public headlines from NDMA SACHET through `GET /alerts/official` and links back to each official CAP record. The app relays those published alerts; it does not create or distribute warnings. The backend checks current CAP validity and matches its headline/area text to the selected district; some alerts may still be missed when they use only geographic codes or another language. A missing match is not an all-clear. Continue to check [NDMA SACHET](https://sachet.ndma.gov.in/) and local authorities.
