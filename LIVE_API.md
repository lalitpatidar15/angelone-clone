# Angel One Live Market Data (Read-Only) - Setup & Reference

This project's mobile app can display **live market data from Angel One SmartAPI**.
The integration is deliberately **read-only market data for display**:

| Area | Source |
|---|---|
| Live quotes (LTP, OHLC, change %, volume), indices, candles/charts, index option chain, scrip search | Angel One SmartAPI via `server/angelOne.js` (read-only) |
| Place / modify / cancel orders, positions, order history, trade book, holdings, funds, statements | **NOT** Angel One - stays local in the mobile app + `server` SQLite demo, with order history / statements / trades controlled by the **admin panel** |

No Angel One order, trade-book, holdings, position, RMS, funds or statement
API exists anywhere in this codebase.

---

## 1. Where to put your Angel One credentials

Edit `server/.env`:

```env
ANGEL_API_KEY=your_smartapi_key
ANGEL_CLIENT_CODE=your_client_code        # e.g. A123456
ANGEL_PASSWORD=your_4_digit_mpin          # Angel One trading PIN used for SmartAPI login
ANGEL_TOTP_SECRET=your_base32_totp_secret # from the SmartAPI TOTP page (not the 6-digit code)
```

Leave all four blank to keep the app in demo mode (current state).

How to obtain them:
1. Create / open a SmartAPI app at <https://smartapi.angelone.in> -> copy the **API key**.
2. On the SmartAPI page, enable **TOTP** and copy the **Base32 secret** shown (the
   server generates the 6-digit code every 30 s with Node `crypto` - no app needed).
3. `ANGEL_PASSWORD` is your Angel One MPIN / trading PIN (the same one used in the Angel One app).

Optional alternative (skip auto-login with a token you generated elsewhere):

```env
ANGEL_JWT_TOKEN=
ANGEL_REFRESH_TOKEN=
```

The server logs in once on start-up (`warmAngel()`), caches the JWT for 6 hours,
refreshes it on expiry / 401 and rate-limits failed logins (60 s back-off) to
avoid SmartAPI login lockouts.

> Never put these values in the mobile app. The phone only talks to your server.

---

## 2. Run the server

```powershell
cd D:\angelone\server
npm install          # already installed
node index.js        # http://localhost:4000
```

Check the connection:

```powershell
curl http://localhost:4000/api/market/live/status
```

- Not configured: `{"configured":false,"connected":false,"message":"Angel One SmartAPI is not configured ..."}`
- Configured + logged in: `{"configured":true,"connected":true,"readOnly":true,...}`

The first live quote request downloads Angel One's scrip master (~40 MB) once
and caches it in `server/data/scrip-master.json` for 24 hours.

---

## 3. Read-only endpoints (public GET, used by the mobile app)

| Endpoint | Returns |
|---|---|
| `GET /api/market/live/status` | `{configured, connected, readOnly, message, scripMasterLoaded, sessionAt}` (no secrets) |
| `GET /api/market/live/quotes?symbols=RELIANCE,TCS,NIFTY` | `{quotes: {SYMBOL: {ltp, open, high, low, close, change, change_pct, volume, exchange, ts, source}}, unfetched, ts}` (max 150 symbols) |
| `GET /api/market/live/quote?symbol=RELIANCE` | `{quote}` |
| `GET /api/market/live/indices` | NIFTY 50, SENSEX, BANK NIFTY, FINNIFTY (`value`, `change`, `change_pct`) |
| `GET /api/market/live/candles?symbol=RELIANCE&range=1D` | `{symbol, exchange, range, interval, candles:[{t,o,h,l,c,v}]}` - ranges `1D,1W,1M,3M,1Y,ALL` |
| `GET /api/market/live/option-chain?symbol=NIFTY&expiry=29DEC2026` | `{expiry, expiries, lot, atmStrike, spot, spotChangePct, rows:[{strike, ce, pe}], greeksAvailable}` (expiry optional -> nearest) |
| `GET /api/market/live/search?q=REL` | `{results:[{symbol, tradingSymbol, token, exchange, name, instrumentType, lotSize}]}` |

Supported option-chain underlyings: `NIFTY`, `BANKNIFTY`, `FINNIFTY`, `MIDCPNIFTY`
(NFO) and `SENSEX`, `BANKEX` (BFO).

Existing admin endpoint `GET /api/market/quote` (JWT required) now tries Angel
One first and falls back to Yahoo Finance; `GET /api/market/indices` tries live
Angel One indices first and falls back to the demo values. All other endpoints
(auth, instruments, watchlist, funds, portfolio, orders, trades, ledger, admin)
are unchanged and never call Angel One.

---

## 4. Mobile app configuration

`mobile/src/api/config.ts`:

```ts
export const API_BASE_URL =
  Platform.select({
    android: 'http://10.0.2.2:4000/api',   // Android emulator -> PC localhost
    ios: 'http://localhost:4000/api',       // iOS simulator
    default: 'http://localhost:4000/api',
  });
```

- **Android emulator:** no change needed, just run the server on port 4000.
- **Physical phone (USB):** `adb reverse tcp:4000 tcp:4000`, then set the
  constant to `http://localhost:4000/api`.
- **Physical phone (Wi-Fi):** set the constant to `http://<your-PC-LAN-IP>:4000/api`
  and allow Node through Windows Firewall.
- **Release APK:** React Native blocks cleartext HTTP in release builds. For a
  release demo either serve the API over HTTPS, or set
  `manifestPlaceholders["usesCleartextTraffic"] = "true"` for the release build
  type in `mobile/android/app/build.gradle`. Debug builds already allow HTTP.

The app never throws network errors into the UI. When the server is offline or
Angel One is not configured, every screen silently falls back to the existing
static / simulated demo data and keeps retrying (15 s while live, 30 s while
offline, plus an immediate retry when the app returns to the foreground).

---

## 5. What updates with live data

- **Home:** NIFTY / SENSEX strip, every stock card section, Stocks in the News,
  Trading Signals, and prices passed to Stock Detail.
- **Watchlist:** index strip and all watchlist rows (mywatchlist, buzzingstocks, ANKIT).
- **Stock Detail:** live LTP / change, Open / High / Low / Prev. Close, `LIVE`
  badge, live price passed to Chart and Order Entry.
- **Chart:** live / historical candles per range and symbol, live LTP and day
  OHLC, with all 7 chart types and 9 indicators computed on the live series.
- **Option Chain:** live index chain for the nearest expiry, live expiry chips,
  spot, lot, ATM, option LTP / change / OI / volume and Greeks (when Angel One
  returns option Greeks).

Order placement from these screens still goes through the local demo
`OrderEntry` -> Order Confirmed flow; order history, trades, funds and
statements are unchanged (admin-controlled).
