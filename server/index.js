import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuid } from 'uuid';
import { connectDb, ensureIndexes } from './db.js';
import { seedIfNeeded } from './seed.js';
import {
  fetchYahooQuote,
  fetchYahooQuotes,
  fetchYahooIndices,
  fetchYahooCandles,
  searchYahooScrips,
  syncInstrumentsFromYahoo,
  ensureLiveInstruments,
  LIVE_PRICE_TTL_MS,
} from './marketData.js';
import {
  getLiveQuote,
  getLiveQuotes,
  getLiveIndices,
  getLiveCandles,
  getLiveOptionChain,
  searchAngelScrip,
  getAngelStatus,
  getAngelConfig,
  setAngelConfig,
  normalizeAngelConfig,
  isAngelConfigured,
  verifyAngelCredentials,
  warmAngel,
} from './angelOne.js';
import {
  getPublicOptionChain,
  getMutualFunds,
  getMutualFundDetail,
  getEtfDetail,
  getIpos,
  getBonds,
  getCurrencies,
  getCommodities,
  getGlobalMarkets,
  getSectors,
  getNews,
  getMarketSummary,
  getResearch,
  getFiiDii,
  getUsStocks,
  getHomeContent,
} from './contentData.js';

// Hardcoded configuration (no .env required - works out of the box)
const PORT = 4000;
const JWT_SECRET = 'angelone-demo-secret-change-me';
const ANGEL_API_KEY = 'SMgJpWWh'; // Hardcoded API key for Angel One SmartAPI fallback
// MongoDB Atlas connection string (hardcoded - replace with your cluster URI)
const MONGODB_URI = 'mongodb+srv://lalitpatidar1524_db_user:hlMKB1S8jcZ2tL6w@cluster0.g1leamc.mongodb.net/angelone?retryWrites=true&w=majority';

const app = express();

// CORS: reflect the requesting origin for EVERY API route and preflight
// (admin + mobile + local dev + any Vercel preview alias).
app.use(
  cors({
    origin: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
    exposedHeaders: ['Content-Length'],
    credentials: true,
    optionsSuccessStatus: 204,
    maxAge: 86400,
  })
);
app.use(express.json());

/* ------------------------------ auth helpers ------------------------------ */

function sign(user) {
  return jwt.sign({ id: user.id, role: user.role, client_id: user.client_id, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
}

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
}

/* ------------------------------ mongo helpers ----------------------------- */

const NO_ID = { projection: { _id: 0 } };
// Users returned to clients never include the password / PIN hashes or Mongo's _id.
const USER_SAFE = { projection: { _id: 0, password_hash: 0, pin_hash: 0 } };

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getInstrument(db, id) {
  if (!id) return null;
  return db.collection('instruments').findOne({ id }, NO_ID);
}

async function getUser(db, id) {
  if (!id) return null;
  return db.collection('users').findOne({ id }, USER_SAFE);
}

async function instrumentMap(db, ids) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Map();
  const rows = await db.collection('instruments').find({ id: { $in: unique } }, NO_ID).toArray();
  return new Map(rows.map((r) => [r.id, r]));
}

async function userMap(db, ids) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Map();
  const rows = await db
    .collection('users')
    .find({ id: { $in: unique } }, { projection: { _id: 0, id: 1, name: 1, client_id: 1 } })
    .toArray();
  return new Map(rows.map((r) => [r.id, r]));
}

/** Join user-facing orders with instrument display fields. */
async function joinPublicOrders(db, orders) {
  const map = await instrumentMap(db, orders.map((o) => o.instrument_id));
  return orders.map((o) => {
    const i = map.get(o.instrument_id) || {};
    return {
      ...o,
      symbol: i.symbol ?? null,
      name: i.name ?? null,
      ltp: i.ltp ?? null,
      exchange: i.exchange ?? null,
    };
  });
}

/** Join user-facing trades with instrument display fields. */
async function joinPublicTrades(db, trades) {
  const map = await instrumentMap(db, trades.map((t) => t.instrument_id));
  return trades.map((t) => {
    const i = map.get(t.instrument_id) || {};
    return { ...t, symbol: i.symbol ?? null, name: i.name ?? null, exchange: i.exchange ?? null };
  });
}

/** Join admin orders with instrument + user display fields. */
async function joinAdminOrders(db, orders) {
  const [imap, umap] = await Promise.all([
    instrumentMap(db, orders.map((o) => o.instrument_id)),
    userMap(db, orders.map((o) => o.user_id)),
  ]);
  return orders.map((o) => {
    const i = imap.get(o.instrument_id) || {};
    const u = umap.get(o.user_id) || {};
    return {
      ...o,
      symbol: i.symbol ?? null,
      instrument_name: i.name ?? null,
      exchange: i.exchange ?? null,
      segment: i.segment ?? null,
      user_name: u.name ?? null,
      client_id: u.client_id ?? null,
    };
  });
}

/** Join admin trades with instrument + user display fields. */
async function joinAdminTrades(db, trades) {
  const [imap, umap] = await Promise.all([
    instrumentMap(db, trades.map((t) => t.instrument_id)),
    userMap(db, trades.map((t) => t.user_id)),
  ]);
  return trades.map((t) => {
    const i = imap.get(t.instrument_id) || {};
    const u = umap.get(t.user_id) || {};
    return {
      ...t,
      symbol: i.symbol ?? null,
      instrument_name: i.name ?? null,
      user_name: u.name ?? null,
      client_id: u.client_id ?? null,
    };
  });
}

function computePositionPnl(pos, ltp) {
  const diff = pos.side === 'LONG' ? (ltp - pos.avg_price) : (pos.avg_price - ltp);
  return diff * pos.qty;
}

/**
 * Make sure instrument prices in MongoDB are live before we read them.
 * - Replaces legacy/fake seeded rows with real Yahoo Finance data.
 * - Refreshes stale stored quotes (older than LIVE_PRICE_TTL_MS).
 * Never throws: if Yahoo Finance is down the stored values are served as-is.
 */
async function withLivePrices(db) {
  try {
    return await ensureLiveInstruments(db, { maxAgeMs: LIVE_PRICE_TTL_MS });
  } catch (e) {
    console.warn('[live-prices]', e.message || e);
    return null;
  }
}

/* --------------------------------- health --------------------------------- */

app.get('/', (req, res) =>
  res.json({ name: 'AngelOne Clone API', ok: true, health: '/api/health', live: '/api/market/live/status' }),
);
app.get('/api/health', (req, res) => res.json({ ok: true }));

/* -------------------- Market data (no database required) ------------------- */

// Live market routes are registered before the general /api DB middleware, so
// load the admin-saved SmartAPI credentials here. Without this, a cold
// serverless instance would keep falling back to Yahoo even though valid
// Angel One credentials are stored in MongoDB.
app.use('/api/market', async (req, res, next) => {
  try {
    const db = await ready();
    await loadAngelConfig(db);
  } catch (e) {
    console.warn('[angel-one] market route could not load saved credentials:', e.message || e);
  }
  next();
});

// Live quote for admin instruments: Angel One SmartAPI (read-only) first, Yahoo Finance as fallback
app.get('/api/market/quote', auth, async (req, res) => {
  const symbol = String(req.query.symbol || '').trim();
  if (!symbol) return res.status(400).json({ error: 'symbol is required' });
  let angelError = null;
  try {
    const q = await getLiveQuote(symbol);
    return res.json({
      quote: {
        source: 'angel_one',
        symbol: q.symbol,
        yahooSymbol: q.tradingSymbol || q.symbol,
        ltp: q.ltp,
        open: q.open,
        high: q.high,
        low: q.low,
        close: q.close,
        change: q.change,
        change_pct: q.change_pct,
        volume: q.volume,
        currency: 'INR',
        exchangeName: q.exchange,
        timestamp: q.ts,
      },
    });
  } catch (e) {
    angelError = e;
  }
  try {
    const quote = await fetchYahooQuote(symbol);
    res.json({ quote, fallbackReason: angelError?.message });
  } catch (e) {
    res.status(502).json({ error: e.message || angelError?.message || 'Failed to fetch external quote' });
  }
});

