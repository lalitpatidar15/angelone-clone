import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Angel One SmartAPI - READ-ONLY market data client.
 *
 * This module is intentionally limited to *display* data:
 *   - session login (client code + PIN + TOTP) / token refresh
 *   - instrument master (scrip master) for symbol -> token mapping
 *   - market quotes (LTP / OHLC / FULL) for equities and indices
 *   - historical / intraday candles for charts
 *   - option chain (quotes + option Greeks) for the option chain screen
 *   - scrip search
 *
 * It does NOT contain any order / trade / position / holding / funds /
 * order-book / trade-book functionality. Placing orders, positions, order
 * history, trade history and statements are controlled by the admin panel and
 * the local server database only.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_URL = 'https://apiconnect.angelone.in';
const SCRIP_MASTER_URL =
  'https://margincalculator.angelbroking.com/OpenAPI_File/files/OpenAPIScripMaster.json';
// Local dev: cache next to the server. On Vercel the project folder is
// read-only, so the scrip master is cached in the writable /tmp directory
// (survives while the serverless instance stays warm).
const CACHE_DIR = process.env.VERCEL ? path.join(os.tmpdir(), 'angelone-cache') : path.join(__dirname, 'data');
const SCRIP_CACHE_FILE = path.join(CACHE_DIR, 'scrip-master.json');
const SCRIP_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const SESSION_TTL_MS = 6 * 60 * 60 * 1000;
const LOGIN_RETRY_MS = 15 * 1000;
const SCRIP_RETRY_MS = 60 * 1000;
const DEFAULT_TIMEOUT_MS = 15000;
const QUOTE_BATCH_SIZE = 50;

/* ------------------------------ endpoints ------------------------------- */
/* Only read-only market-data routes are listed here.                       */
const ROUTES = {
  LOGIN: '/rest/auth/angelbroking/user/v1/loginByPassword',
  GENERATE_TOKENS: '/rest/auth/angelbroking/jwt/v1/generateTokens',
  MARKET_QUOTE: '/rest/secure/angelbroking/market/v1/quote',
  CANDLE_DATA: '/rest/secure/angelbroking/historical/v1/getCandleData',
  SEARCH_SCRIP: '/rest/secure/angelbroking/order/v1/searchScrip',
  OPTION_GREEK: '/rest/secure/angelbroking/marketData/v1/optionGreek',
};

/* ------------------------------- config --------------------------------- */
// Hardcoded public SmartAPI key fallback (still overridable with env/admin).
const DEFAULT_ANGEL_API_KEY = 'SMgJpWWh';

function envAngelConfig() {
  return {
    apiKey: (process.env.ANGEL_API_KEY || DEFAULT_ANGEL_API_KEY).trim(),
    clientCode: (process.env.ANGEL_CLIENT_CODE || '').trim().toUpperCase(),
    password: (process.env.ANGEL_PASSWORD || process.env.ANGEL_PIN || '').trim(),
    totpSecret: (process.env.ANGEL_TOTP_SECRET || '').trim().replace(/\s+/g, ''),
    jwtToken: (process.env.ANGEL_JWT_TOKEN || '').trim(),
    refreshToken: (process.env.ANGEL_REFRESH_TOKEN || '').trim(),
    localIp: (process.env.ANGEL_CLIENT_LOCAL_IP || '127.0.0.1').trim(),
    publicIp: (process.env.ANGEL_CLIENT_PUBLIC_IP || '127.0.0.1').trim(),
    mac: (process.env.ANGEL_MAC_ADDRESS || '00:00:00:00:00:00').trim(),
  };
}

/** Normalize a config object coming from the admin panel / database. */
export function normalizeAngelConfig(input = {}) {
  const s = (v, fallback = '') => String(v ?? fallback).trim();
  return {
    apiKey: s(input.apiKey),
    clientCode: s(input.clientCode).toUpperCase(),
    password: s(input.password),
    totpSecret: s(input.totpSecret).replace(/\s+/g, ''),
    jwtToken: s(input.jwtToken),
    refreshToken: s(input.refreshToken),
    localIp: s(input.localIp, '127.0.0.1') || '127.0.0.1',
    publicIp: s(input.publicIp, '127.0.0.1') || '127.0.0.1',
    mac: s(input.mac, '00:00:00:00:00:00') || '00:00:00:00:00:00',
  };
}

/**
 * Credentials saved from the Admin -> Angel One connector (stored in MongoDB).
 * When set they take precedence over server/.env; empty stored fields fall back
 * to the environment variables.
 */
let runtimeConfig = null;

export function setAngelConfig(input) {
  const next = input ? normalizeAngelConfig(input) : null;
  const changed = JSON.stringify(runtimeConfig) !== JSON.stringify(next);
  runtimeConfig = next;
  if (changed) {
    // Credentials changed: drop any cached SmartAPI session and retry state.
    resetSession();
    lastLoginError = null;
    lastLoginFailAt = 0;
    scrip.error = null;
    scrip.failedAt = 0;
  }
}

export function getAngelConfig() {
  const env = envAngelConfig();
  if (!runtimeConfig) return env;
  const pick = (k) => {
    const v = runtimeConfig[k];
    return v !== undefined && v !== null && String(v).trim() !== '' ? String(v).trim() : env[k];
  };
  return {
    apiKey: pick('apiKey'),
    clientCode: pick('clientCode').toUpperCase(),
    password: pick('password'),
    totpSecret: pick('totpSecret').replace(/\s+/g, ''),
    jwtToken: pick('jwtToken'),
    refreshToken: pick('refreshToken'),
    localIp: pick('localIp') || '127.0.0.1',
    publicIp: pick('publicIp') || '127.0.0.1',
    mac: pick('mac') || '00:00:00:00:00:00',
  };
}

