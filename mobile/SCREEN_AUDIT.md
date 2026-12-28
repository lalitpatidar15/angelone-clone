# Angel One Clone — Screenshot-to-Screen Audit

This file maps every provided screenshot of the original Angel One app (47 images in
`C:\Users\Dell\Pictures\Saved Pictures\angel\`) to the screen and route that implements it.

| Screenshot(s) | Original screen | Implementation | Route |
|---|---|---|---|
| `...038931` | Login (mobile number, carousel, T&C, Login Via Client ID) | `src/screens/LoginScreen.tsx` | `Login` |
| `...038930` | Enter your Client Id | `src/screens/ClientIdScreen.tsx` | `ClientId` |
| `...038929` | Verify Mobile Number with OTP | `src/screens/OtpScreen.tsx` | `Otp` |
| `...038928` | Unlock using PIN (keypad, Switch Account) | `src/screens/PinScreen.tsx` | `Pin` |
| `...038927` | Enable Biometrics & Phone Lock | `src/screens/BiometricsScreen.tsx` | `Biometrics` |
| `...038925` | Permissions bottom sheet (SMS, Location) | `src/screens/UtilityScreens.tsx` → `PermissionScreen` | `Permission` |
| `...038926` | Important Risk Disclosures from SEBI | `src/screens/UtilityScreens.tsx` → `RiskDisclosureScreen` | `RiskDisclosure` |
| `...038885`–`...038897`, `...038899`, `...038924` | Home — Stocks tab (full scroll feed: indices, SIP banner, Stocks You're Interested In, Top Movers, Most Bought, Similar to POLYCAB, Products, Pro Insight, Top Intraday, Pro Plus, Research Recommendations, Trending ETFs, Open IPOs, RSI Oversold/Overbought, Most Active by Volume/Value, Ask Angel, Large Cap Leaders, Affordable Stocks, Top Performers, Stocks in the News, Top Commodities, Popular Companies, Pay Later MTF, Find the Best ETF, Trading Signals, Rewards & Refer, ETFs By Angel One, Pre-Market Insights, FII/DII · Indices · smallcase · GTT · Sensibull tools, Market Learning Sessions, "Angel One for savings" footer) | `src/screens/HomeScreen.tsx` | `Main` → `Home` tab (tabs: Stocks / F&O / Mutual Funds / Commodity) |
| `...038903` | Product Drawer (Stocks & Mutual Funds, More Products) | `src/screens/ProductDrawerScreen.tsx` | `ProductDrawer` (transparent modal) |
| `...038906` | Stock / Option detail sheet (OHLC, market depth, Option Chain, Charts, BUY/SELL) | `src/screens/StockDetailScreen.tsx` | `StockDetail` |
| `...038910` | Orders → Positions tab (No open positions, Pro Insight promo, Total bar) | `src/components/Common.tsx` → `OrdersScreen` | `Orders` tab → Positions |
| `...038912` | Orders tab (No Pending Orders, View Order History, View Trading Ideas) | `src/components/Common.tsx` → `OrdersScreen` | `Orders` tab |
| `...038911` | Today's Order History (empty state) | `src/components/Common.tsx` → `OrderHistoryScreen` | `OrderHistory` |
| `...038917` | Holdings → Overview (Equity, Mutual Funds, MTF Borrowing, Start SIP, AngelOne Tools) | `src/components/Common.tsx` → `PortfolioScreen` | `Portfolio` tab → Overview |
| `...038916` | Holdings → Equity (promo note + empty state) | `src/components/Common.tsx` → `PortfolioScreen` | `Portfolio` tab → Equity |
| `...038914`, `...038915` | Holdings → Mutual Funds (balance card, Explore Mutual Funds, filters, fund list; `038915` is its loading skeleton) | `src/components/Common.tsx` → `PortfolioScreen` | `Portfolio` tab → Mutual Funds |
| `...038913` | Holdings → Investment Picks (empty state) | `src/components/Common.tsx` → `PortfolioScreen` | `Portfolio` tab → Investment Picks |
| `...038920` | Watchlist → ANKIT tab | `src/components/Common.tsx` → `WatchlistScreen` | `Watchlist` tab |
| `...038921` | Watchlist → buzzingstocks tab | `src/components/Common.tsx` → `WatchlistScreen` | `Watchlist` tab |
| `...038923` | Watchlist → mywatchlist (ELSS/SIP banner + stocks) | `src/components/Common.tsx` → `WatchlistScreen` | `Watchlist` tab |
| `...038918`, `...038919` | Watchlist → mywatchlist (single option row variant, loading) | `src/components/Common.tsx` → `WatchlistScreen` / `StockDetailScreen` | `Watchlist` tab |
| `...038922` | Watchlist → Options (CALL/PUT toggle, NIFTY expiry pills, ITM/ATM/OTM option rows, Charts & Option Chain buttons) | `src/components/Common.tsx` → `WatchlistOptionsView` | `Watchlist` tab → Options |
| `...038909` | Account tab top (Your Account: Trading Balance, Withdraw/Add Funds, Pledge Holdings, Pay Later MTF, profile, Refer & Earn) | `src/screens/FundScreens.tsx` → `YourAccountSummary` | `Account` tab |
| `...038908` | Account tab scrolled (Reports and Statement, Feedback banner) | `src/screens/FundScreens.tsx` → `YourAccountSummary` | `Account` tab |
| `...038902` | Profile top (ANKIT PATIDAR, Client ID, quick actions, Know Your Authorised Person, Manage Account) | `src/screens/AccountScreen.tsx` | `Profile` |
| `...038901` | Profile → Manage Account (Bank Accounts, DDPI, Segments, MTF, Transfer Holdings, Freeze Account, Close Account, Enable ASBA, Track Requests) | `src/screens/AccountScreen.tsx` | `Profile` |
| `...038900` | Profile → Track Requests, Account Opening Form, Brokerage Charges, Help and Support | `src/screens/AccountScreen.tsx` | `Profile` |
| `...038898` | Profile → Help and Support, Settings, About Us, Community, Follow Us, Rate Us, Log Out, App Version, GET HELP | `src/screens/AccountScreen.tsx` | `Profile` |
| `...038905` | Trades and Charges → Trade tab | `src/screens/AccountSubScreens.tsx` → `TradesAndChargesScreen` | `TradesAndCharges` |
| `...038904` | Trades and Charges → Other Charges tab | `src/screens/AccountSubScreens.tsx` → `TradesAndChargesScreen` | `TradesAndCharges` |
| `...038907` | Statement (Broking / MTF Borrowing, date range, Cash Balance, empty state) | `src/screens/AccountSubScreens.tsx` → `StatementScreen` | `Statement` |

## Additional screens created for Profile / Account rows

These are reachable from the Profile and Account tabs (some are not separate screenshots but every
row now navigates somewhere):

| Screen | File | Route |
|---|---|---|
| Track Requests | `src/screens/AccountDetailScreens.tsx` | `TrackRequests` |
| Account Opening Form | `src/screens/AccountDetailScreens.tsx` | `AccountOpeningForm` |
| Brokerage Charges | `src/screens/AccountDetailScreens.tsx` | `BrokerageCharges` |
| Settings | `src/screens/AccountDetailScreens.tsx` | `Settings` |
| About Us | `src/screens/AccountDetailScreens.tsx` | `AboutUs` |
| Fund Transactions | `src/screens/AccountDetailScreens.tsx` | `FundTransactions` |
| Download Reports | `src/screens/AccountDetailScreens.tsx` | `DownloadReports` |
| Profit and Loss | `src/screens/AccountDetailScreens.tsx` | `ProfitLoss` |
| Add Funds | `src/screens/FundScreens.tsx` | `AddFunds` |
| Withdraw | `src/screens/FundScreens.tsx` | `Withdraw` |
| Chart | `src/screens/TradingScreens.tsx` | `Chart` |
| Option Chain | `src/screens/TradingScreens.tsx` | `OptionChain` |
| Order Entry (Buy/Sell) | `src/screens/TradingScreens.tsx` | `OrderEntry` |

## Gap screens added beyond the 47 screenshots (Group 1)

| Area | Screen(s) | File | Route(s) |
|---|---|---|---|
| Search / Watchlist | Search (stocks, ETFs, mutual funds, indices, trending searches) · Create Watchlist | `src/screens/SearchScreens.tsx` | `Search`, `AddWatchlist` |
| Profile – Manage Account | Personal Details, Demat Details, Bank Accounts, Manage Segments, Quick Sell (DDPI), MTF, Transfer Holdings, Freeze Account, Close Demat & Trading Account, Enable ASBA, Authorised Person, Pledge Holdings, Pay Later (MTF) | `src/screens/ProfileDetailScreens.tsx` | `PersonalDetails`, `DematDetails`, `BankAccounts`, `ManageSegments`, `QuickSellDDPI`, `MTFDetails`, `TransferHoldings`, `FreezeAccount`, `CloseAccount`, `EnableASBA`, `AuthorisedPerson`, `PledgeHoldings`, `PayLaterMTF` |
| Help / Support / Auth | Ask Angel (working AI chat with suggestions), Call Us, Community, Notifications (filters, mark read), Refer & Earn, Rewards and Offers, Feedback, Rate Us, Forgot PIN, Change Mobile Number, Switch Account | `src/screens/SupportScreens.tsx` | `AskAngel`, `CallUs`, `Community`, `Notifications`, `ReferAndEarn`, `RewardsOffers`, `Feedback`, `RateUs`, `ForgotPin`, `ChangeMobile`, `SwitchAccount` |
| Products | IPO list (Open / Upcoming / Closed / Allotted), IPO detail, IPO apply (lots, cut-off, UPI mandate, success), Mutual Fund detail (returns, riskometer, holdings), SIP / Lumpsum setup (projected value, success), ETF detail, FD booking, OFS, Stock SIP, Pro Insight calls, Research call detail, Stock Collections | `src/screens/ProductScreens.tsx` | `IpoList`, `IpoDetail`, `IpoApply`, `MutualFundDetail`, `SipSetup`, `EtfDetail`, `FdBooking`, `Ofs`, `StockSip`, `ProInsight`, `ResearchDetail`, `StockCollections` |
| Market tools | GTT (list + create), FII/DII (Cash / F&O), Indices Insight (breadth, sectors, contributors), Trending News, Pre-Market Insights (GIFT NIFTY, global markets, movers), Market Learning Sessions, smallcase, Sensibull (strategies + PCR / Max Pain / VIX) | `src/screens/MarketToolsScreens.tsx` | `Gtt`, `FiiDii`, `IndicesInsight`, `TrendingNews`, `PreMarketDetail`, `MarketLearning`, `Smallcase`, `Sensibull` |
| Trading extras | Order confirmation (Executed / Pending), Modify / Cancel order, Basket orders, Price Alerts (create / delete) | `src/screens/TradingExtraScreens.tsx` | `OrderConfirmed`, `ModifyOrder`, `BasketOrders`, `PriceAlert` |

Shared UI primitives for these screens live in `src/components/DetailUI.tsx`
(`DetailHeader`, `DetailCard`, `DetailRow`, `PrimaryButton`, `OutlineButton`, `EmptyState`, `Chip`, `Pill`).

Every entry point is wired: Home (search bar, product icons, SIP banner, Open IPOs, Research
Recommendations, Pro Insight / Pro Plus banners, Ask Angel, news, ETF, Pre-Market cards, Learning
card, tools row, rewards & refer, mutual fund rows), Watchlist (search, `+` create watchlist, ELSS
banner, sort), Portfolio (search, report download, tools grid, MF rows, collections), Orders
(search, history icon, Pro Insight promo), Product Drawer (all tiles), Profile (every quick action
and menu row), Account tab (Pledge / MTF cards, Refer & Earn, feedback), Trading (order submit →
confirmation, option chain rows → stock detail, price alert), PIN / OTP (`Switch Account`,
`Forgot PIN`, edit mobile).

## Navigation flow

`Login → Otp / ClientId → Pin → Biometrics → Permission → RiskDisclosure → Main`

`Main` is a bottom-tab navigator: **Home · Watchlist · Portfolio · Orders · Account**.

Stack screens available from any tab: `ProductDrawer`, `StockDetail`, `Chart`, `OptionChain`,
`OrderEntry`, `OrderHistory`, `Profile`, `TradesAndCharges`, `Statement`, `TrackRequests`,
`AccountOpeningForm`, `BrokerageCharges`, `Settings`, `AboutUs`, `FundTransactions`,
`DownloadReports`, `ProfitLoss`, `AddFunds`, `Withdraw`.

## Web-researched features added beyond Group 1 (Group 2)

Researched from `angelone.in` product / news pages (`/bonds/corporate-bonds`, `/us-stocks`,
`/calculators`, `/products`, `/news/product-updates`) and implemented as working screens:

| Feature (as on Angel One) | What the screen does | File | Route(s) |
|---|---|---|---|
| Corporate Bonds (launched Dec 2026) | List with **High Returns / Under ₹10,000 / Short-Term** filters; detail with credit rating, min. investment, maturity date, payout frequency, taxation, **returns calculator** (units stepper 1–400), **View Payouts**, Sell Anytime early-exit note; Invest Now → Place Order (units, payment method, total payable) → success | `src/screens/WealthScreens.tsx` | `Bonds`, `BondDetail` |
| US Stocks | Invest from **$1**, sector filters, 12 companies with LTP / change / market cap / P/E; detail with 52-week range, dividend yield, about, **fractional buy calculator** (USD → shares + live USD/INR 88.20 → approx. INR debit) and order success | `src/screens/WealthScreens.tsx` | `UsStocks`, `UsStockDetail` |
| Investment Baskets | Active baskets with expandable constituents, CAGR, min. investment, one-tap INVEST → BasketOrders; **6 discontinued packs (from 31 Dec 2026)** with "holdings remain / no new rebalancing" explainer | `src/screens/WealthScreens.tsx` | `InvestmentBaskets` |
| Currency Derivatives | USDINR / EURINR / GBPINR / JPYINR cards with LTP, expiry, lot, margin and BUY / SELL → OrderEntry | `src/screens/WealthScreens.tsx` | `Currencies` |
| Financial Calculators (21) | Hub grouped into Investment & Returns, Financial Planning, Retirement, Tax; each calculator has live inputs, real formulas, result cards, reset and deep links (e.g. Start SIP). Includes **SIP with annual step-up**, Lumpsum, FD, RD, CAGR, ELSS, ETF, Compound & Simple Interest, EMI, SWP, Brokerage (full charges breakup), Margin, Dividend Yield, Inflation, HRA, GST, NPS, PPF, EPF, Income Tax (new vs old regime FY 2025-26) | `src/screens/CalculatorScreens.tsx` | `Calculators`, `Calculator` |
| Portfolio Analyser | Sample-portfolio scan: diversification score 74/100, risk/beta/dividend pills, summary, market-cap & sector allocation bars (flags high exposure), top holdings, smart insights, links to Bonds & Goal Planner | `src/screens/ToolsScreens.tsx` | `PortfolioAnalyser` |
| Goal-based Investing | Goal planner with 8 templates (Education, Retirement, Home, Car…), target/tenure/return/savings inputs, **required monthly SIP** live calculation, add / delete goals, progress bar, Start SIP for each goal | `src/screens/ToolsScreens.tsx` | `GoalPlanner` |
| Trade One / Scalper Mode | One-click index options terminal: NIFTY / BANKNIFTY / SENSEX strikes, **15s / 30s / 45s / 1m** simulated candles, ticking LTP, preset **auto SL / Target %**, lots stepper, BUY / SELL instant execution, open positions with live P&L, EXIT / EXIT ALL, realised P&L, order blotter | `src/screens/ToolsScreens.tsx` | `ScalperMode` |
| Option Chain upgrade | Index selector (NIFTY / BANKNIFTY / SENSEX / FINNIFTY), 4 weekly expiries, **Both / Only Call / Only Put** views, spot + ATM strip, ITM shading, CALLS LTP/OI/Chg% – STRIKE – PUTS Chg%/OI/LTP ladder; tap any strike for **IV, Delta, Gamma, Theta, Vega, OI, OI change %, volume** and BUY / SELL CE & PE | `src/screens/TradingScreens.tsx` | `OptionChain` |
| Charts upgrade | 7 chart types — **Candles, Hollow, Heikin Ashi, Line, Area, Baseline, Bar** — with 9 indicators (SMA 20, EMA 50, VWAP, Bollinger overlays as live lines; Volume bars, RSI 14 gauge, MACD, Stochastic, Supertrend panels), 1D–ALL ranges, dynamic OHLC, Stock/Option symbol + price via params, quick links to Option Chain / **Scalper Mode** / Price Alert | `src/screens/TradingScreens.tsx` | `Chart` |
| SIP step-up | Step-up SIP toggle (+5% / +10% / +15% every year) in SIP setup with step-up aware projection and invested amount | `src/screens/ProductScreens.tsx` | `SipSetup` |
| Order Entry upgrade | Uses symbol / price / exchange passed from Chart, Option Chain, Currencies, Scalper; live Order Value & Required Margin; F&O product set (Intraday / Normal / Cover); prefilled limit price | `src/screens/TradingScreens.tsx` | `OrderEntry` |

### Group 2 wiring

- **Home (Stocks tab)**: product grid now also has **Bonds (New), US Stocks, Baskets, Calculators**; new
  **Corporate Bonds** live strip (horizontal bond cards → `BondDetail`) and **US Stocks** strip
  (banner + top US stocks → `UsStockDetail`); tools row adds **Goal Planner**.
- **Home (F&O tab)**: **Scalper Mode — Trade One** banner → `ScalperMode`.
- **Home (Commodity tab)**: **Currency Derivatives** banner → `Currencies`.
- **Product Drawer → More Products**: FD, Bonds, US Stocks, Baskets, Currencies, Calculators,
  Goal Planner, Analyser, Scalper Mode.
- **Search**: Explore grid (US Stocks, Corporate Bonds, Investment Baskets, Calculators, Currencies,
  Goal Planner, Scalper Mode, Portfolio Analyser); searching also matches US stocks and bonds.
- **Portfolio**: tools grid adds **Portfolio Analyser, Calculators, Goal Planner**; Equity / Investment
  Picks empty states link to Investment Baskets & Corporate Bonds; US funds promo now opens US Stocks.
- **Stock Collections**: banner linking to Investment Baskets.
- **Chart / Option Chain**: quick links to Scalper Mode, Option Chain, Price Alert; CE/PE rows trade
  through OrderEntry.

## Verification

- `npx tsc --noEmit` → 0 errors
- `npx react-native bundle --platform android --dev true --entry-file index.js` → bundle written successfully (new feature strings verified present in bundle)
- 93 routes registered in `App.tsx` (82 + 11 Group 2 routes); every `navigation.navigate(...)` target resolves to a registered route or tab.

## Live market data (Angel One SmartAPI - READ ONLY)

The mobile app now shows **live market data** from the server's Angel One SmartAPI
proxy. The integration is **display-only**:

- **Proxied from Angel One (read-only):** live quotes (LTP/OHLC/change/volume),
  indices (NIFTY, SENSEX, BANK NIFTY, FINNIFTY), candles for charts
  (1D/1W/1M/3M/1Y/ALL), index option chain (prices + optional Greeks) and scrip
  search. Credentials stay on the server (`server/.env`).
- **NOT proxied from Angel One:** placing / modifying / cancelling orders,
  order book, trade book, holdings, positions, RMS, funds and statements. The
  order flow stays local + server demo, and order history / statements remain
  controlled by the admin panel and the server's SQLite database.

### Mobile files

| File | Purpose |
|---|---|
| `src/api/config.ts` | `API_BASE_URL` (Android emulator `http://10.0.2.2:4000/api`, iOS `http://localhost:4000/api`), timeouts, poll interval |
| `src/api/market.ts` | Typed, never-throwing GET helpers for `/market/live/*` + `canonicalSymbol`, `formatNumber`, `formatSigned`, `formatSignedPct` |
| `src/store/MarketDataContext.tsx` | `MarketDataProvider` / `useMarketData()`: status check, quotes + indices polling (15 s live / 30 s offline), AppState foreground refresh, `getQuote`, `getIndex` |
| `App.tsx` | Wraps `NavigationContainer` in `MarketDataProvider` |

### Live display wiring

- **Home** (`HomeScreen.tsx`): `IndicesStrip` shows live NIFTY / SENSEX value and
  change (green/red); `StockCard` (all stock sections), `NewsSection` and
  `TradingSignalsSection` overlay live LTP / change and pass them to `StockDetail`.
- **Watchlist** (`Common.tsx`): `IndexStrip` and every stock row (Watchlist,
  mywatchlist, buzzingstocks, ANKIT) show live prices; taps pass live values.
- **Stock Detail** (`StockDetailScreen.tsx`): live LTP, change %, Open / High /
  Low / Prev. Close from the live quote, a `LIVE` badge, and live price passed
  to Chart and Order Entry (order entry remains the local demo flow).
- **Chart** (`TradingScreens.tsx`): fetches live / historical candles for the
  selected range and symbol (down-sampled to 60 bars), shows live LTP + day
  change, day OHLC and Prev Close; all 7 chart types and 9 indicators work on
  the live series.
- **Option Chain** (`TradingScreens.tsx`): fetches the live index option chain
  (nearest expiry, live expiry chips, live spot, lot, ATM, LTP/OI/volume and
  Greeks when available); falls back to the simulated chain if unavailable.
- **Fallback:** when the server is unreachable or Angel One is not configured,
  every screen silently keeps the existing static / simulated data - the app
  never blocks on network calls and never throws network errors into the UI.

### Server files

- `server/angelOne.js` - read-only SmartAPI client: TOTP login / refresh token
  session cache, scrip-master download + 24 h cache (`server/data/scrip-master.json`),
  symbol -> token resolution (indices hardcoded, NSE `-EQ` equities, SmartAPI
  search fallback with negative cache), quotes (FULL mode, batches of 50),
  candles with IST range clamping, option chain (nearest expiry, ATM +/- 4
  strikes, quotes + optional Greeks), scrip search, status, warm-up.
- `server/index.js` - public GET endpoints: `/api/market/live/status`,
  `/api/market/live/quotes?symbols=...`, `/api/market/live/quote?symbol=...`,
  `/api/market/live/indices`, `/api/market/live/candles?symbol=&range=`,
  `/api/market/live/option-chain?symbol=&expiry=`, `/api/market/live/search?q=`.
  Existing authenticated `/api/market/quote` (admin) now prefers Angel One and
  falls back to Yahoo Finance; `/api/market/indices` is live-then-demo.
- `server/.env` / `.env.example` - `ANGEL_API_KEY`, `ANGEL_CLIENT_CODE`,
  `ANGEL_PASSWORD` (MPIN), `ANGEL_TOTP_SECRET` placeholders (blank = demo mode).

### Verification (live API)

- Server: `node --check angelOne.js` and `node --check index.js` pass; live
  endpoints smoke-tested (status `configured:false`, others 502 with clean JSON
  when credentials are not set); `angelOne.js` exercised end-to-end against a
  mocked SmartAPI (login, quotes, indices, candles, option chain, Greeks) with
  zero order/trade/holding/statement routes called.
- Mobile: `npx tsc --noEmit` -> 0 errors; Metro Android bundle builds with the
  live API modules included.
