# FinTrack — Transaction Operations

FinTrack is a React, TypeScript, and Vite client for uploading bank and
internal-ledger CSVs, running reconciliations, and reviewing discrepancies,
reports, jobs, and settings. Account and workspace data are served by the
Quarkus backend.

## Getting started

1. Start PostgreSQL and the backend using the setup steps in
   [backend API documentation](../backend/docs/BACKEND_API_DOCUMENTATION.md).
2. Copy `.env.example` to `.env` if the backend is not at
   `http://localhost:8080`.
3. Install dependencies and start Vite:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173` and create a test or user account. There is no
pre-seeded demo account.

## Scripts

- `npm run dev` — start the Vite development server
- `npm run build` — type-check and build for production (`dist/`)
- `npm run preview` — preview the production build
