# Karnataka Flood Watch

A flood-safety and community-response application focused on Karnataka. The repository has one application at its root: a TanStack Start frontend and a Python FastAPI backend.

The product brief is in [docs/project-brief.md](docs/project-brief.md). Developer setup and route guidance are in [backend/README.md](backend/README.md) and [docs/routing-conventions.md](docs/routing-conventions.md).

**Data and model status:** Environmental readings are provider estimates for representative points, not district-wide station observations. `POST /predictions` uses synthetic fixtures and arbitrary demo rules. The experimental severity classifier concerns severity among recorded flood events; it does not predict whether flooding will occur and is not an operational warning. Its current local inference is failing because the checked-in artifact and installed scikit-learn versions are incompatible. Do not rely on or present model output as real flood-risk guidance.

Community reports are stored in the local SQLite database, visible in the public Community feed, and require a signed-in account to submit. They remain unverified and are not sent to emergency responders; authors can withdraw their own reports from the feed. Users should not include personal or sensitive information.

## Recent update

The authentication and branding update in [PR #8](https://github.com/Preetham-DS/Flood-warning-system/pull/8) includes:

- Login and registration accept passwords with a minimum of 6 characters.
- Password fields have a press-and-hold eye control to reveal the password while held.
- The sidebar brand uses a wave icon, and the browser tab uses a matching favicon.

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

See [backend setup and run instructions](backend/README.md). It covers authentication, environmental readings, rainfall history, synthetic predictions, and the experimental severity endpoints. The model artifact compatibility and provenance issues must be resolved before attempting severity inference.

### Runtime and deployment

The frontend uses TanStack Start, React, Tailwind CSS, and Nitro with a Cloudflare module build preset. The repository does not identify a confirmed deployment environment or live deployment; the deployment target is unknown.