app.get('/api/market/indices', auth, async (req, res) => {
  try {
    const indices = await getLiveIndices();
    return res.json({ indices, source: 'angel_one' });
  } catch (e) {
    try {
      const indices = await fetchYahooIndices();
      return res.json({ indices, source: 'yahoo_finance', fallbackReason: e.message });
    } catch (e2) {
      return res.status(502).json({ indices: [], error: e2.message || e.message || 'Indices unavailable' });
    }
  }
});

// ---------- Live market data (Angel One SmartAPI - READ ONLY) ----------
// Display-only endpoints used by the mobile app. They are public so the app can
// show live prices without putting broker credentials on the device.
// Trading, positions, order/trade history and statements are NOT proxied from
// Angel One - those stay fully controlled by the admin panel + database.
app.get('/api/market/live/status', async (req, res) => {
  let st = null;
  try {
    // This route is registered before the /api DB middleware so it can never
    // fail on DB issues; still try to load admin-saved SmartAPI credentials.
    try {
      const db = await ready();
      await loadAngelConfig(db, { force: true });
    } catch {
      // ignore - falls back to env/runtime config
    }
    st = await getAngelStatus();
  } catch (e) {
    st = { source: 'angel_one', configured: false, connected: false, message: e.message };
  }
  const angelReady = !!(st && st.configured && st.connected);
  if (angelReady) return res.json(st);

  // Angel One SmartAPI credentials are not set on the server: Yahoo Finance is
  // the public read-only fallback, so report the live feed as available.
  res.json({
    ...(st || {}),
    source: 'yahoo_finance',
    provider: 'yahoo_finance',
    configured: true,
    connected: true,
    readOnly: true,
    angelOne: {
      configured: !!(st && st.configured),
      connected: !!(st && st.connected),
      message: st?.message || null,
    },
    message: 'Using Yahoo Finance fallback (Angel One SmartAPI is not connected. Add credentials in Admin -> Angel One).',
  });
});

app.get('/api/market/live/quotes', async (req, res) => {
  const symbols = String(req.query.symbols || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 400);
  if (!symbols.length) return res.status(400).json({ error: 'symbols query param is required (comma separated)' });
  try {
    const { quotes, unfetched } = await getLiveQuotes(symbols);
    return res.json({ source: 'angel_one', readOnly: true, quotes, unfetched, ts: new Date().toISOString() });
  } catch (e) {
    try {
      const { quotes, unfetched } = await fetchYahooQuotes(symbols);
      return res.json({
        source: 'yahoo_finance',
        readOnly: true,
        quotes,
        unfetched,
        fallbackReason: e.message,
        ts: new Date().toISOString(),
      });
    } catch (e2) {
      return res.status(502).json({ source: 'yahoo_finance', error: e2.message || e.message || 'Live quotes unavailable', quotes: {} });
    }
  }
});

app.get('/api/market/live/quote', async (req, res) => {
  const symbol = String(req.query.symbol || '').trim();
  if (!symbol) return res.status(400).json({ error: 'symbol is required' });
  try {
    const quote = await getLiveQuote(symbol);
    return res.json({ source: 'angel_one', readOnly: true, quote });
  } catch (e) {
    try {
      const quote = await fetchYahooQuote(symbol);
      return res.json({ source: 'yahoo_finance', readOnly: true, quote, fallbackReason: e.message });
    } catch (e2) {
      return res.status(502).json({ source: 'yahoo_finance', error: e2.message || e.message || 'Live quote unavailable' });
    }
  }
});

app.get('/api/market/live/indices', async (req, res) => {
  try {
    const indices = await getLiveIndices();
    return res.json({ source: 'angel_one', readOnly: true, indices });
  } catch (e) {
    try {
      const indices = await fetchYahooIndices();
      return res.json({ source: 'yahoo_finance', readOnly: true, indices, fallbackReason: e.message });
    } catch (e2) {
      return res.status(502).json({ source: 'yahoo_finance', error: e2.message || e.message || 'Live indices unavailable', indices: [] });
    }
  }
});

app.get('/api/market/live/candles', async (req, res) => {
  const symbol = String(req.query.symbol || '').trim();
  const range = String(req.query.range || '1D').trim().toUpperCase();
  if (!symbol) return res.status(400).json({ error: 'symbol is required' });
  try {
    const data = await getLiveCandles(symbol, range);
    return res.json({ source: 'angel_one', readOnly: true, ...data });
  } catch (e) {
    try {
      const data = await fetchYahooCandles(symbol, range);
      return res.json({ source: 'yahoo_finance', readOnly: true, ...data, fallbackReason: e.message });
    } catch (e2) {
      return res.status(502).json({ source: 'yahoo_finance', error: e2.message || e.message || 'Live candles unavailable' });
    }
  }
});

app.get('/api/market/live/option-chain', async (req, res) => {
  const symbol = String(req.query.symbol || '').trim();
  const expiry = req.query.expiry ? String(req.query.expiry).trim() : undefined;
  if (!symbol) return res.status(400).json({ error: 'symbol is required' });
  let angelError = null;
  try {
    const data = await getLiveOptionChain(symbol, expiry);
    return res.json({ source: 'angel_one', readOnly: true, ...data });
  } catch (e) {
    angelError = e;
  }
  // Angel One SmartAPI is not configured / failed: use the real Groww
  // NSE/BSE option-chain feed (live quotes + OI + Greeks, same contracts).
  try {
    const data = await getPublicOptionChain(symbol, expiry);
    return res.json({ ...data, fallbackReason: angelError?.message || null });
  } catch (e2) {
    return res.status(502).json({
      source: 'groww',
      error: e2.message || angelError?.message || 'Live option chain unavailable',
    });
  }
});

app.get('/api/market/live/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'q is required' });
  const exchange = String(req.query.exchange || 'NSE').toUpperCase();
  try {
    const results = await searchAngelScrip(q, exchange);
    return res.json({ source: 'angel_one', readOnly: true, results });
  } catch (e) {
    // Commodity / currency exchanges are not covered by Yahoo's equity search:
    // use the live public commodity feed for MCX symbol suggestions.
    if (exchange === 'MCX') {
      try {
        const data = await getCommodities();
        const keyMap = {
          crude: 'CRUDEOIL',
          gold: 'GOLD',
          silver: 'SILVER',
          natgas: 'NATURALGAS',
          copper: 'COPPER',
        };
        const needle = q.toLowerCase();
        const results = (data?.commodities || [])
          .filter((c) => `${c.name} ${c.symbol} ${keyMap[c.key] || ''}`.toLowerCase().includes(needle))
          .map((c) => ({
            symbol: keyMap[c.key] || c.symbol,
            tradingSymbol: keyMap[c.key] || c.symbol,
            token: c.symbol,
            exchange: 'MCX',
            name: `${c.name} (${c.exchange})`,
            instrumentType: 'FUTCOM',
            lotSize: 1,
          }));
        return res.json({ source: 'yahoo_finance', readOnly: true, results, fallbackReason: e.message });
      } catch {
        // fall through to Yahoo error below
      }
    }
    try {
      const results = await searchYahooScrips(q, exchange);
      return res.json({ source: 'yahoo_finance', readOnly: true, results, fallbackReason: e.message });
    } catch (e2) {
      return res.status(502).json({ source: 'yahoo_finance', error: e2.message || e.message || 'Search unavailable', results: [] });
    }
  }
});

/* -------------------- Public product / market content (no DB) -------------- */
// All values come from real public feeds (AMFI/mfapi.in, Groww NSE/BSE pages,
// Yahoo Finance, NSE). Shared admin-controlled data (orders, positions, funds,
// trades, ledger) stays in the database-backed /api routes below.

async function sendContent(res, loader, fallbackError) {
  try {
    const data = await loader();
    return res.json({ readOnly: true, ...data });
  } catch (e) {
    return res.status(502).json({ error: e.message || fallbackError || 'Content unavailable' });
  }
}

app.get('/api/content/home', (req, res) => sendContent(res, () => getHomeContent(), 'Home content unavailable'));