export function isAngelConfigured(cfg = getAngelConfig()) {
  if (!cfg.apiKey || !cfg.clientCode) return false;
  return !!(cfg.jwtToken || (cfg.password && cfg.totpSecret) || cfg.refreshToken);
}

/* ------------------------------ indices --------------------------------- */
/* Verified against Angel's OpenAPIScripMaster.json (AMXIDX segment).        */
const INDEX_DEFS = [
  {
    canonical: 'NIFTY',
    exchange: 'NSE',
    token: '99926000',
    tradingSymbol: 'Nifty 50',
    aliases: ['NIFTY', 'NIFTY 50', 'NIFTY50', 'NIFTY-50'],
  },
  {
    canonical: 'BANKNIFTY',
    exchange: 'NSE',
    token: '99926009',
    tradingSymbol: 'Nifty Bank',
    aliases: ['BANKNIFTY', 'BANK NIFTY', 'NIFTY BANK', 'NIFTYBANK'],
  },
  {
    canonical: 'FINNIFTY',
    exchange: 'NSE',
    token: '99926037',
    tradingSymbol: 'Nifty Fin Service',
    aliases: ['FINNIFTY', 'NIFTY FIN SERVICE', 'NIFTY FINANCIAL SERVICES'],
  },
  {
    canonical: 'SENSEX',
    exchange: 'BSE',
    token: '99919000',
    tradingSymbol: 'SENSEX',
    aliases: ['SENSEX', 'BSE SENSEX'],
  },
  {
    canonical: 'MIDCPNIFTY',
    exchange: 'NSE',
    token: '99926074',
    tradingSymbol: 'NIFTY MID SELECT',
    aliases: ['MIDCPNIFTY', 'NIFTY MID SELECT', 'NIFTY MIDCAP SELECT'],
  },
  {
    canonical: 'BANKEX',
    exchange: 'BSE',
    token: '99919012',
    tradingSymbol: 'BANKEX',
    aliases: ['BANKEX'],
  },
  {
    canonical: 'INDIAVIX',
    exchange: 'NSE',
    token: '99926017',
    tradingSymbol: 'India VIX',
    aliases: ['INDIAVIX', 'INDIA VIX'],
  },
];

const INDEX_BY_ALIAS = new Map();
const INDEX_BY_CANONICAL = new Map();
for (const def of INDEX_DEFS) {
  const entry = { ...def, kind: 'index', symbol: def.canonical };
  INDEX_BY_CANONICAL.set(def.canonical, entry);
  for (const alias of def.aliases) {
    INDEX_BY_ALIAS.set(alias.toUpperCase(), entry);
    INDEX_BY_ALIAS.set(alias.toUpperCase().replace(/\s+/g, ''), entry);
  }
}

const OPTION_UNDERLYINGS = {
  NIFTY: { exchange: 'NFO', name: 'NIFTY', index: 'NIFTY' },
  BANKNIFTY: { exchange: 'NFO', name: 'BANKNIFTY', index: 'BANKNIFTY' },
  FINNIFTY: { exchange: 'NFO', name: 'FINNIFTY', index: 'FINNIFTY' },
  MIDCPNIFTY: { exchange: 'NFO', name: 'MIDCPNIFTY', index: 'MIDCPNIFTY' },
  SENSEX: { exchange: 'BFO', name: 'SENSEX', index: 'SENSEX' },
  BANKEX: { exchange: 'BFO', name: 'BANKEX', index: 'BANKEX' },
};

const MONTHS = {
  JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5,
  JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11,
};

/* ------------------------------ utilities ------------------------------- */
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const numOrNull = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const round2 = (n) => Math.round(n * 100) / 100;
const round4 = (n) => Math.round(n * 10000) / 10000;

