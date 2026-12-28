# Angel One Clone

A full-stack clone of the Angel One mobile trading app built for an M.Tech assignment.

| Folder | What it is | Stack |
|---|---|---|
| `mobile/` | Angel One mobile app clone (all app screens, 93 routes, 5 bottom tabs) | React Native 0.89, React 19, TypeScript, React Navigation v7 |
| `admin/` | Admin panel for users, instruments, orders, trades, holdings, statements, etc. | React + Vite, React Router, Recharts, Axios |
| `server/` | REST API + SQLite database + read-only Angel One SmartAPI proxy | Node.js, Express, better-sqlite3, JWT |

Detailed docs: [`LIVE_API.md`](LIVE_API.md) (Angel One live data setup) and
[`mobile/SCREEN_AUDIT.md`](mobile/SCREEN_AUDIT.md) (screen-by-screen audit).

---

## Features

- **Mobile app** - onboarding, login (client ID / PIN / OTP / biometrics), Home,
  Watchlist, Portfolio, Orders, Account, Stock Detail, Charts (7 chart types,
  9 indicators), Option Chain, Order Entry, Statement, Reports, calculators,
  mutual funds, IPO, bonds, US stocks and more.
- **Live market data (read-only)** - Angel One SmartAPI proxied through the server:
  live quotes, indices, candle history, index option chain + Greeks, scrip search.
  Screens silently fall back to static / simulated demo data when the server is
  offline or Angel One credentials are not configured.
- **Admin-controlled records** - placing / modifying / cancelling orders is **not**
  proxied to Angel One. Order flow stays local + server demo, and order history,
  trades, funds, holdings and statements are managed by the admin panel.
- **Admin panel** - dashboard, users, instruments, orders, trades, portfolio,
  funds/ledger, statements, KYC/account-opening requests, charges, settings.

---

## Getting started

### 1. Server (`http://localhost:4000`)

```bash
cd server
npm install
copy .env.example .env      # optional: add Angel One SmartAPI credentials
npm start                   # or: npm run dev
```

The SQLite database and seed data are created automatically on first run
(`server/data/` is git-ignored).

Angel One live-data credentials (optional, all blank = demo mode) go in
`server/.env`:

```env
ANGEL_API_KEY=...
ANGEL_CLIENT_CODE=...
ANGEL_PASSWORD=...          # Angel One MPIN / trading PIN
ANGEL_TOTP_SECRET=...       # Base32 TOTP secret from smartapi.angelone.in
```

See [`LIVE_API.md`](LIVE_API.md) for details and the read-only endpoint reference.

### 2. Admin panel (`http://localhost:5173`)

```bash
cd admin
npm install
npm run dev
```

The admin panel expects the API at `http://localhost:4000/api`; override it with
`VITE_API_URL` if needed.

### 3. Mobile app

```bash
cd mobile
npm install
npm start                   # Metro bundler
npm run android             # or: npm run ios
```

`mobile/src/api/config.ts` points Android emulators at `http://10.0.2.2:4000/api`
and iOS simulators at `http://localhost:4000/api`. For a physical device use
`adb reverse tcp:4000 tcp:4000` (USB) or your PC's LAN IP (Wi-Fi).

---

## Demo credentials

Seeded by `server/seed.js` (development / demo only):

| Role | Login | Password | Client ID |
|---|---|---|---|
| Admin | `admin@angelone.demo` | `admin123` | `A000001` |
| User | `rahul@demo.com` | `user123` | `R123456` |

---

## Project structure

```
angelone/
+-- mobile/                 React Native app
|   +-- App.tsx             NavigationContainer + 93 routes + MarketDataProvider
|   +-- src/
|       +-- api/            API base URL + read-only live market client
|       +-- components/     Shared UI (Common.tsx, etc.)
|       +-- constants/      Theme colors + static fallback data
|       +-- screens/        Every app screen
|       +-- store/          MarketDataContext (live quote polling + cache)
|       +-- theme/          Global styles
+-- admin/                  React + Vite admin panel
+-- server/
    +-- index.js            Express API + /api/market/live/* endpoints
    +-- angelOne.js         Read-only Angel One SmartAPI client (TOTP login, quotes, candles, option chain, search)
    +-- db.js / seed.js     SQLite schema + seed data
    +-- data/               Runtime DB + cached scrip master (git-ignored)
```

## Scope notes

- Angel One integration is **display-only market data**. No Angel One order,
  trade-book, holdings, position, RMS, funds or statement APIs are used anywhere.
- Order history, trades, funds and statements shown in the app come from the
  server database and are controlled by the admin panel.