app.get('/api/content/mutual-funds', (req, res) => {
  const q = String(req.query.q || '').trim();
  const limit = parseInt(req.query.limit, 10) || 8;
  const sort = String(req.query.sort || '').trim();
  return sendContent(res, async () => {
    const funds = await getMutualFunds({ q, limit, sort });
    return { source: 'amfi_mfapi', funds, count: funds.length, ts: new Date().toISOString() };
  }, 'Mutual funds unavailable');
});

app.get('/api/content/mutual-funds/:code', (req, res) =>
  sendContent(res, async () => {
    const fund = await getMutualFundDetail(req.params.code);
    return { source: 'amfi_mfapi', fund, ts: new Date().toISOString() };
  }, 'Mutual fund details unavailable'),
);

app.get('/api/content/etf/:symbol', (req, res) =>
  sendContent(res, () => getEtfDetail(req.params.symbol), 'ETF details unavailable'),
);

app.get('/api/content/ipos', (req, res) => sendContent(res, () => getIpos(), 'IPO data unavailable'));

app.get('/api/content/bonds', (req, res) => sendContent(res, () => getBonds(), 'Bond listings unavailable'));

app.get('/api/content/currencies', (req, res) => sendContent(res, () => getCurrencies(), 'Currency quotes unavailable'));

app.get('/api/content/commodities', (req, res) => sendContent(res, () => getCommodities(), 'Commodity quotes unavailable'));

app.get('/api/content/global-markets', (req, res) => sendContent(res, () => getGlobalMarkets(), 'Global markets unavailable'));

app.get('/api/content/sectors', (req, res) => sendContent(res, () => getSectors(), 'Sector data unavailable'));

app.get('/api/content/news', (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 16;
  const category = String(req.query.category || '').trim();
  return sendContent(res, () => getNews({ limit, category }), 'News unavailable');
});

app.get('/api/content/market-summary', (req, res) => sendContent(res, () => getMarketSummary(), 'Market summary unavailable'));

app.get('/api/content/research', (req, res) => sendContent(res, () => getResearch(), 'Research data unavailable'));

app.get('/api/content/fii-dii', (req, res) => sendContent(res, () => getFiiDii(), 'FII/DII data unavailable from NSE'));

app.get('/api/content/us-stocks', (req, res) => sendContent(res, () => getUsStocks(), 'US stocks unavailable'));

/* --------------------- database-ready middleware (rest) -------------------- */

let readyPromise = null;

/* ------------------------- Angel One connector config ---------------------- */
const ANGEL_SETTINGS_KEY = 'angel_config';
let angelConfigLoadedAt = 0;