function pick(obj, keys) {
  for (const k of keys) {
    if (obj && obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
  }
  return undefined;
}

function base32Decode(input) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const cleaned = String(input || '').toUpperCase().replace(/[=\s-]/g, '');
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const ch of cleaned) {
    const idx = alphabet.indexOf(ch);
    if (idx === -1) throw new Error('Invalid base32 TOTP secret');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/** RFC 6238 TOTP (SHA-1, 30s step, 6 digits) - compatible with SmartAPI TOTP. */
export function generateTotp(secret, at = Date.now()) {
  const key = base32Decode(secret);
  let counter = Math.floor(at / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  buf.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    (hmac[offset + 1] << 16) |
    (hmac[offset + 2] << 8) |
    hmac[offset + 3];
  return String(code % 1000000).padStart(6, '0');
}

export function canonicalSymbol(input) {
  let s = String(input || '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (!s) return '';
  if (INDEX_BY_ALIAS.has(s)) return INDEX_BY_ALIAS.get(s).canonical;
  const compact = s.replace(/\s+/g, '');
  if (INDEX_BY_ALIAS.has(compact)) return INDEX_BY_ALIAS.get(compact).canonical;
  s = compact.replace(/\.(NS|BO)$/, '');
  s = s.replace(/-(EQ|BE)$/, '');
  return s;
}

/* --------------------------- session handling ---------------------------- */
const session = { jwt: '', refreshToken: '', feedToken: '', issuedAt: 0 };
let loginPromise = null;
let lastLoginError = null;
let lastLoginFailAt = 0;

function resetSession() {
  session.jwt = '';
  session.refreshToken = '';
  session.feedToken = '';
  session.issuedAt = 0;
}

function authHeaders(cfg) {
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-UserType': 'USER',
    'X-SourceID': 'WEB',
    'X-ClientLocalIP': cfg.localIp,
    'X-ClientPublicIP': cfg.publicIp,
    'X-MACAddress': cfg.mac,
    'X-PrivateKey': cfg.apiKey,
  };
}

async function rawSmartCall(pathname, { method = 'POST', body, token, timeout = DEFAULT_TIMEOUT_MS, cfg } = {}) {
  const config = cfg || getAngelConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const headers = authHeaders(config);
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${ROOT_URL}${pathname}`, {
      method,
      headers,
      body: method === 'GET' ? undefined : JSON.stringify(body || {}),
      signal: controller.signal,
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { ok: res.ok, status: res.status, json };
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('Angel One API request timed out');
    throw new Error(`Angel One API network error: ${e?.message || 'request failed'}`);
  } finally {
    clearTimeout(timer);
  }
}

async function loginWithPassword(cfg) {
  const totp = generateTotp(cfg.totpSecret);
  const { ok, status, json } = await rawSmartCall(ROUTES.LOGIN, {
    body: { clientcode: cfg.clientCode, password: cfg.password, totp },
    cfg,
  });
  if (!ok || !json || json.status === false || !json.data?.jwtToken) {
    throw new Error(json?.message || `Angel One login failed (HTTP ${status})`);
  }
  return {
    jwt: json.data.jwtToken,
    refreshToken: json.data.refreshToken || '',
    feedToken: json.data.feedToken || '',
  };
}

async function loginWithRefreshToken(cfg) {
  const { ok, status, json } = await rawSmartCall(ROUTES.GENERATE_TOKENS, {
    body: { refreshToken: cfg.refreshToken },
    cfg,
  });
  if (!ok || !json || json.status === false || !json.data?.jwtToken) {
    throw new Error(json?.message || `Angel One token refresh failed (HTTP ${status})`);
  }
  return {
    jwt: json.data.jwtToken,
    refreshToken: json.data.refreshToken || cfg.refreshToken,
    feedToken: json.data.feedToken || '',
  };
}

function ensureSession() {
  const cfg = getAngelConfig();
  if (!isAngelConfigured(cfg)) {
    return Promise.reject(
      new Error(
        'Angel One SmartAPI is not configured. Add credentials in Admin -> Angel One (or set ANGEL_API_KEY, ANGEL_CLIENT_CODE, ANGEL_PASSWORD and ANGEL_TOTP_SECRET in server/.env).',
      ),
    );
  }
  if (session.jwt && Date.now() - session.issuedAt < SESSION_TTL_MS) return Promise.resolve(session);
  if (loginPromise) return loginPromise;
  if (lastLoginError && Date.now() - lastLoginFailAt < LOGIN_RETRY_MS) {
    return Promise.reject(lastLoginError);
  }

  loginPromise = (async () => {
    try {
      let tokens = null;
      if (cfg.password && cfg.totpSecret) {
        try {
          tokens = await loginWithPassword(cfg);
        } catch (e) {
          if (cfg.refreshToken) tokens = await loginWithRefreshToken(cfg);
          else throw e;
        }
      } else if (cfg.refreshToken) {
        tokens = await loginWithRefreshToken(cfg);
      } else if (cfg.jwtToken) {
        // Static token supplied by the operator (short-lived; no refresh available).
        tokens = { jwt: cfg.jwtToken, refreshToken: '', feedToken: '' };
      } else {
        throw new Error('No Angel One credentials method available');
      }
      session.jwt = tokens.jwt;
      session.refreshToken = tokens.refreshToken;
      session.feedToken = tokens.feedToken;
      session.issuedAt = Date.now();
      lastLoginError = null;
      lastLoginFailAt = 0;
      return session;
    } catch (e) {
      resetSession();
      lastLoginError = e instanceof Error ? e : new Error(String(e));
      lastLoginFailAt = Date.now();
      throw lastLoginError;
    }
  })().finally(() => {
    loginPromise = null;
  });
  return loginPromise;
}

/**
 * Authenticated READ-ONLY SmartAPI call. Retries once after re-login when the
 * broker reports an expired/invalid session token.
 */
async function callSmart(pathname, body, { method = 'POST', retry = true, timeout = DEFAULT_TIMEOUT_MS } = {}) {
  const cfg = getAngelConfig();
  const s = await ensureSession();
  const { ok, status, json } = await rawSmartCall(pathname, {
    method,
    body,
    token: s.jwt,
    timeout,
    cfg,
  });
  const message = json?.message || `Angel One API request failed (HTTP ${status})`;
  const authError =
    status === 401 ||
    status === 403 ||
    /token|session|unauthori[sz]ed|access denied|invalid api key|api key/i.test(message);
  if (!ok || !json || json.status === false) {
    if (authError && retry) {
      resetSession();
      return callSmart(pathname, body, { method, retry: false, timeout });
    }
    throw new Error(message);
  }
  return json.data;
}

/* ---------------------------- scrip master ------------------------------- */
const scrip = {
  loaded: false,
  loading: null,
  equity: new Map(),
  /** key `${exchange}|${name}` -> Map(expiry -> Map(strike -> {ce, pe, lotsize})) */
  options: new Map(),
  /** key `${exchange}|${name}` -> Map(expiry -> epoch ms) */
  expiryTs: new Map(),
  loadedAt: 0,
  error: null,
  failedAt: 0,
};
const searchCache = new Map();
/** canon symbol -> timestamp of last failed SmartAPI search lookup (negative cache). */
const searchMissCache = new Map();
const SEARCH_MISS_TTL_MS = 30 * 60 * 1000;

function parseExpiryTs(exp) {
  const m = /^(\d{1,2})([A-Z]{3})(\d{4})$/.exec(String(exp || '').toUpperCase());
  if (!m || MONTHS[m[2]] === undefined) return 0;
  return Date.UTC(Number(m[3]), MONTHS[m[2]], Number(m[1]));
}

function parseScripMaster(raw) {
  const arr = JSON.parse(raw);
  if (!Array.isArray(arr)) throw new Error('Unexpected scrip master format');

  const equity = new Map();
  const options = new Map();
  const expiryTs = new Map();
  const wantedOptionKeys = new Set(
    Object.values(OPTION_UNDERLYINGS).map((u) => `${u.exchange}|${u.name}`),
  );

  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    const seg = item.exch_seg;

    if (seg === 'NSE' && typeof item.symbol === 'string' && item.symbol.endsWith('-EQ')) {
      const display = item.symbol.slice(0, -3).toUpperCase();
      if (display && !equity.has(display)) {
        equity.set(display, {
          exchange: 'NSE',
          token: String(item.token),
          tradingSymbol: item.symbol,
          lotSize: num(item.lotsize) || 1,
        });
      }
      continue;
    }

    if (item.instrumenttype === 'OPTIDX' && (seg === 'NFO' || seg === 'BFO')) {
      const key = `${seg}|${item.name}`;
      if (!wantedOptionKeys.has(key)) continue;
      const sym = String(item.symbol || '');
      const side = /CE$/.test(sym) ? 'ce' : /PE$/.test(sym) ? 'pe' : null;
      if (!side) continue;
      const strike = Math.round((num(item.strike) / 100) * 100) / 100;
      const exp = String(item.expiry || '').toUpperCase();
      if (!Number.isFinite(strike) || strike <= 0 || !exp) continue;

      let byExpiry = options.get(key);
      if (!byExpiry) {
        byExpiry = new Map();
        options.set(key, byExpiry);
      }
      let byStrike = byExpiry.get(exp);
      if (!byStrike) {
        byStrike = new Map();
        byExpiry.set(exp, byStrike);
      }
      let row = byStrike.get(strike);
      if (!row) {
        row = { ce: null, pe: null, lotsize: num(item.lotsize) || 0 };
        byStrike.set(strike, row);
      }
      row[side] = { token: String(item.token), symbol: sym };
      if (!row.lotsize) row.lotsize = num(item.lotsize) || 0;

      let tsMap = expiryTs.get(key);
      if (!tsMap) {
        tsMap = new Map();
        expiryTs.set(key, tsMap);
      }
      if (!tsMap.has(exp)) tsMap.set(exp, parseExpiryTs(exp));
    }
  }

  scrip.equity = equity;
  scrip.options = options;
  scrip.expiryTs = expiryTs;
}

async function ensureScripMaster() {
  // Without Angel credentials nothing in this module can succeed. Fail fast so
  // callers immediately fall back to Yahoo/Groww instead of attempting to
  // download the ~40 MB scrip master (which times out serverless functions).
  if (!isAngelConfigured()) {
    throw new Error('Angel One SmartAPI is not configured on the server');
  }
  if (scrip.loaded) return;
  if (scrip.loading) return scrip.loading;
  if (scrip.error && Date.now() - scrip.failedAt < SCRIP_RETRY_MS) throw new Error(scrip.error);
  // Verify the SmartAPI session BEFORE downloading the ~40 MB scrip master so
  // wrong credentials fail fast and the server falls back to Yahoo/Groww.
  await ensureSession();

  scrip.loading = (async () => {
    let raw = null;

    // 1) Fresh local cache
    try {
      const st = fs.statSync(SCRIP_CACHE_FILE);
      if (Date.now() - st.mtimeMs < SCRIP_CACHE_TTL_MS) {
        raw = fs.readFileSync(SCRIP_CACHE_FILE, 'utf8');
      }
    } catch {
      // no cache yet
    }

    // 2) Download from Angel One (the file is ~40 MB, cached for 24h)
    if (!raw) {
      try {
        const res = await fetch(SCRIP_MASTER_URL, {
          signal: AbortSignal.timeout(90000),
          headers: { Accept: 'application/json', 'User-Agent': 'AngelOneClone/1.0' },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        raw = await res.text();
        try {
          fs.mkdirSync(path.dirname(SCRIP_CACHE_FILE), { recursive: true });
          fs.writeFileSync(SCRIP_CACHE_FILE, raw);
        } catch (e) {
          console.warn('[angel-one] could not cache scrip master:', e.message);
        }
      } catch (e) {
        // stale cache fallback
        try {
          raw = fs.readFileSync(SCRIP_CACHE_FILE, 'utf8');
        } catch {
          throw new Error(`Could not download Angel One scrip master: ${e.message}`);
        }
      }
    }

    parseScripMaster(raw);
    scrip.loaded = true;
    scrip.loadedAt = Date.now();
    scrip.error = null;
  })()
    .catch((e) => {
      scrip.error = e instanceof Error ? e.message : String(e);
      scrip.failedAt = Date.now();
      throw new Error(scrip.error);
    })
    .finally(() => {
      scrip.loading = null;
    });

  return scrip.loading;
}

/* ------------------------------ instruments ------------------------------ */
async function searchScripRaw(exchange, query) {
  const data = await callSmart(
    ROUTES.SEARCH_SCRIP,
    {
      exchange: String(exchange || 'NSE').toUpperCase(),
      searchscrip: String(query || '').trim(),
    },
    { timeout: 6000 },
  );
  return Array.isArray(data) ? data : [];
}

async function resolveInstrument(inputSymbol) {
  const raw = String(inputSymbol || '').trim();
  if (!raw) return null;
  const canon = canonicalSymbol(raw);
  if (!canon) return null;

  const idx = INDEX_BY_CANONICAL.get(canon);
  if (idx) {
    return {
      symbol: idx.canonical,
      exchange: idx.exchange,
      token: idx.token,
      tradingSymbol: idx.tradingSymbol,
      lotSize: 1,
      kind: 'index',
    };
  }

  const cached = searchCache.get(canon);
  if (cached) return cached;

  const hit = scrip.equity.get(canon);
  if (hit) {
    return {
      symbol: canon,
      exchange: hit.exchange,
      token: hit.token,
      tradingSymbol: hit.tradingSymbol,
      lotSize: hit.lotSize || 1,
      kind: 'equity',
    };
  }

  // Symbol not present in the NSE equity map: fall back to SmartAPI search.
  // Remember misses for a while so every poll doesn't re-query delisted /
  // unknown symbols (keeps live quote polling fast).
  const missedAt = searchMissCache.get(canon);
  if (missedAt && Date.now() - missedAt < SEARCH_MISS_TTL_MS) return null;
  try {
    const rows = await searchScripRaw('NSE', canon);
    const exact = rows.find((r) => String(r.tradingsymbol || '').toUpperCase() === `${canon}-EQ`);
    const match = exact || rows.find((r) => String(r.tradingsymbol || '').toUpperCase().startsWith(canon)) || rows[0];
    if (match?.symboltoken) {
      const out = {
        symbol: canon,
        exchange: match.exchange || 'NSE',
        token: String(match.symboltoken),
        tradingSymbol: match.tradingsymbol || canon,
        lotSize: num(match.lotsize) || 1,
        kind: 'equity',
      };
      searchCache.set(canon, out);
      searchMissCache.delete(canon);
      return out;
    }
  } catch {
    // ignore lookup failure - caller reports the symbol as unfetched
  }
  searchMissCache.set(canon, Date.now());
  return null;
}

/* -------------------------------- quotes --------------------------------- */
function normalizeQuote(item, inst) {
  const ltp = num(item.ltp);
  const close = num(item.close);
  const change =
    item.netChange !== undefined && item.netChange !== null ? num(item.netChange) : ltp - close;
  const pct =
    item.percentChange !== undefined && item.percentChange !== null
      ? num(item.percentChange)
      : close
      ? (change / close) * 100
      : 0;

  const depthRaw = item.depth || {};
  const mapDepthLevel = (l) => ({
    price: num(l?.price),
    qty: num(l?.quantity ?? l?.qty),
    orders: num(l?.orders),
  });
  const buyDepth = Array.isArray(depthRaw.buy)
    ? depthRaw.buy.slice(0, 5).map(mapDepthLevel).filter((l) => l.price > 0 || l.qty > 0)
    : [];
  const sellDepth = Array.isArray(depthRaw.sell)
    ? depthRaw.sell.slice(0, 5).map(mapDepthLevel).filter((l) => l.price > 0 || l.qty > 0)
    : [];

  return {
    symbol: inst?.symbol || canonicalSymbol(item.tradingSymbol),
    exchange: item.exchange || inst?.exchange || '',
    token: String(item.symbolToken ?? inst?.token ?? ''),
    tradingSymbol: item.tradingSymbol || inst?.tradingSymbol || '',
    ltp,
    open: num(item.open),
    high: num(item.high),
    low: num(item.low),
    close,
    change: round2(change),
    change_pct: round2(pct),
    volume: num(item.tradeVolume),
    oi: num(item.opnInterest),
    high52: numOrNull(item.fiftyTwoWeekHigh),
    low52: numOrNull(item.fiftyTwoWeekLow),
    upperCircuit: numOrNull(pick(item, ['upperCircuit', 'upperCircuitLimit', 'upper_circuit'])),
    lowerCircuit: numOrNull(pick(item, ['lowerCircuit', 'lowerCircuitLimit', 'lower_circuit'])),
    vwap: numOrNull(pick(item, ['avgPrice', 'vwap', 'averagePrice', 'avgTradedPrice'])),
    depth: buyDepth.length || sellDepth.length ? { buy: buyDepth, sell: sellDepth } : null,
    exchTradeTime: item.exchTradeTime || null,
    source: 'angel_one',
    ts: new Date().toISOString(),
  };
}

async function fetchQuotesByTokens(exchange, tokens) {
  const out = new Map();
  const unique = [...new Set(tokens.map(String))];
  for (let i = 0; i < unique.length; i += QUOTE_BATCH_SIZE) {
    const chunk = unique.slice(i, i + QUOTE_BATCH_SIZE);
    const data = await callSmart(
      ROUTES.MARKET_QUOTE,
      {
        mode: 'FULL',
        exchangeTokens: { [exchange]: chunk },
      },
      { timeout: 8000 },
    );
    for (const item of data?.fetched || []) {
      out.set(String(item.symbolToken), normalizeQuote(item, null));
    }
  }
  return out;
}

/**
 * Fetch live quotes for a list of display symbols (NSE equities / indices).
 * Returns `{ quotes: { SYMBOL: quote }, unfetched: [symbols] }`.
 */
/**
 * Wait briefly for the (large) scrip master to load. On a cold serverless
 * instance the download can take far longer than the mobile request budget, so
 * we don't block the whole quote request: callers fail fast to the public
 * Yahoo fallback and the scrip master keeps loading in the background for the
 * next poll.
 */
async function waitForScripMaster(maxWaitMs) {
  if (scrip.loaded) return;
  let timer = null;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(false), maxWaitMs);
  });
  try {
    const ok = await Promise.race([ensureScripMaster().then(() => true), timeout]);
    if (!ok && !scrip.loaded) {
      throw new Error('Angel One scrip master is still loading in the background');
    }
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function getLiveQuotes(symbols) {
  const requested = [
    ...new Set((Array.isArray(symbols) ? symbols : []).map(canonicalSymbol).filter(Boolean)),
  ];
  if (!requested.length) return { quotes: {}, unfetched: [] };

  // Index quotes use fixed tokens and don't need the equity scrip master.
  if (requested.some((s) => !INDEX_BY_CANONICAL.has(s))) {
    await waitForScripMaster(5000);
  }

  const resolved = [];
  const unfetched = new Set();
  for (const s of requested) {
    const inst = await resolveInstrument(s);
    if (inst) resolved.push(inst);
    else unfetched.add(s);
  }

  const byExchange = new Map();
  for (const inst of resolved) {
    if (!byExchange.has(inst.exchange)) byExchange.set(inst.exchange, []);
    byExchange.get(inst.exchange).push(inst);
  }

  const quotes = {};
  for (const [exchange, list] of byExchange) {
    for (let i = 0; i < list.length; i += QUOTE_BATCH_SIZE) {
      const chunk = list.slice(i, i + QUOTE_BATCH_SIZE);
      const data = await callSmart(
        ROUTES.MARKET_QUOTE,
        {
          mode: 'FULL',
          exchangeTokens: { [exchange]: chunk.map((x) => x.token) },
        },
        { timeout: 8000 },
      );
      const byToken = new Map(
        (data?.fetched || []).map((item) => [String(item.symbolToken), item]),
      );
      for (const inst of chunk) {
        const item = byToken.get(String(inst.token));
        if (item) quotes[inst.symbol] = normalizeQuote(item, inst);
        else unfetched.add(inst.symbol);
      }
    }
  }

  // Only return quotes for the requested canonical symbols
  const out = {};
  for (const s of requested) if (quotes[s]) out[s] = quotes[s];
  return { quotes: out, unfetched: [...unfetched] };
}

export async function getLiveQuote(symbol) {
  const key = canonicalSymbol(symbol);
  const { quotes, unfetched } = await getLiveQuotes([key]);
  if (!quotes[key]) {
    throw new Error(`No live quote available for ${symbol}${unfetched.length ? ' (unfetched)' : ''}`);
  }
  return quotes[key];
}

export async function getLiveIndices() {
  const defs = [
    ['NIFTY', 'NIFTY 50'],
    ['SENSEX', 'SENSEX'],
    ['BANKNIFTY', 'BANK NIFTY'],
    ['FINNIFTY', 'FINNIFTY'],
  ];
  const { quotes } = await getLiveQuotes(defs.map(([k]) => k));
  const out = [];
  for (const [key, name] of defs) {
    const q = quotes[key];
    if (!q) continue;
    out.push({
      name,
      key,
      value: q.ltp,
      change: q.change,
      change_pct: q.change_pct,
      source: 'angel_one',
    });
  }
  if (!out.length) throw new Error('No live indices were returned by Angel One');
  return out;
}

/* -------------------------------- candles -------------------------------- */
const IST_OFFSET_MS = 330 * 60 * 1000;

function istParts(date) {
  const d = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    y: d.getUTCFullYear(),
    m: d.getUTCMonth() + 1,
    d: d.getUTCDate(),
    hh: d.getUTCHours(),
    mm: d.getUTCMinutes(),
    dow: d.getUTCDay(),
  };
}

function istToUtc(y, m, d, hh, mm) {
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - IST_OFFSET_MS);
}

function fmtIST(date) {
  const p = istParts(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${p.y}-${pad(p.m)}-${pad(p.d)} ${pad(p.hh)}:${pad(p.mm)}`;
}

function candleRangeSpec(range) {
  const now = new Date();
  if (range === '1D') {
    let day = istParts(now);
    const minutesNow = day.hh * 60 + day.mm;
    const isWeekend = day.dow === 0 || day.dow === 6;
    if (isWeekend || minutesNow < 9 * 60 + 15) {
      // Pre-market or weekend: show the previous weekday's session
      for (let back = 1; back <= 5; back++) {
        const prev = istParts(new Date(now.getTime() - back * 86400000));
        if (prev.dow !== 0 && prev.dow !== 6) {
          day = prev;
          break;
        }
      }
      return {
        interval: 'FIVE_MINUTE',
        from: istToUtc(day.y, day.m, day.d, 9, 15),
        to: istToUtc(day.y, day.m, day.d, 15, 30),
      };
    }
    return {
      interval: 'FIVE_MINUTE',
      from: istToUtc(day.y, day.m, day.d, 9, 15),
      to: now,
    };
  }
  const days = { '1W': 7, '1M': 30, '3M': 90, '1Y': 365, '3Y': 1095, '5Y': 1825, ALL: 7300 }[range] || 1;
  const interval = range === '1W' ? 'FIFTEEN_MINUTE' : range === '1M' ? 'ONE_HOUR' : 'ONE_DAY';
  return { interval, from: new Date(now.getTime() - days * 86400000), to: now };
}

export async function getLiveCandles(symbolInput, rangeInput = '1D') {
  const range = ['1D', '1W', '1M', '3M', '1Y', '3Y', '5Y', 'ALL'].includes(String(rangeInput).toUpperCase())
    ? String(rangeInput).toUpperCase()
    : '1D';

  await ensureScripMaster();
  const inst = await resolveInstrument(symbolInput);
  if (!inst) throw new Error(`Unknown symbol: ${symbolInput}`);

  const load = async (spec) => {
    const data = await callSmart(
      ROUTES.CANDLE_DATA,
      {
        exchange: inst.exchange,
        symboltoken: inst.token,
        interval: spec.interval,
        fromdate: fmtIST(spec.from),
        todate: fmtIST(spec.to),
      },
      { timeout: 10000 },
    );
    return (Array.isArray(data) ? data : [])
      .map((row) => ({
        t: row[0] ? new Date(row[0]).getTime() : 0,
        o: num(row[1]),
        h: num(row[2]),
        l: num(row[3]),
        c: num(row[4]),
        v: num(row[5]),
      }))
      .filter((c) => c.c > 0 && c.o > 0);
  };

  // Some accounts allow daily history for only a shorter window. Try the
  // requested range first and fall back gracefully so long range charts still
  // work with real (shorter) history.
  const fallbacks =
    range === 'ALL'
      ? ['ALL', '5Y', '1Y']
      : range === '5Y' || range === '3Y'
      ? [range, '1Y']
      : [range];
  let spec = candleRangeSpec(range);
  let candles = [];
  let lastError = null;
  for (const r of fallbacks) {
    spec = candleRangeSpec(r);
    try {
      candles = await load(spec);
      if (candles.length) break;
      lastError = new Error(`No candle data returned by Angel One for ${symbolInput} (${r})`);
    } catch (e) {
      lastError = e;
    }
  }
  if (!candles.length) {
    throw lastError || new Error(`No candle data returned by Angel One for ${symbolInput} (${range})`);
  }

  return {
    symbol: inst.symbol,
    exchange: inst.exchange,
    token: inst.token,
    range,
    interval: spec.interval,
    candles,
    source: 'angel_one',
    ts: new Date().toISOString(),
  };
}

/* ------------------------------ option chain ----------------------------- */
async function fetchOptionGreeks(name, expiry) {
  const map = new Map();
  let data;
  try {
    data = await callSmart(ROUTES.OPTION_GREEK, { name, expirydate: expiry });
  } catch {
    return map; // Greeks are optional - quotes still render without them
  }
  const rows = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
  for (const r of rows) {
    const strikeRaw = num(pick(r, ['strikePrice', 'strike_price', 'strike', 'strikeprice']));
    const strike = Math.round(strikeRaw * 100) / 100;
    const t = String(
      pick(r, ['optionType', 'option_type', 'opt_type', 'optiontype']) || '',
    ).toUpperCase();
    const side = t === 'CE' || t === 'CALL' || t.startsWith('C') ? 'ce' : t === 'PE' || t === 'PUT' || t.startsWith('P') ? 'pe' : null;
    if (!Number.isFinite(strike) || strike <= 0 || !side) continue;
    map.set(`${strike}|${side}`, {
      iv: numOrNull(pick(r, ['impliedVolatility', 'implied_volatility', 'iv'])),
      delta: numOrNull(pick(r, ['delta'])),
      gamma: numOrNull(pick(r, ['gamma'])),
      theta: numOrNull(pick(r, ['theta'])),
      vega: numOrNull(pick(r, ['vega'])),
      oi: numOrNull(pick(r, ['openInterest', 'open_interest', 'oi'])),
      volume: numOrNull(pick(r, ['tradeVolume', 'trade_volume', 'volume'])),
    });
  }
  return map;
}

/**
 * Live index option chain built from the Angel One scrip master + market quotes
 * (+ option Greeks when available). Read-only; meant for display.
 */
export async function getLiveOptionChain(symbolInput, expiryInput) {
  const sym = canonicalSymbol(symbolInput);
  const und = OPTION_UNDERLYINGS[sym];
  if (!und) throw new Error(`Option chain is not available for ${symbolInput}`);

  await ensureScripMaster();
  const key = `${und.exchange}|${und.name}`;
  const byExpiry = scrip.options.get(key);
  const tsMap = scrip.expiryTs.get(key);
  if (!byExpiry || !byExpiry.size) throw new Error(`No option contracts found for ${sym}`);

  const now = Date.now();
  const allExpiries = [...byExpiry.keys()].sort(
    (a, b) => (tsMap?.get(a) || 0) - (tsMap?.get(b) || 0),
  );
  const future = allExpiries.filter((e) => (tsMap?.get(e) || 0) + 86400000 >= now);
  const expiriesSorted = future.length ? future : allExpiries;

  const wantedExpiry = String(expiryInput || '').trim().toUpperCase();
  const expiry = byExpiry.has(wantedExpiry) ? wantedExpiry : expiriesSorted[0];
  const byStrike = byExpiry.get(expiry);
  const strikes = [...byStrike.keys()].sort((a, b) => a - b);
  if (!strikes.length) throw new Error(`No strikes found for ${sym} ${expiry}`);

  const { quotes: spotQuotes } = await getLiveQuotes([sym]);
  const spotQ = spotQuotes[sym];
  if (!spotQ || !spotQ.ltp) throw new Error(`Could not fetch the spot price for ${sym}`);
  const spot = spotQ.ltp;

  let atmIdx = 0;
  let bestDiff = Infinity;
  strikes.forEach((s, i) => {
    const diff = Math.abs(s - spot);
    if (diff < bestDiff) {
      bestDiff = diff;
      atmIdx = i;
    }
  });
  const atmStrike = strikes[atmIdx];
  const picked = strikes.slice(Math.max(0, atmIdx - 4), Math.min(strikes.length, atmIdx + 5));

  const tokens = [];
  for (const s of picked) {
    const row = byStrike.get(s);
    if (row?.ce) tokens.push(row.ce.token);
    if (row?.pe) tokens.push(row.pe.token);
  }
  const [quoteMap, greeksMap] = await Promise.all([
    fetchQuotesByTokens(und.exchange, tokens),
    fetchOptionGreeks(und.name, expiry),
  ]);

  const rows = picked.map((strike) => {
    const row = byStrike.get(strike) || {};
    const buildLeg = (side) => {
      const contract = row[side];
      const q = contract ? quoteMap.get(String(contract.token)) : null;
      const g = greeksMap.get(`${strike}|${side}`);
      return {
        token: contract?.token || '',
        tradingSymbol: contract?.symbol || '',
        ltp: q?.ltp ?? 0,
        change: q?.change ?? 0,
        changePct: q?.change_pct ?? 0,
        oi: q?.oi ?? g?.oi ?? 0,
        volume: q?.volume ?? g?.volume ?? 0,
        iv: g?.iv ?? null,
        delta: g?.delta ?? null,
        gamma: g?.gamma ?? null,
        theta: g?.theta ?? null,
        vega: g?.vega ?? null,
      };
    };
    return { strike, ce: buildLeg('ce'), pe: buildLeg('pe') };
  });

  return {
    source: 'angel_one',
    symbol: sym,
    exchange: und.exchange,
    expiry,
    expiries: expiriesSorted.slice(0, 10),
    lot: byStrike.get(atmStrike)?.lotsize || 0,
    atmStrike,
    spot,
    spotChange: spotQ.change,
    spotChangePct: spotQ.change_pct,
    rows,
    greeksAvailable: greeksMap.size > 0,
    ts: new Date().toISOString(),
  };
}

/* --------------------------------- search -------------------------------- */
export async function searchAngelScrip(queryInput, exchangeInput = 'NSE') {
  const q = String(queryInput || '').trim();
  if (!q) return [];
  const rows = await searchScripRaw(exchangeInput, q);
  return rows.slice(0, 20).map((item) => ({
    symbol: String(item.tradingsymbol || '').replace(/-(EQ|BE)$/i, ''),
    tradingSymbol: item.tradingsymbol || '',
    token: String(item.symboltoken || ''),
    exchange: item.exchange || exchangeInput,
    name: item.name || '',
    instrumentType: item.instrumenttype || '',
    lotSize: num(item.lotsize) || 0,
  }));
}

/* --------------------------------- status -------------------------------- */
export async function getAngelStatus() {
  const cfg = getAngelConfig();
  const configured = isAngelConfigured(cfg);
  const base = {
    source: 'angel_one',
    readOnly: true,
    configured,
    scripMasterLoaded: scrip.loaded,
    scripMasterError: scrip.error,
  };
  if (!configured) {
    return {
      ...base,
      connected: false,
      message:
        'Angel One SmartAPI is not configured. Add credentials in Admin -> Angel One (or set ANGEL_API_KEY, ANGEL_CLIENT_CODE, ANGEL_PASSWORD and ANGEL_TOTP_SECRET in server/.env).',
    };
  }
  try {
    await ensureSession();
    return {
      ...base,
      connected: true,
      sessionAt: session.issuedAt ? new Date(session.issuedAt).toISOString() : null,
    };
  } catch (e) {
    return { ...base, connected: false, message: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Validate Angel One credentials by performing a read-only SmartAPI login
 * (and token check). Used by the admin connector "Test connection" button.
 * Never mutates the live session/config.
 */
export async function verifyAngelCredentials(input) {
  const env = envAngelConfig();
  const incoming = input ? normalizeAngelConfig(input) : normalizeAngelConfig();
  const cfg = {
    apiKey: incoming.apiKey || env.apiKey,
    clientCode: (incoming.clientCode || env.clientCode).toUpperCase(),
    password: incoming.password || env.password,
    totpSecret: (incoming.totpSecret || env.totpSecret).replace(/\s+/g, ''),
    jwtToken: incoming.jwtToken || env.jwtToken,
    refreshToken: incoming.refreshToken || env.refreshToken,
    localIp: incoming.localIp || env.localIp || '127.0.0.1',
    publicIp: incoming.publicIp || env.publicIp || '127.0.0.1',
    mac: incoming.mac || env.mac || '00:00:00:00:00:00',
  };
  if (!cfg.apiKey || !cfg.clientCode) {
    return { ok: false, message: 'Angel One API key and Client Code are required.' };
  }
  if (!(cfg.jwtToken || (cfg.password && cfg.totpSecret) || cfg.refreshToken)) {
    return {
      ok: false,
      message: 'Enter your Angel One PIN/password + TOTP secret, or a refresh token / JWT token.',
    };
  }
  try {
    if (cfg.password && cfg.totpSecret) {
      await loginWithPassword(cfg);
    } else if (cfg.refreshToken) {
      await loginWithRefreshToken(cfg);
    } else {
      const { ok, status, json } = await rawSmartCall(ROUTES.SEARCH_SCRIP, {
        method: 'POST',
        body: { exchange: 'NSE', symbol: 'RELIANCE' },
        token: cfg.jwtToken,
        cfg,
      });
      if (!ok || !json || json.status === false) {
        throw new Error(json?.message || `Angel One token check failed (HTTP ${status})`);
      }
    }
    return {
      ok: true,
      message: 'Angel One SmartAPI login successful. Live market data will use Angel One.',
    };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Best-effort background warm-up: logs in and loads the scrip master so the
 * first mobile request is fast. Never throws.
 */
export function warmAngel() {
  const cfg = getAngelConfig();
  if (!isAngelConfigured(cfg)) {
    console.log(
      '[angel-one] not configured - using public Yahoo/Groww fallback feeds. Add ANGEL_API_KEY / ANGEL_CLIENT_CODE / ANGEL_PASSWORD / ANGEL_TOTP_SECRET to server/.env to use SmartAPI.',
    );
    return;
  }
  ensureSession()
    .then(() => {
      console.log('[angel-one] session ready (read-only market data)');
      return ensureScripMaster();
    })
    .then(() => {
      console.log(
        `[angel-one] scrip master ready: ${scrip.equity.size} NSE equities, option chains loaded`,
      );
    })
    .catch((e) => {
      console.warn('[angel-one] warm-up warning:', e?.message || e);
    });
}
