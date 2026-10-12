# Karnataka Flood Watch

A frontend prototype for flood-risk communication and community response focused on Karnataka.

The full project and product brief—including its requirements, design direction, and prototype scope—is in [docs/project-brief.md](docs/project-brief.md).

**Demonstration data:** Prediction probabilities, risk levels, rainfall, water levels, and other environmental readings currently shown in the app are fictional demonstration values, not live measurements or operational flood warnings.
## Development

### Quickstart

Requirements: Node.js and npm.

```sh
git clone https://github.com/Preetham-DS/Flood-warning-system.git
cd Flood-warning-system
npm install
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

### npm release-age safeguard

The project delays installing newly published package versions for one day. This safeguard requires npm 11.10.0 or newer; do not rely on earlier npm versions to enforce it.

### Runtime and deployment

The app uses TanStack Start with a project-owned Vite configuration. It enables React, Tailwind CSS, TypeScript path aliases, and Nitro for builds, using the Cloudflare module preset as the current default. `src/server.ts` wraps the TanStack Start server entry. The repository does not identify a confirmed deployment environment or live deployment, so the actual deployment target is unknown.

### Backend scaffold

The separate Python backend currently provides `GET /health` and `POST /predictions`. Prediction results use server-owned synthetic/demo fixture data and experimental demo rules; they are not real-world flood predictions or operational warnings. See [backend setup and run instructions](backend/README.md).
