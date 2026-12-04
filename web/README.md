# web — frontend SPA

React + Vite + TypeScript. Talks to the backend at `/api` (same-origin; nginx proxies
`/api/*` → the backend, and the Vite dev server proxies `/api` → `http://localhost:3000`).

## Commands

```sh
npm install
npm run dev       # dev server on :5173, proxies /api → localhost:3000
npm run build     # type-check (tsc --noEmit) + build to dist/
npm run preview   # preview the production build
```

## Structure

- `src/api.ts` — typed `fetch` wrapper (base `/api`, `credentials: 'include'`,
  `X-Requested-With` on non-GET, parses the `{error:{code,message}}` envelope).
- `src/auth.tsx` — session/auth context (restores session via `GET /auth/me`).
- `src/types.ts` — domain types mirroring `docs/PLANNING.md` §5.
- `src/pages/` — `LoginPage`, `AdminDashboard`, `TechDashboard`, `CustomerDashboard`,
  `JobDetailPage`.
- `src/components/` — `MessageThread`, `QuotePanel`, `InvoicePanel`, `LineItemsEditor`,
  `JobList`, `NewJobForm`, and shared `Loading`/`ErrorState`/`EmptyState`/`StatusBadge`.

## Conventions

- Routes use role enum values: `/admin`, `/technician`, `/customer` (+ `/…/jobs/:id`).
- Money: `unit_price` and `total_cents` from the API are **integer cents**. The UI edits
  dollars and converts at the boundary (see `LineItemsEditor` + `QuotePanel`/`InvoicePanel`).
- Message polling: `JobDetailPage` polls `GET /jobs/:id/messages` every 15s and clears the
  interval on unmount.