function maskSecret(value) {
  const s = String(value || '');
  if (!s) return '';
  if (s.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(8, s.length - 4))}${s.slice(-4)}`;
}

function publicAngelConfig(cfg, stored) {
  const c = cfg || {};
  const storedCfg = stored && typeof stored === 'object' ? stored : null;
  return {
    apiKey: maskSecret(c.apiKey),
    hasApiKey: !!c.apiKey,
    clientCode: c.clientCode || '',
    hasPassword: !!c.password,
    hasTotpSecret: !!c.totpSecret,
    hasJwtToken: !!c.jwtToken,
    hasRefreshToken: !!c.refreshToken,
    localIp: c.localIp || '127.0.0.1',
    publicIp: c.publicIp || '127.0.0.1',
    mac: c.mac || '00:00:00:00:00:00',
    source: storedCfg ? 'admin' : isAngelConfigured(c) ? 'env' : 'none',
    configured: isAngelConfigured(c),
    updated_at: storedCfg?.updated_at || null,
    updated_by: storedCfg?.updated_by || null,
  };
}

/** Load Angel One credentials saved from the admin panel into the runtime. */
async function loadAngelConfig(db, { force = false } = {}) {
  if (!force && Date.now() - angelConfigLoadedAt < 5000) return;
  angelConfigLoadedAt = Date.now();
  try {
    const doc = await db.collection('settings').findOne({ key: ANGEL_SETTINGS_KEY });
    const stored = doc?.value && typeof doc.value === 'object' ? doc.value : null;
    setAngelConfig(stored);
  } catch (e) {
    console.warn('[angel-one] could not load saved credentials:', e.message);
  }
}

/**
 * Connect to MongoDB, make sure indexes exist and seed demo data once.
 * Cached per process so warm serverless invocations reuse the same connection.
 */
function ready() {
  if (!readyPromise) {
    readyPromise = (async () => {
      const database = await connectDb();
      await ensureIndexes(database);
      await seedIfNeeded(database);
      await loadAngelConfig(database, { force: true });
      return database;
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

app.use('/api', async (req, res, next) => {
  try {
    req.db = await ready();
    await loadAngelConfig(req.db);
    next();
  } catch (e) {
    console.error('[mongo] database unavailable:', e.message);
    res.status(503).json({
      error: 'Database unavailable. Check MONGODB_URI and MongoDB Atlas network access.',
      detail: process.env.NODE_ENV === 'production' ? undefined : e.message,
    });
  }
});

/* ----------------------- Public instruments (mobile) ---------------------- */
// Symbols / names / prices come from the instruments collection, which is
// populated from the NSE NIFTY 50 list + Yahoo Finance (no hardcoded list).
app.get('/api/market/instruments', async (req, res) => {
  // Public read-only route used by the mobile app (symbols + live prices).
  try {
    const q = String(req.query.q || '').trim();
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 300, 1), 500);
    const col = req.db.collection('instruments');
    // Refresh stored prices from live market data (throttled by TTL).
    await withLivePrices(req.db);
    let rows;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      rows = await col
        .find({ $or: [{ symbol: rx }, { name: rx }] }, NO_ID)
        .sort({ symbol: 1 })
        .limit(limit)
        .toArray();
    } else {
      rows = await col.find({}, NO_ID).sort({ symbol: 1 }).limit(limit).toArray();
    }
    res.json({
      source: 'yahoo_finance',
      readOnly: true,
      instruments: rows,
      count: rows.length,
      ts: new Date().toISOString(),
    });
  } catch (e) {
    res.status(502).json({ error: e.message || 'Instruments unavailable', instruments: [] });
  }
});

/* ---------------------------------- Auth ---------------------------------- */

app.post('/api/auth/login', async (req, res) => {
  const { client_id, password } = req.body || {};
  if (!client_id || !password) return res.status(400).json({ error: 'client_id and password required' });
  const user = await req.db.collection('users').findOne({ client_id: String(client_id).trim().toUpperCase() });
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  if (user.status !== 'active') return res.status(403).json({ error: 'Account is blocked' });
  // If user has no password_hash yet, hash it and store it (first-time login)
  if (!user.password_hash) {
    const password_hash = bcrypt.hashSync(String(password), 10);
    await req.db.collection('users').updateOne({ client_id: String(client_id).trim().toUpperCase() }, { $set: { password_hash } });
  } else if (!bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = sign(user);
  const safe = await getUser(req.db, user.id);
  res.json({ token, user: safe });
});

app.get('/api/me', auth, async (req, res) => {
  const user = await getUser(req.db, req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

/* -------------------- Mobile / OTP / Login PIN auth flow ------------------- */

function normalizeMobile(input) {
  let digits = String(input || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  return digits;
}

function pinAuth(req, res, next) {
  const token = req.body?.pin_token;
  if (!token) return res.status(401).json({ error: 'Verify your mobile OTP first' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.purpose !== 'pin') return res.status(401).json({ error: 'Invalid verification token' });
    req.pinUser = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Verification expired. Please verify OTP again.' });
  }
}

// Step 1: request an OTP for a mobile number (or a Client ID - the OTP goes to
// the registered mobile number of that client).
app.post('/api/auth/otp/send', async (req, res) => {
  try {
    const { mobile, client_id } = req.body || {};
    let user = null;
    if (client_id) {
      user = await req.db
        .collection('users')
        .findOne({ client_id: String(client_id).trim().toUpperCase(), role: 'user' });
      if (!user) return res.status(404).json({ error: 'No account found for this Client ID' });
    } else {
      const m = normalizeMobile(mobile);
      if (!/^\d{10}$/.test(m)) {
        return res.status(400).json({ error: 'Enter a valid 10-digit mobile number' });
      }
      user = await req.db
        .collection('users')
        .findOne({ role: 'user', phone: { $in: [m, `+91${m}`, `91${m}`, `91 ${m}`] } });
      if (!user) {
        const users = await req.db.collection('users').find({ role: 'user' }).toArray();
        user = users.find((u) => normalizeMobile(u.phone) === m) || null;
      }
      if (!user) return res.status(404).json({ error: 'No account found for this mobile number' });
    }
    if (user.status !== 'active') return res.status(403).json({ error: 'Account is blocked' });

    const mobileNorm = normalizeMobile(user.phone);
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const now = new Date();
    await req.db.collection('otp_codes').updateOne(
      { user_id: user.id },
      {
        $set: {
          user_id: user.id,
          mobile: mobileNorm,
          otp_hash: bcrypt.hashSync(otp, 8),
          expires_at: new Date(now.getTime() + 5 * 60 * 1000).toISOString(),
          attempts: 0,
          created_at: now.toISOString(),
        },
      },
      { upsert: true },
    );

    // No SMS gateway is configured for this demo server, so the OTP is returned
    // in the response for the app to display as "Demo OTP". Replace with an SMS
    // provider to deliver it by SMS.
    res.json({
      ok: true,
      mobile: mobileNorm,
      email: user.email || null,
      dev_otp: otp,
      expires_in: 300,
      pin_set: !!user.pin_hash,
      name: user.name,
      client_id: user.client_id,
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not send OTP' });
  }
});

// Step 2: verify the OTP and receive a short-lived PIN token.
app.post('/api/auth/otp/verify', async (req, res) => {
  try {
    const { mobile, otp } = req.body || {};
    const m = normalizeMobile(mobile);
    const cleanOtp = String(otp || '').replace(/\D/g, '');
    if (!/^\d{10}$/.test(m)) return res.status(400).json({ error: 'Mobile number is required' });
    if (!/^\d{6}$/.test(cleanOtp)) return res.status(400).json({ error: 'Enter the 6-digit OTP' });

    const users = await req.db.collection('users').find({ role: 'user' }).toArray();
    const user = users.find((u) => normalizeMobile(u.phone) === m);
    if (!user) return res.status(404).json({ error: 'Account not found' });
    if (user.status !== 'active') return res.status(403).json({ error: 'Account is blocked' });

    const otps = req.db.collection('otp_codes');
    const rec = await otps.findOne({ user_id: user.id });
    if (!rec) return res.status(400).json({ error: 'Request an OTP first' });
    if (new Date(rec.expires_at).getTime() < Date.now()) {
      await otps.deleteOne({ user_id: user.id });
      return res.status(400).json({ error: 'OTP expired. Please resend.' });
    }
    if ((rec.attempts || 0) >= 5) {
      await otps.deleteOne({ user_id: user.id });
      return res.status(429).json({ error: 'Too many incorrect attempts. Request a new OTP.' });
    }
    if (!bcrypt.compareSync(cleanOtp, rec.otp_hash || '')) {
      await otps.updateOne({ user_id: user.id }, { $inc: { attempts: 1 } });
      return res.status(401).json({ error: 'Invalid OTP' });
    }
    await otps.deleteOne({ user_id: user.id });

    const pinToken = jwt.sign(
      { id: user.id, client_id: user.client_id, purpose: 'pin' },
      JWT_SECRET,
      { expiresIn: '10m' },
    );
    res.json({
      ok: true,
      pin_token: pinToken,
      pin_set: !!user.pin_hash,
      mobile: m,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone || m,
        client_id: user.client_id,
        email: user.email || null,
      },
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not verify OTP' });
  }
});

// Step 3a: unlock with the existing 4-digit login PIN.
app.post('/api/auth/pin/verify', pinAuth, async (req, res) => {
  try {
    const pin = String(req.body?.pin || '').replace(/\D/g, '');
    if (!/^\d{4}$/.test(pin)) return res.status(400).json({ error: 'PIN must be 4 digits' });
    const user = await req.db.collection('users').findOne({ id: req.pinUser.id });
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!user.pin_hash) return res.status(400).json({ error: 'No login PIN set yet. Set a PIN first.' });
    if (!bcrypt.compareSync(pin, user.pin_hash)) return res.status(401).json({ error: 'Incorrect PIN' });
    const token = sign(user);
    const safe = await getUser(req.db, user.id);
    res.json({ token, user: safe });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not verify PIN' });
  }
});

// Step 3b: first-time PIN setup after OTP verification.
app.post('/api/auth/pin/set', pinAuth, async (req, res) => {
  try {
    const pin = String(req.body?.pin || '').replace(/\D/g, '');
    if (!/^\d{4}$/.test(pin)) return res.status(400).json({ error: 'PIN must be 4 digits' });
    const user = await req.db.collection('users').findOne({ id: req.pinUser.id });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const pin_hash = bcrypt.hashSync(pin, 10);
    await req.db
      .collection('users')
      .updateOne({ id: user.id }, { $set: { pin_hash, pin_set_at: new Date().toISOString() } });
    const updated = { ...user, pin_hash };
    const token = sign(updated);
    const safe = await getUser(req.db, user.id);
    res.json({ token, user: safe });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not set PIN' });
  }
});

/* ------------------------------ Instruments ------------------------------- */

app.get('/api/instruments', auth, async (req, res) => {
  const q = (req.query.q || '').toString().trim();
  const instruments = req.db.collection('instruments');
  await withLivePrices(req.db);
  let rows;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    rows = await instruments.find({ $or: [{ symbol: rx }, { name: rx }] }, NO_ID).sort({ symbol: 1 }).limit(50).toArray();
  } else {
    rows = await instruments.find({}, NO_ID).sort({ symbol: 1 }).toArray();
  }
  res.json({ instruments: rows });
});

app.get('/api/instruments/:id', auth, async (req, res) => {
  const row = await getInstrument(req.db, req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json({ instrument: row });
});

/* -------------------------------- Watchlist ------------------------------- */

app.get('/api/watchlist', auth, async (req, res) => {
  await withLivePrices(req.db);
  const watches = await req.db
    .collection('watchlist')
    .find({ user_id: req.user.id }, NO_ID)
    .sort({ sort_order: 1 })
    .toArray();
  const map = await instrumentMap(req.db, watches.map((w) => w.instrument_id));
  const rows = watches.map((w) => {
    const inst = map.get(w.instrument_id) || {};
    return { ...inst, watch_id: w.id, sort_order: w.sort_order };
  });
  res.json({ watchlist: rows });
});

app.post('/api/watchlist', auth, async (req, res) => {
  const { instrument_id } = req.body || {};
  if (!instrument_id) return res.status(400).json({ error: 'instrument_id required' });
  const inst = await getInstrument(req.db, instrument_id);
  if (!inst) return res.status(404).json({ error: 'Instrument not found' });

  const watchlist = req.db.collection('watchlist');
  const last = await watchlist.find({ user_id: req.user.id }, NO_ID).sort({ sort_order: -1 }).limit(1).toArray();
  const sortOrder = (last[0]?.sort_order ?? -1) + 1;
  const id = uuid();
  try {
    await watchlist.insertOne({ id, user_id: req.user.id, instrument_id, sort_order: sortOrder });
    res.json({ ok: true, id });
  } catch (e) {
    if (e?.code === 11000) return res.status(400).json({ error: 'Already in watchlist' });
    throw e;
  }
});

app.delete('/api/watchlist/:instrumentId', auth, async (req, res) => {
  await req.db.collection('watchlist').deleteOne({ user_id: req.user.id, instrument_id: req.params.instrumentId });
  res.json({ ok: true });
});

/* -------------------------- Funds / Portfolio summary ---------------------- */

app.get('/api/funds', auth, async (req, res) => {
  const user = await req.db
    .collection('users')
    .findOne({ id: req.user.id }, { projection: { _id: 0, funds_available: 1, funds_used: 1 } });
  res.json({ funds: user || { funds_available: 0, funds_used: 0 } });
});

async function portfolioSummary(db, userId) {
  // Live LTPs for holdings / positions valuation.
  await withLivePrices(db);
  const [holdingRows, positionRows] = await Promise.all([
    db.collection('holdings').find({ user_id: userId, qty: { $gt: 0 } }, NO_ID).toArray(),
    db.collection('positions').find({ user_id: userId, status: 'OPEN' }, NO_ID).toArray(),
  ]);
  const map = await instrumentMap(db, [
    ...holdingRows.map((h) => h.instrument_id),
    ...positionRows.map((p) => p.instrument_id),
  ]);

  let holdingsValue = 0;
  let holdingsInvested = 0;
  const holdingsEnriched = holdingRows.map((h) => {
    const i = map.get(h.instrument_id) || {};
    const row = {
      ...h,
      symbol: i.symbol ?? null,
      name: i.name ?? null,
      ltp: i.ltp ?? 0,
      exchange: i.exchange ?? null,
      close: i.close ?? null,
      change_pct: i.change_pct ?? null,
    };
    const invested = row.avg_price * row.qty;
    const current = row.ltp * row.qty;
    const pnl = current - invested;
    const pnl_pct = invested ? (pnl / invested) * 100 : 0;
    holdingsValue += current;
    holdingsInvested += invested;
    return { ...row, invested, current, pnl, pnl_pct };
  });

  let positionsPnl = 0;
  const positionsEnriched = positionRows.map((p) => {
    const i = map.get(p.instrument_id) || {};
    const row = {
      ...p,
      symbol: i.symbol ?? null,
      name: i.name ?? null,
      ltp: i.ltp ?? 0,
      exchange: i.exchange ?? null,
    };
    const pnl = computePositionPnl(row, row.ltp);
    positionsPnl += pnl;
    return { ...row, pnl, current_value: row.ltp * row.qty };
  });

  const totalPnl = holdingsValue - holdingsInvested + positionsPnl;
  return {
    holdings: holdingsEnriched,
    positions: positionsEnriched,
    totals: {
      holdingsValue,
      holdingsInvested,
      holdingsPnl: holdingsValue - holdingsInvested,
      positionsPnl,
      totalPnl,
      dayPnl: positionsPnl,
    },
  };
}

app.get('/api/portfolio/summary', auth, async (req, res) => {
  res.json(await portfolioSummary(req.db, req.user.id));
});

app.get('/api/holdings', auth, async (req, res) => {
  const { holdings, totals } = await portfolioSummary(req.db, req.user.id);
  res.json({
    holdings,
    totals: { holdingsValue: totals.holdingsValue, holdingsInvested: totals.holdingsInvested, holdingsPnl: totals.holdingsPnl },
  });
});

app.get('/api/positions', auth, async (req, res) => {
  const { positions, totals } = await portfolioSummary(req.db, req.user.id);
  res.json({ positions, totals: { positionsPnl: totals.positionsPnl, dayPnl: totals.dayPnl } });
});

/* --------------------------------- Orders --------------------------------- */

app.get('/api/orders', auth, async (req, res) => {
  const rows = await req.db.collection('orders').find({ user_id: req.user.id }, NO_ID).sort({ created_at: -1 }).toArray();
  res.json({ orders: await joinPublicOrders(req.db, rows) });
});

/**
 * Place + immediately execute a demo order (local database only - this never
 * touches Angel One). Mirrors the previous SQLite logic: BUY debits available
 * funds, SELL credits them; DELIVERY updates holdings, INTRADAY updates
 * positions; every fill writes a trade and a ledger entry.
 */
/**
 * Resolve (or create) the instrument row used by an order.
 * Admin orders may target ANY segment (NSE/BSE equities, NSE F&O, currency,
 * MCX commodities): they can pass an existing `instrument_id` or a
 * `symbol` + `exchange` + `segment` (plus optional ltp/name).
 */
async function resolveOrderInstrument(db, payload) {
  const col = db.collection('instruments');
  const instrument_id = payload?.instrument_id ? String(payload.instrument_id).trim() : '';
  if (instrument_id) {
    const existing = await getInstrument(db, instrument_id);
    if (!existing) throw new Error('Instrument not found');
    return existing;
  }
  const symbol = String(payload?.symbol || '').trim().toUpperCase();
  if (!symbol) throw new Error('instrument_id or symbol is required');
  const exchange = String(payload?.exchange || 'NSE').trim().toUpperCase();
  const exact = await col.findOne({ symbol, exchange }, NO_ID);
  if (exact) return exact;
  const anyExchange = payload?.exchange ? null : await col.findOne({ symbol }, NO_ID);
  if (anyExchange) return anyExchange;

  // New / non-equity symbol: use the admin supplied LTP when present,
  // otherwise try a live quote for the reference price.
  let quote = null;
  const suppliedLtp = Number(payload?.ltp);
  if (!Number.isFinite(suppliedLtp) || suppliedLtp <= 0) {
    try {
      quote = await getLiveQuote(symbol);
    } catch {
      try {
        quote = await fetchYahooQuote(symbol);
      } catch {
        quote = null;
      }
    }
  }
  const ltp = Number.isFinite(suppliedLtp) && suppliedLtp > 0 ? suppliedLtp : Number(quote?.ltp);
  if (!Number.isFinite(ltp) || ltp <= 0) {
    throw new Error('Live price unavailable for this instrument. Provide LTP / reference price to place the order.');
  }
  const now = new Date().toISOString();
  const doc = {
    id: uuid(),
    symbol,
    name: payload?.name || quote?.name || symbol,
    exchange,
    segment: String(payload?.segment || 'EQ').toUpperCase(),
    ltp,
    open: Number(quote?.open ?? ltp),
    high: Number(quote?.high ?? ltp),
    low: Number(quote?.low ?? ltp),
    close: Number(quote?.close ?? ltp),
    change_pct: Number(quote?.change_pct ?? 0),
    volume: Number(quote?.volume ?? 0),
    lot_size: Number(payload?.lot_size || 1),
    source: quote?.source || 'admin',
    updated_at: now,
    created_at: now,
  };
  await col.insertOne(doc);
  return doc;
}

async function placeOrderForUser(db, userId, payload) {
  const { side, type, product, qty, price } = payload || {};
  const sideU = String(side || '').toUpperCase();
  const typeU = String(type || '').toUpperCase();
  const productU = String(product || '').toUpperCase();
  const quantity = Number(qty);
  if (!['BUY', 'SELL'].includes(sideU)) throw new Error('Invalid side');
  if (!['MARKET', 'LIMIT', 'SL', 'SL-M'].includes(typeU)) throw new Error('Invalid type');
  const PRODUCT_MODES = {
    INTRADAY: 'INTRADAY',
    MIS: 'INTRADAY',
    CO: 'INTRADAY',
    BO: 'INTRADAY',
    DELIVERY: 'DELIVERY',
    CNC: 'DELIVERY',
    MTF: 'DELIVERY',
    NRML: 'DELIVERY',
    // Legacy admin form values: treat as intraday if sent as product.
    'SL-M': 'INTRADAY',
    'SL-L': 'INTRADAY',
  };
  if (!PRODUCT_MODES[productU]) throw new Error('Invalid product');
  const productMode = PRODUCT_MODES[productU];
  if (!Number.isInteger(quantity) || quantity <= 0) throw new Error('Invalid qty');

  const instrument = await resolveOrderInstrument(db, payload);
  const user = await db.collection('users').findOne({ id: userId }, NO_ID);
  if (!user || user.status !== 'active') throw new Error('User not active');

  const isMarket = typeU === 'MARKET' || typeU === 'SL-M';
  const execPrice = isMarket ? Number(instrument.ltp) : Number(price);
  if (!execPrice || execPrice <= 0) throw new Error('Invalid price');
  const value = execPrice * quantity;

  const users = db.collection('users');
  const orders = db.collection('orders');
  const trades = db.collection('trades');
  const holdings = db.collection('holdings');
  const positions = db.collection('positions');
  const ledger = db.collection('ledger');

  // Pre-checks + funds reservation for BUY (atomic: only succeeds if enough funds)
  if (sideU === 'BUY') {
    const r = await users.updateOne(
      { id: userId, status: 'active', funds_available: { $gte: value } },
      { $inc: { funds_available: -value, funds_used: value } },
    );
    if (r.modifiedCount === 0) throw new Error('Insufficient funds');
  } else if (productMode === 'DELIVERY') {
    const holding = await holdings.findOne({ user_id: userId, instrument_id: instrument.id });
    if (!holding || holding.qty < quantity) throw new Error('Insufficient holdings to sell');
  } else {
    const pos = await positions.findOne({ user_id: userId, instrument_id: instrument.id, product: 'INTRADAY', status: 'OPEN', side: 'LONG' });
    if (!pos || pos.qty < quantity) throw new Error('No open intraday position to sell');
  }

  const orderId = uuid();
  const now = new Date().toISOString();

  await orders.insertOne({
    id: orderId,
    user_id: userId,
    instrument_id: instrument.id,
    side: sideU,
    type: typeU,
    product: productU,
    qty: quantity,
    price: execPrice,
    trigger_price: null,
    status: 'EXECUTED',
    filled_qty: quantity,
    avg_price: execPrice,
    created_at: now,
    updated_at: now,
  });

  await trades.insertOne({
    id: uuid(),
    order_id: orderId,
    user_id: userId,
    instrument_id: instrument.id,
    side: sideU,
    product: productU,
    qty: quantity,
    price: execPrice,
    created_at: now,
  });

  if (productMode === 'DELIVERY') {
    const holding = await holdings.findOne({ user_id: userId, instrument_id: instrument.id });
    if (sideU === 'BUY') {
      if (holding) {
        const newQty = holding.qty + quantity;
        const newAvg = (holding.avg_price * holding.qty + execPrice * quantity) / newQty;
        await holdings.updateOne({ id: holding.id }, { $set: { qty: newQty, avg_price: newAvg, updated_at: now } });
      } else {
        await holdings.insertOne({
          id: uuid(),
          user_id: userId,
          instrument_id: instrument.id,
          qty: quantity,
          avg_price: execPrice,
          created_at: now,
          updated_at: now,
        });
      }
    } else {
      const newQty = holding.qty - quantity;
      const credit = execPrice * quantity;
      const realized = (execPrice - holding.avg_price) * quantity;
      const fresh = await users.findOne({ id: userId }, NO_ID);
      await users.updateOne(
        { id: userId },
        { $inc: { funds_available: credit }, $set: { funds_used: Math.max(0, (fresh?.funds_used || 0) - credit) } },
      );
      if (newQty === 0) await holdings.deleteOne({ id: holding.id });
      else await holdings.updateOne({ id: holding.id }, { $set: { qty: newQty, updated_at: now } });
      const after = await users.findOne({ id: userId }, NO_ID);
      await ledger.insertOne({
        id: uuid(),
        user_id: userId,
        type: 'CREDIT',
        amount: credit,
        note: `Sell ${instrument.symbol} x${quantity} (P&L ${realized.toFixed(2)})`,
        balance_after: after?.funds_available ?? 0,
        created_at: now,
      });
    }
  } else {
    // INTRADAY
    const pos = await positions.findOne({ user_id: userId, instrument_id: instrument.id, product: 'INTRADAY', status: 'OPEN' });
    if (sideU === 'BUY') {
      if (pos && pos.side === 'LONG') {
        const newQty = pos.qty + quantity;
        const newAvg = (pos.avg_price * pos.qty + execPrice * quantity) / newQty;
        await positions.updateOne({ id: pos.id }, { $set: { qty: newQty, avg_price: newAvg, updated_at: now } });
      } else if (pos && pos.side === 'SHORT') {
        const coverQty = Math.min(quantity, pos.qty);
        const realized = (pos.avg_price - execPrice) * coverQty;
        const remaining = pos.qty - coverQty;
        await positions.updateOne(
          { id: pos.id },
          { $set: { qty: remaining, updated_at: now, status: remaining === 0 ? 'CLOSED' : 'OPEN' }, $inc: { realized_pnl: realized } },
        );
        const credit = execPrice * coverQty;
        const fresh = await users.findOne({ id: userId }, NO_ID);
        await users.updateOne(
          { id: userId },
          { $inc: { funds_available: credit }, $set: { funds_used: Math.max(0, (fresh?.funds_used || 0) - credit) } },
        );
        const leftover = quantity - coverQty;
        if (leftover > 0) {
          await positions.insertOne({
            id: uuid(),
            user_id: userId,
            instrument_id: instrument.id,
            product: 'INTRADAY',
            qty: leftover,
            avg_price: execPrice,
            side: 'LONG',
            realized_pnl: 0,
            status: 'OPEN',
            created_at: now,
            updated_at: now,
          });
        }
      } else {
        await positions.insertOne({
          id: uuid(),
          user_id: userId,
          instrument_id: instrument.id,
          product: 'INTRADAY',
          qty: quantity,
          avg_price: execPrice,
          side: 'LONG',
          realized_pnl: 0,
          status: 'OPEN',
          created_at: now,
          updated_at: now,
        });
      }
    } else {
      if (pos && pos.side === 'LONG') {
        const sellQty = Math.min(quantity, pos.qty);
        const realized = (execPrice - pos.avg_price) * sellQty;
        const remaining = pos.qty - sellQty;
        await positions.updateOne(
          { id: pos.id },
          { $set: { qty: remaining, updated_at: now, status: remaining === 0 ? 'CLOSED' : 'OPEN' }, $inc: { realized_pnl: realized } },
        );
        const credit = execPrice * sellQty;
        const fresh = await users.findOne({ id: userId }, NO_ID);
        await users.updateOne(
          { id: userId },
          { $inc: { funds_available: credit }, $set: { funds_used: Math.max(0, (fresh?.funds_used || 0) - Math.min(credit, fresh?.funds_used || 0)) } },
        );
        const after = await users.findOne({ id: userId }, NO_ID);
        await ledger.insertOne({
          id: uuid(),
          user_id: userId,
          type: 'CREDIT',
          amount: credit,
          note: `Intraday sell ${instrument.symbol} x${sellQty} (P&L ${realized.toFixed(2)})`,
          balance_after: after?.funds_available ?? 0,
          created_at: now,
        });
        const leftover = quantity - sellQty;
        if (leftover > 0) {
          const fresh2 = await users.findOne({ id: userId }, NO_ID);
          if ((fresh2?.funds_available || 0) < execPrice * leftover) throw new Error('Insufficient funds for short');
          await users.updateOne(
            { id: userId },
            { $inc: { funds_available: -(execPrice * leftover), funds_used: execPrice * leftover } },
          );
          await positions.insertOne({
            id: uuid(),
            user_id: userId,
            instrument_id: instrument.id,
            product: 'INTRADAY',
            qty: leftover,
            avg_price: execPrice,
            side: 'SHORT',
            realized_pnl: 0,
            status: 'OPEN',
            created_at: now,
            updated_at: now,
          });
        }
      } else if (pos && pos.side === 'SHORT') {
        const newQty = pos.qty + quantity;
        const newAvg = (pos.avg_price * pos.qty + execPrice * quantity) / newQty;
        await positions.updateOne({ id: pos.id }, { $set: { qty: newQty, avg_price: newAvg, updated_at: now } });
      } else {
        await positions.insertOne({
          id: uuid(),
          user_id: userId,
          instrument_id: instrument.id,
          product: 'INTRADAY',
          qty: quantity,
          avg_price: execPrice,
          side: 'SHORT',
          realized_pnl: 0,
          status: 'OPEN',
          created_at: now,
          updated_at: now,
        });
      }
    }
  }

  if (sideU === 'BUY') {
    const after = await users.findOne({ id: userId }, NO_ID);
    await ledger.insertOne({
      id: uuid(),
      user_id: userId,
      type: 'DEBIT',
      amount: value,
      note: `Buy ${instrument.symbol} x${quantity} @ ${execPrice}`,
      balance_after: after?.funds_available ?? 0,
      created_at: now,
    });
  }

  const order = await orders.findOne({ id: orderId }, NO_ID);
  return { ...order, symbol: instrument.symbol, name: instrument.name, exchange: instrument.exchange };
}

app.post('/api/orders', auth, async (req, res) => {
  try {
    const order = await placeOrderForUser(req.db, req.user.id, req.body || {});
    res.json({ ok: true, order });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Order failed' });
  }
});

app.post('/api/orders/:id/cancel', auth, async (req, res) => {
  const orders = req.db.collection('orders');
  const order = await orders.findOne({ id: req.params.id, user_id: req.user.id }, NO_ID);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status !== 'OPEN') return res.status(400).json({ error: 'Only OPEN orders can be cancelled' });
  await orders.updateOne({ id: order.id }, { $set: { status: 'CANCELLED', updated_at: new Date().toISOString() } });
  res.json({ ok: true });
});

/* -------------------------- Trades / Statements --------------------------- */

app.get('/api/trades', auth, async (req, res) => {
  const rows = await req.db.collection('trades').find({ user_id: req.user.id }, NO_ID).sort({ created_at: -1 }).toArray();
  res.json({ trades: await joinPublicTrades(req.db, rows) });
});

app.get('/api/ledger', auth, async (req, res) => {
  const rows = await req.db.collection('ledger').find({ user_id: req.user.id }, NO_ID).sort({ created_at: -1 }).toArray();
  res.json({ ledger: rows });
});

/* ---------------------------------- Admin --------------------------------- */

app.get('/api/admin/stats', auth, adminOnly, async (req, res) => {
  const db = req.db;
  const [users, orders, trades, volumeAgg, openPositions] = await Promise.all([
    db.collection('users').countDocuments({ role: 'user' }),
    db.collection('orders').countDocuments(),
    db.collection('trades').countDocuments(),
    db
      .collection('trades')
      .aggregate([{ $group: { _id: null, v: { $sum: { $multiply: ['$qty', '$price'] } } } }])
      .toArray(),
    db.collection('positions').countDocuments({ status: 'OPEN' }),
  ]);
  const volume = volumeAgg[0]?.v || 0;
  res.json({ stats: { users, orders, trades, volume, openPositions } });
});

app.get('/api/admin/auth-stats', auth, adminOnly, async (req, res) => {
  const db = req.db;
  const totalUsers = await db.collection('users').countDocuments({});
  const usersWithPinSet = await db.collection('users').countDocuments({ pin_set_at: { $exists: true } });
  const [totalOtpCodes, otpStats] = await Promise.all([
    db.collection('otp_codes').countDocuments({}),
    db.collection('otp_codes').aggregate([
      { $group: { _id: '$user_id', total: { $sum: 1 }, maxAttempts: { $max: '$attempts' }, lastUsed: { $max: '$created_at' } } }
    ]).toArray(),
  ]);
  const avgAttempts = totalOtpCodes > 0
    ? (await db.collection('otp_codes').aggregate([
        { $group: { _id: null, avg: { $avg: '$attempts' } } }
      ]))[0]?.avg || 0
    : 0;
  res.json({
    authStats: {
      totalOtpCodes,
      usersWithPinSet,
      totalUsers,
      avgOtpAttempts: Math.round(avgAttempts * 100) / 100,
      otpCodesByUser: otpStats.length,
    },
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/admin/users', auth, adminOnly, async (req, res) => {
  const rows = await req.db
    .collection('users')
    .find({}, { projection: { _id: 0, password_hash: 0 } })
    .sort({ created_at: -1 })
    .toArray();
  res.json({ users: rows });
});

app.post('/api/admin/users', auth, adminOnly, async (req, res) => {
  const { name, email, phone, client_id, password, funds_available } = req.body || {};
  if (!name || !email || !client_id || !password) {
    return res.status(400).json({ error: 'name, email, client_id, password required' });
  }
  const db = req.db;
  const id = uuid();
  const funds = Number(funds_available || 0);
  const now = new Date().toISOString();
  try {
    await db.collection('users').insertOne({
      id,
      name,
      email,
      phone: phone || '',
      client_id: String(client_id).toUpperCase(),
      password_hash: bcrypt.hashSync(String(password), 10),
      role: 'user',
      status: 'active',
      funds_available: funds,
      funds_used: 0,
      created_at: now,
    });
    if (funds > 0) {
      await db.collection('ledger').insertOne({
        id: uuid(),
        user_id: id,
        type: 'CREDIT',
        amount: funds,
        note: 'Initial funds credited by admin',
        balance_after: funds,
        created_at: now,
      });
    }
    res.json({ ok: true, user: await getUser(db, id) });
  } catch (e) {
    if (e?.code === 11000) return res.status(400).json({ error: 'Could not create user (duplicate email/client id?)' });
    throw e;
  }
});

app.patch('/api/admin/users/:id/status', auth, adminOnly, async (req, res) => {
  const { status } = req.body || {};
  if (!['active', 'blocked'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
  await req.db.collection('users').updateOne({ id: req.params.id, role: { $ne: 'admin' } }, { $set: { status } });
  res.json({ ok: true, user: await getUser(req.db, req.params.id) });
});

app.post('/api/admin/users/:id/funds', auth, adminOnly, async (req, res) => {
  const { amount, note } = req.body || {};
  const amt = Number(amount);
  if (!amt || amt <= 0) return res.status(400).json({ error: 'amount must be > 0' });
  const type = String(req.body?.type || 'CREDIT').toUpperCase();
  if (!['CREDIT', 'DEBIT'].includes(type)) return res.status(400).json({ error: 'Invalid type' });

  const db = req.db;
  const users = db.collection('users');
  const user = await users.findOne({ id: req.params.id }, NO_ID);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (type === 'CREDIT') {
    await users.updateOne({ id: user.id }, { $inc: { funds_available: amt } });
  } else {
    const r = await users.updateOne({ id: user.id, funds_available: { $gte: amt } }, { $inc: { funds_available: -amt } });
    if (r.modifiedCount === 0) return res.status(400).json({ error: 'Insufficient available funds' });
  }
  const fresh = await users.findOne({ id: user.id }, NO_ID);
  const balance = fresh?.funds_available ?? 0;
  await db.collection('ledger').insertOne({
    id: uuid(),
    user_id: user.id,
    type,
    amount: amt,
    note: note || (type === 'CREDIT' ? 'Funds added by admin' : 'Funds debited by admin'),
    balance_after: balance,
    created_at: new Date().toISOString(),
  });
  res.json({ ok: true, funds_available: balance });
});

app.get('/api/admin/orders', auth, adminOnly, async (req, res) => {
  const rows = await req.db.collection('orders').find({}, NO_ID).sort({ created_at: -1 }).limit(500).toArray();
  res.json({ orders: await joinAdminOrders(req.db, rows) });
});

app.get('/api/admin/positions', auth, adminOnly, async (req, res) => {
  const db = req.db;
  await withLivePrices(db);
  const rows = await db.collection('positions').find({ status: 'OPEN' }, NO_ID).sort({ updated_at: -1 }).toArray();
  const [imap, umap] = await Promise.all([
    instrumentMap(db, rows.map((p) => p.instrument_id)),
    userMap(db, rows.map((p) => p.user_id)),
  ]);
  const enriched = rows.map((p) => {
    const i = imap.get(p.instrument_id) || {};
    const u = umap.get(p.user_id) || {};
    const ltp = i.ltp ?? 0;
    return {
      ...p,
      symbol: i.symbol ?? null,
      instrument_name: i.name ?? null,
      ltp,
      user_name: u.name ?? null,
      client_id: u.client_id ?? null,
      pnl: computePositionPnl(p, ltp),
    };
  });
  res.json({ positions: enriched });
});

app.get('/api/admin/trades', auth, adminOnly, async (req, res) => {
  const rows = await req.db.collection('trades').find({}, NO_ID).sort({ created_at: -1 }).limit(500).toArray();
  res.json({ trades: await joinAdminTrades(req.db, rows) });
});

app.get('/api/admin/instruments', auth, adminOnly, async (req, res) => {
  // Always serve live prices: refreshes stale stored quotes from Yahoo Finance
  // (throttled by LIVE_PRICE_TTL_MS) and migrates legacy fake seed rows.
  const live = await withLivePrices(req.db);
  const rows = await req.db.collection('instruments').find({}, NO_ID).sort({ symbol: 1 }).toArray();
  const marketState = rows.find((r) => r.market_state)?.market_state || null;
  res.json({
    instruments: rows,
    count: rows.length,
    source: 'yahoo_finance',
    market_state: marketState,
    live_refreshed: !!(live && !live.skipped),
    live_updated_at: rows.reduce((max, r) => (r.updated_at && r.updated_at > max ? r.updated_at : max), '') || null,
    ts: new Date().toISOString(),
  });
});

// Refresh the instrument universe + prices from NSE / Yahoo Finance.
app.post('/api/admin/instruments/sync', auth, adminOnly, async (req, res) => {
  try {
    const result = await syncInstrumentsFromYahoo(req.db);
    res.json({ ok: true, ...result });
  } catch (e) {
    res.status(502).json({ error: e.message || 'Yahoo Finance sync failed' });
  }
});

app.patch('/api/admin/instruments/:id/ltp', auth, adminOnly, async (req, res) => {
  const { ltp } = req.body || {};
  const price = Number(ltp);
  if (!price || price <= 0) return res.status(400).json({ error: 'Invalid ltp' });
  const inst = await getInstrument(req.db, req.params.id);
  if (!inst) return res.status(404).json({ error: 'Not found' });
  const high = Math.max(inst.high, price);
  const low = Math.min(inst.low, price);
  const change_pct = ((price - inst.close) / inst.close) * 100;
  await req.db
    .collection('instruments')
    .updateOne({ id: req.params.id }, { $set: { ltp: price, high, low, change_pct } });
  res.json({ ok: true, instrument: await getInstrument(req.db, req.params.id) });
});

app.post('/api/admin/orders/place', auth, adminOnly, async (req, res) => {
  const { user_id, client_id } = req.body || {};
  if (!user_id && !client_id) return res.status(400).json({ error: 'user_id or client_id required' });
  try {
    let targetId = user_id;
    if (!targetId) {
      const u = await req.db
        .collection('users')
        .findOne({ client_id: String(client_id).trim().toUpperCase() }, NO_ID);
      if (!u) return res.status(404).json({ error: 'User not found for Client ID' });
      targetId = u.id;
    }
    const order = await placeOrderForUser(req.db, targetId, req.body || {});
    res.json({ ok: true, order });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Order failed' });
  }
});

app.get('/api/admin/ledger/:userId', auth, adminOnly, async (req, res) => {
  const rows = await req.db.collection('ledger').find({ user_id: req.params.userId }, NO_ID).sort({ created_at: -1 }).toArray();
  res.json({ ledger: rows });
});

/* --------------------------- Angel One connector -------------------------- */
// Admin can connect their Angel One SmartAPI account here. Credentials are
// stored in MongoDB (settings collection) and used ONLY for read-only market
// data (quotes, candles, option chain, scrip search). Orders/funds/holdings
// remain admin/database controlled.

function buildEffectiveAngelConfig(body, existing) {
  const incoming = normalizeAngelConfig(body || {});
  const base = existing ? normalizeAngelConfig(existing) : normalizeAngelConfig();
  return normalizeAngelConfig({
    apiKey: incoming.apiKey || base.apiKey,
    clientCode: incoming.clientCode || base.clientCode,
    password: incoming.password || base.password,
    totpSecret: incoming.totpSecret || base.totpSecret,
    jwtToken: incoming.jwtToken || base.jwtToken,
    refreshToken: incoming.refreshToken || base.refreshToken,
    localIp: body && body.localIp !== undefined ? incoming.localIp : base.localIp,
    publicIp: body && body.publicIp !== undefined ? incoming.publicIp : base.publicIp,
    mac: body && body.mac !== undefined ? incoming.mac : base.mac,
  });
}

app.get('/api/admin/angel', auth, adminOnly, async (req, res) => {
  try {
    const doc = await req.db.collection('settings').findOne({ key: ANGEL_SETTINGS_KEY });
    const stored = doc?.value && typeof doc.value === 'object' ? doc.value : null;
    res.json({ readOnly: true, ...publicAngelConfig(getAngelConfig(), stored) });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load Angel One settings' });
  }
});

app.put('/api/admin/angel', auth, adminOnly, async (req, res) => {
  try {
    const body = req.body || {};
    const col = req.db.collection('settings');
    const doc = await col.findOne({ key: ANGEL_SETTINGS_KEY });
    const existing = doc?.value && typeof doc.value === 'object' ? doc.value : null;
    const next = buildEffectiveAngelConfig(body, existing);
    if (!next.apiKey || !next.clientCode) {
      return res.status(400).json({ error: 'Angel One API key and Client Code are required.' });
    }
    if (!(next.jwtToken || (next.password && next.totpSecret) || next.refreshToken)) {
      return res.status(400).json({
        error: 'Provide your Angel One PIN/password + TOTP secret, or a refresh token / JWT token.',
      });
    }
    const value = {
      ...next,
      updated_at: new Date().toISOString(),
      updated_by: req.user?.client_id || 'admin',
    };
    await col.updateOne(
      { key: ANGEL_SETTINGS_KEY },
      { $set: { key: ANGEL_SETTINGS_KEY, value } },
      { upsert: true },
    );
    setAngelConfig(next);
    angelConfigLoadedAt = Date.now();
    res.json({
      ok: true,
      message: 'Angel One API credentials saved. Live market data will now try Angel One SmartAPI first.',
      readOnly: true,
      ...publicAngelConfig(getAngelConfig(), value),
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not save Angel One settings' });
  }
});

app.post('/api/admin/angel/test', auth, adminOnly, async (req, res) => {
  try {
    const body = req.body || {};
    const doc = await req.db.collection('settings').findOne({ key: ANGEL_SETTINGS_KEY });
    const existing = doc?.value && typeof doc.value === 'object' ? doc.value : null;
    const candidate = buildEffectiveAngelConfig(body, existing);
    const result = await verifyAngelCredentials(candidate);
    res.json({ readOnly: true, ...result, error: result.ok ? undefined : result.message });
  } catch (e) {
    res.status(502).json({ ok: false, error: e.message || 'Angel One connection test failed', message: e.message });
  }
});

app.delete('/api/admin/angel', auth, adminOnly, async (req, res) => {
  try {
    await req.db.collection('settings').deleteOne({ key: ANGEL_SETTINGS_KEY });
    setAngelConfig(null);
    angelConfigLoadedAt = Date.now();
    res.json({
      ok: true,
      message: 'Saved Angel One credentials removed. Using the public fallback feed.',
      readOnly: true,
      ...publicAngelConfig(getAngelConfig(), null),
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not remove Angel One settings' });
  }
});

/* --------------------------- 404 + error handler -------------------------- */

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// Express 5 forwards rejected async handlers here.
app.use((err, req, res, next) => {
  console.error('[api-error]', req.method, req.originalUrl, err);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: 'Internal server error' });
});

/* ------------------------------ start locally ----------------------------- */

// On Vercel (`VERCEL=1`) the default export is the serverless function handler
// and we must not call listen(). Local runs (`npm start` / `npm run dev`)
// connect to MongoDB first, then start the HTTP listener.
if (!process.env.VERCEL) {
  ready()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`AngelOne API running on http://localhost:${PORT} (MongoDB)`);
        warmAngel();
      });
    })
    .catch((e) => {
      console.error('\n[mongo] Could not connect to MongoDB:', e.message || e);
      console.error('[mongo] Local: start MongoDB and keep MONGODB_URI=mongodb://127.0.0.1:27017/angelone in server/.env');
      console.error('[mongo] Cloud: create a free MongoDB Atlas cluster and put its mongodb+srv:// URI in MONGODB_URI (server/.env or Vercel env vars)\n');
      process.exit(1);
    });
}

export default app;
