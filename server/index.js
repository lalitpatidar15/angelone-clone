import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuid } from 'uuid';
import db from './db.js';
import './seed.js';
import { fetchYahooQuote } from './marketData.js';
import {
  getLiveQuote,
  getLiveQuotes,
  getLiveIndices,
  getLiveCandles,
  getLiveOptionChain,
  searchAngelScrip,
  getAngelStatus,
  warmAngel,
} from './angelOne.js';

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'angelone-demo-secret-change-me';

app.use(cors());
app.use(express.json());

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

function getInstrument(id) {
  return db.prepare('SELECT * FROM instruments WHERE id = ?').get(id);
}

function getUser(id) {
  return db.prepare('SELECT id, name, email, phone, client_id, role, status, funds_available, funds_used, created_at FROM users WHERE id = ?').get(id);
}

function computePositionPnl(pos, ltp) {
  const diff = pos.side === 'LONG' ? (ltp - pos.avg_price) : (pos.avg_price - ltp);
  return diff * pos.qty;
}

// ---------- Auth ----------
app.post('/api/auth/login', (req, res) => {
  const { client_id, password } = req.body || {};
  if (!client_id || !password) return res.status(400).json({ error: 'client_id and password required' });
  const user = db.prepare('SELECT * FROM users WHERE client_id = ?').get(String(client_id).toUpperCase());
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  if (user.status !== 'active') return res.status(403).json({ error: 'Account is blocked' });
  if (!bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ error: 'Invalid credentials' });
  const token = sign(user);
  const safe = getUser(user.id);
  res.json({ token, user: safe });
});

app.get('/api/me', auth, (req, res) => {
  const user = getUser(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

// ---------- Market / Instruments ----------
app.get('/api/instruments', auth, (req, res) => {
  const q = (req.query.q || '').toString().trim().toUpperCase();
  let rows;
  if (q) {
    rows = db.prepare(`SELECT * FROM instruments WHERE symbol LIKE ? OR name LIKE ? ORDER BY symbol LIMIT 50`).all(`%${q}%`, `%${q}%`);
  } else {
    rows = db.prepare('SELECT * FROM instruments ORDER BY symbol').all();
  }
  res.json({ instruments: rows });
});

app.get('/api/instruments/:id', auth, (req, res) => {
  const row = getInstrument(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json({ instrument: row });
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
  const fallback = [
    { name: 'NIFTY 50', value: 22456.80, change: 142.35, change_pct: 0.64 },
    { name: 'SENSEX', value: 73961.45, change: 482.10, change_pct: 0.66 },
    { name: 'BANK NIFTY', value: 48210.30, change: 310.55, change_pct: 0.65 },
    { name: 'FINNIFTY', value: 21452.10, change: -52.40, change_pct: -0.24 },
  ];
  try {
    const indices = await getLiveIndices();
    return res.json({ indices, source: 'angel_one' });
  } catch (e) {
    return res.json({ indices: fallback, source: 'demo', liveError: e.message });
  }
});

// ---------- Live market data (Angel One SmartAPI - READ ONLY) ----------
// Display-only endpoints used by the mobile app. They are public so the app can
// show live prices without putting broker credentials on the device.
// Trading, positions, order/trade history and statements are NOT proxied from
// Angel One - those stay fully controlled by the admin panel + local database.
app.get('/api/market/live/status', async (req, res) => {
  try {
    res.json(await getAngelStatus());
  } catch (e) {
    res.json({ source: 'angel_one', configured: false, connected: false, message: e.message });
  }
});

app.get('/api/market/live/quotes', async (req, res) => {
  const symbols = String(req.query.symbols || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 150);
  if (!symbols.length) return res.status(400).json({ error: 'symbols query param is required (comma separated)' });
  try {
    const { quotes, unfetched } = await getLiveQuotes(symbols);
    res.json({ source: 'angel_one', readOnly: true, quotes, unfetched, ts: new Date().toISOString() });
  } catch (e) {
    res.status(502).json({ source: 'angel_one', error: e.message || 'Live quotes unavailable', quotes: {} });
  }
});

app.get('/api/market/live/quote', async (req, res) => {
  const symbol = String(req.query.symbol || '').trim();
  if (!symbol) return res.status(400).json({ error: 'symbol is required' });
  try {
    const quote = await getLiveQuote(symbol);
    res.json({ source: 'angel_one', readOnly: true, quote });
  } catch (e) {
    res.status(502).json({ source: 'angel_one', error: e.message || 'Live quote unavailable' });
  }
});

app.get('/api/market/live/indices', async (req, res) => {
  try {
    const indices = await getLiveIndices();
    res.json({ source: 'angel_one', readOnly: true, indices });
  } catch (e) {
    res.status(502).json({ source: 'angel_one', error: e.message || 'Live indices unavailable', indices: [] });
  }
});

app.get('/api/market/live/candles', async (req, res) => {
  const symbol = String(req.query.symbol || '').trim();
  const range = String(req.query.range || '1D').trim().toUpperCase();
  if (!symbol) return res.status(400).json({ error: 'symbol is required' });
  try {
    const data = await getLiveCandles(symbol, range);
    res.json({ source: 'angel_one', readOnly: true, ...data });
  } catch (e) {
    res.status(502).json({ source: 'angel_one', error: e.message || 'Live candles unavailable' });
  }
});

app.get('/api/market/live/option-chain', async (req, res) => {
  const symbol = String(req.query.symbol || '').trim();
  const expiry = req.query.expiry ? String(req.query.expiry).trim() : undefined;
  if (!symbol) return res.status(400).json({ error: 'symbol is required' });
  try {
    const data = await getLiveOptionChain(symbol, expiry);
    res.json({ source: 'angel_one', readOnly: true, ...data });
  } catch (e) {
    res.status(502).json({ source: 'angel_one', error: e.message || 'Live option chain unavailable' });
  }
});

app.get('/api/market/live/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'q is required' });
  try {
    const results = await searchAngelScrip(q, req.query.exchange || 'NSE');
    res.json({ source: 'angel_one', readOnly: true, results });
  } catch (e) {
    res.status(502).json({ source: 'angel_one', error: e.message || 'Search unavailable' });
  }
});

// ---------- Watchlist ----------
app.get('/api/watchlist', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT w.id as watch_id, w.sort_order, i.*
    FROM watchlist w JOIN instruments i ON i.id = w.instrument_id
    WHERE w.user_id = ? ORDER BY w.sort_order ASC
  `).all(req.user.id);
  res.json({ watchlist: rows });
});

app.post('/api/watchlist', auth, (req, res) => {
  const { instrument_id } = req.body || {};
  if (!instrument_id) return res.status(400).json({ error: 'instrument_id required' });
  const inst = getInstrument(instrument_id);
  if (!inst) return res.status(404).json({ error: 'Instrument not found' });
  try {
    const max = db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM watchlist WHERE user_id = ?').get(req.user.id).m;
    const id = uuid();
    db.prepare('INSERT INTO watchlist (id, user_id, instrument_id, sort_order) VALUES (?, ?, ?, ?)').run(id, req.user.id, instrument_id, max + 1);
    res.json({ ok: true, id });
  } catch (e) {
    return res.status(400).json({ error: 'Already in watchlist' });
  }
});

app.delete('/api/watchlist/:instrumentId', auth, (req, res) => {
  db.prepare('DELETE FROM watchlist WHERE user_id = ? AND instrument_id = ?').run(req.user.id, req.params.instrumentId);
  res.json({ ok: true });
});

// ---------- Funds / Portfolio summary ----------
app.get('/api/funds', auth, (req, res) => {
  const user = db.prepare('SELECT funds_available, funds_used FROM users WHERE id = ?').get(req.user.id);
  res.json({ funds: user });
});

function portfolioSummary(userId) {
  const holdings = db.prepare(`
    SELECT h.*, i.symbol, i.name, i.ltp, i.exchange, i.close, i.change_pct
    FROM holdings h JOIN instruments i ON i.id = h.instrument_id
    WHERE h.user_id = ? AND h.qty > 0
  `).all(userId);
  let holdingsValue = 0;
  let holdingsInvested = 0;
  const holdingsEnriched = holdings.map(h => {
    const invested = h.avg_price * h.qty;
    const current = h.ltp * h.qty;
    const pnl = current - invested;
    const pnl_pct = invested ? (pnl / invested) * 100 : 0;
    holdingsValue += current;
    holdingsInvested += invested;
    return { ...h, invested, current, pnl, pnl_pct };
  });

  const positions = db.prepare(`
    SELECT p.*, i.symbol, i.name, i.ltp, i.exchange
    FROM positions p JOIN instruments i ON i.id = p.instrument_id
    WHERE p.user_id = ? AND p.status = 'OPEN'
  `).all(userId);
  let positionsPnl = 0;
  const positionsEnriched = positions.map(p => {
    const pnl = computePositionPnl(p, p.ltp);
    positionsPnl += pnl;
    return { ...p, pnl, current_value: p.ltp * p.qty };
  });

  const totalPnl = (holdingsValue - holdingsInvested) + positionsPnl;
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

app.get('/api/portfolio/summary', auth, (req, res) => {
  res.json(portfolioSummary(req.user.id));
});

app.get('/api/holdings', auth, (req, res) => {
  const { holdings, totals } = portfolioSummary(req.user.id);
  res.json({ holdings, totals: { holdingsValue: totals.holdingsValue, holdingsInvested: totals.holdingsInvested, holdingsPnl: totals.holdingsPnl } });
});

app.get('/api/positions', auth, (req, res) => {
  const { positions, totals } = portfolioSummary(req.user.id);
  res.json({ positions, totals: { positionsPnl: totals.positionsPnl, dayPnl: totals.dayPnl } });
});

// ---------- Orders ----------
app.get('/api/orders', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT o.*, i.symbol, i.name, i.ltp, i.exchange
    FROM orders o JOIN instruments i ON i.id = o.instrument_id
    WHERE o.user_id = ?
    ORDER BY o.created_at DESC
  `).all(req.user.id);
  res.json({ orders: rows });
});

function placeOrderForUser(userId, payload) {
  const { instrument_id, side, type, product, qty, price } = payload;
  const sideU = String(side || '').toUpperCase();
  const typeU = String(type || '').toUpperCase();
  const productU = String(product || '').toUpperCase();
  const quantity = Number(qty);
  if (!instrument_id || !['BUY', 'SELL'].includes(sideU)) throw new Error('Invalid side');
  if (!['MARKET', 'LIMIT'].includes(typeU)) throw new Error('Invalid type');
  if (!['INTRADAY', 'DELIVERY'].includes(productU)) throw new Error('Invalid product');
  if (!Number.isInteger(quantity) || quantity <= 0) throw new Error('Invalid qty');

  const instrument = getInstrument(instrument_id);
  if (!instrument) throw new Error('Instrument not found');
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user || user.status !== 'active') throw new Error('User not active');

  const execPrice = typeU === 'MARKET' ? instrument.ltp : Number(price);
  if (!execPrice || execPrice <= 0) throw new Error('Invalid price');
  const value = execPrice * quantity;

  const orderId = uuid();
  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    if (sideU === 'BUY') {
      if (user.funds_available < value) throw new Error('Insufficient funds');
      db.prepare('UPDATE users SET funds_available = funds_available - ?, funds_used = funds_used + ? WHERE id = ?')
        .run(value, value, userId);
    } else {
      if (productU === 'DELIVERY') {
        const holding = db.prepare('SELECT * FROM holdings WHERE user_id = ? AND instrument_id = ?').get(userId, instrument_id);
        if (!holding || holding.qty < quantity) throw new Error('Insufficient holdings to sell');
      } else {
        const pos = db.prepare(`SELECT * FROM positions WHERE user_id = ? AND instrument_id = ? AND product = 'INTRADAY' AND status = 'OPEN' AND side = 'LONG'`).get(userId, instrument_id);
        if (!pos || pos.qty < quantity) throw new Error('No open intraday position to sell');
      }
    }

    db.prepare(`
      INSERT INTO orders (id, user_id, instrument_id, side, type, product, qty, price, status, filled_qty, avg_price, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'EXECUTED', ?, ?, ?, ?)
    `).run(orderId, userId, instrument_id, sideU, typeU, productU, quantity, execPrice, quantity, execPrice, now, now);

    db.prepare(`
      INSERT INTO trades (id, order_id, user_id, instrument_id, side, product, qty, price, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uuid(), orderId, userId, instrument_id, sideU, productU, quantity, execPrice, now);

    if (productU === 'DELIVERY') {
      const holding = db.prepare('SELECT * FROM holdings WHERE user_id = ? AND instrument_id = ?').get(userId, instrument_id);
      if (sideU === 'BUY') {
        if (holding) {
          const newQty = holding.qty + quantity;
          const newAvg = ((holding.avg_price * holding.qty) + (execPrice * quantity)) / newQty;
          db.prepare('UPDATE holdings SET qty = ?, avg_price = ?, updated_at = ? WHERE id = ?').run(newQty, newAvg, now, holding.id);
        } else {
          db.prepare('INSERT INTO holdings (id, user_id, instrument_id, qty, avg_price, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
            .run(uuid(), userId, instrument_id, quantity, execPrice, now, now);
        }
      } else {
        const newQty = holding.qty - quantity;
        const credit = execPrice * quantity;
        const realized = (execPrice - holding.avg_price) * quantity;
        db.prepare('UPDATE users SET funds_available = funds_available + ?, funds_used = MAX(0, funds_used - ?) WHERE id = ?')
          .run(credit, Math.min(credit, user.funds_used), userId);
        if (newQty === 0) db.prepare('DELETE FROM holdings WHERE id = ?').run(holding.id);
        else db.prepare('UPDATE holdings SET qty = ?, updated_at = ? WHERE id = ?').run(newQty, now, holding.id);
        db.prepare('INSERT INTO ledger (id, user_id, type, amount, note, balance_after) VALUES (?, ?, ?, ?, ?, (SELECT funds_available FROM users WHERE id = ?))')
          .run(uuid(), userId, 'CREDIT', credit, `Sell ${instrument.symbol} x${quantity} (P&L ${realized.toFixed(2)})`, userId);
      }
    } else {
      const pos = db.prepare(`SELECT * FROM positions WHERE user_id = ? AND instrument_id = ? AND product = 'INTRADAY' AND status = 'OPEN'`).get(userId, instrument_id);
      if (sideU === 'BUY') {
        if (pos && pos.side === 'LONG') {
          const newQty = pos.qty + quantity;
          const newAvg = ((pos.avg_price * pos.qty) + (execPrice * quantity)) / newQty;
          db.prepare('UPDATE positions SET qty = ?, avg_price = ?, updated_at = ? WHERE id = ?').run(newQty, newAvg, now, pos.id);
        } else if (pos && pos.side === 'SHORT') {
          const coverQty = Math.min(quantity, pos.qty);
          const realized = (pos.avg_price - execPrice) * coverQty;
          const remaining = pos.qty - coverQty;
          db.prepare('UPDATE positions SET qty = ?, realized_pnl = realized_pnl + ?, updated_at = ?, status = ? WHERE id = ?')
            .run(remaining, realized, now, remaining === 0 ? 'CLOSED' : 'OPEN', pos.id);
          const credit = execPrice * coverQty;
          db.prepare('UPDATE users SET funds_available = funds_available + ?, funds_used = MAX(0, funds_used - ?) WHERE id = ?').run(credit, credit, userId);
          const leftover = quantity - coverQty;
          if (leftover > 0) {
            db.prepare(`INSERT INTO positions (id, user_id, instrument_id, product, qty, avg_price, side, realized_pnl, status, created_at, updated_at) VALUES (?, ?, ?, 'INTRADAY', ?, ?, 'LONG', 0, 'OPEN', ?, ?)`)
              .run(uuid(), userId, instrument_id, leftover, execPrice, now, now);
          }
        } else {
          db.prepare(`INSERT INTO positions (id, user_id, instrument_id, product, qty, avg_price, side, realized_pnl, status, created_at, updated_at) VALUES (?, ?, ?, 'INTRADAY', ?, ?, 'LONG', 0, 'OPEN', ?, ?)`)
            .run(uuid(), userId, instrument_id, quantity, execPrice, now, now);
        }
      } else {
        if (pos && pos.side === 'LONG') {
          const sellQty = Math.min(quantity, pos.qty);
          const realized = (execPrice - pos.avg_price) * sellQty;
          const remaining = pos.qty - sellQty;
          db.prepare('UPDATE positions SET qty = ?, realized_pnl = realized_pnl + ?, updated_at = ?, status = ? WHERE id = ?')
            .run(remaining, realized, now, remaining === 0 ? 'CLOSED' : 'OPEN', pos.id);
          const credit = execPrice * sellQty;
          db.prepare('UPDATE users SET funds_available = funds_available + ?, funds_used = MAX(0, funds_used - ?) WHERE id = ?')
            .run(credit, Math.min(credit, user.funds_used), userId);
          db.prepare('INSERT INTO ledger (id, user_id, type, amount, note, balance_after) VALUES (?, ?, ?, ?, ?, (SELECT funds_available FROM users WHERE id = ?))')
            .run(uuid(), userId, 'CREDIT', credit, `Intraday sell ${instrument.symbol} x${sellQty} (P&L ${realized.toFixed(2)})`, userId);
          const leftover = quantity - sellQty;
          if (leftover > 0) {
            if (user.funds_available + credit < execPrice * leftover) throw new Error('Insufficient funds for short');
            db.prepare('UPDATE users SET funds_available = funds_available - ?, funds_used = funds_used + ? WHERE id = ?')
              .run(execPrice * leftover, execPrice * leftover, userId);
            db.prepare(`INSERT INTO positions (id, user_id, instrument_id, product, qty, avg_price, side, realized_pnl, status, created_at, updated_at) VALUES (?, ?, ?, 'INTRADAY', ?, ?, 'SHORT', 0, 'OPEN', ?, ?)`)
              .run(uuid(), userId, instrument_id, leftover, execPrice, now, now);
          }
        } else if (pos && pos.side === 'SHORT') {
          const newQty = pos.qty + quantity;
          const newAvg = ((pos.avg_price * pos.qty) + (execPrice * quantity)) / newQty;
          db.prepare('UPDATE positions SET qty = ?, avg_price = ?, updated_at = ? WHERE id = ?').run(newQty, newAvg, now, pos.id);
        } else {
          db.prepare(`INSERT INTO positions (id, user_id, instrument_id, product, qty, avg_price, side, realized_pnl, status, created_at, updated_at) VALUES (?, ?, ?, 'INTRADAY', ?, ?, 'SHORT', 0, 'OPEN', ?, ?)`)
            .run(uuid(), userId, instrument_id, quantity, execPrice, now, now);
        }
      }
    }

    if (sideU === 'BUY') {
      db.prepare('INSERT INTO ledger (id, user_id, type, amount, note, balance_after) VALUES (?, ?, ?, ?, ?, (SELECT funds_available FROM users WHERE id = ?))')
        .run(uuid(), userId, 'DEBIT', value, `Buy ${instrument.symbol} x${quantity} @ ${execPrice}`, userId);
    }

    return orderId;
  });

  const id = tx();
  const order = db.prepare(`
    SELECT o.*, i.symbol, i.name, i.exchange FROM orders o JOIN instruments i ON i.id = o.instrument_id WHERE o.id = ?
  `).get(id);
  return order;
}

app.post('/api/orders', auth, (req, res) => {
  try {
    const order = placeOrderForUser(req.user.id, req.body || {});
    res.json({ ok: true, order });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Order failed' });
  }
});

app.post('/api/orders/:id/cancel', auth, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status !== 'OPEN') return res.status(400).json({ error: 'Only OPEN orders can be cancelled' });
  db.prepare(`UPDATE orders SET status = 'CANCELLED', updated_at = ? WHERE id = ?`).run(new Date().toISOString(), order.id);
  res.json({ ok: true });
});

// ---------- Trades / Statements ----------
app.get('/api/trades', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT t.*, i.symbol, i.name, i.exchange
    FROM trades t JOIN instruments i ON i.id = t.instrument_id
    WHERE t.user_id = ?
    ORDER BY t.created_at DESC
  `).all(req.user.id);
  res.json({ trades: rows });
});

app.get('/api/ledger', auth, (req, res) => {
  const rows = db.prepare(`SELECT * FROM ledger WHERE user_id = ? ORDER BY created_at DESC`).all(req.user.id);
  res.json({ ledger: rows });
});

// ---------- Admin ----------
app.get('/api/admin/stats', auth, adminOnly, (req, res) => {
  const users = db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'user'`).get().c;
  const orders = db.prepare(`SELECT COUNT(*) as c FROM orders`).get().c;
  const trades = db.prepare(`SELECT COUNT(*) as c FROM trades`).get().c;
  const volume = db.prepare(`SELECT COALESCE(SUM(qty * price), 0) as v FROM trades`).get().v;
  const openPositions = db.prepare(`SELECT COUNT(*) as c FROM positions WHERE status = 'OPEN'`).get().c;
  res.json({ stats: { users, orders, trades, volume, openPositions } });
});

app.get('/api/admin/users', auth, adminOnly, (req, res) => {
  const rows = db.prepare(`SELECT id, name, email, phone, client_id, role, status, funds_available, funds_used, created_at FROM users ORDER BY created_at DESC`).all();
  res.json({ users: rows });
});

app.post('/api/admin/users', auth, adminOnly, (req, res) => {
  const { name, email, phone, client_id, password, funds_available } = req.body || {};
  if (!name || !email || !client_id || !password) return res.status(400).json({ error: 'name, email, client_id, password required' });
  try {
    const id = uuid();
    const funds = Number(funds_available || 0);
    db.prepare(`
      INSERT INTO users (id, name, email, phone, client_id, password_hash, role, status, funds_available, funds_used)
      VALUES (?, ?, ?, ?, ?, ?, 'user', 'active', ?, 0)
    `).run(id, name, email, phone || '', String(client_id).toUpperCase(), bcrypt.hashSync(password, 10), funds);
    if (funds > 0) {
      db.prepare(`INSERT INTO ledger (id, user_id, type, amount, note, balance_after) VALUES (?, ?, 'CREDIT', ?, 'Initial funds credited by admin', ?)`)
        .run(uuid(), id, funds, funds);
    }
    res.json({ ok: true, user: getUser(id) });
  } catch (e) {
    res.status(400).json({ error: 'Could not create user (duplicate email/client id?)' });
  }
});

app.patch('/api/admin/users/:id/status', auth, adminOnly, (req, res) => {
  const { status } = req.body || {};
  if (!['active', 'blocked'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
  db.prepare('UPDATE users SET status = ? WHERE id = ? AND role != "admin"').run(status, req.params.id);
  res.json({ ok: true, user: getUser(req.params.id) });
});

app.post('/api/admin/users/:id/funds', auth, adminOnly, (req, res) => {
  const { amount, note } = req.body || {};
  const amt = Number(amount);
  if (!amt || amt <= 0) return res.status(400).json({ error: 'amount must be > 0' });
  const type = (req.body.type || 'CREDIT').toUpperCase();
  if (!['CREDIT', 'DEBIT'].includes(type)) return res.status(400).json({ error: 'Invalid type' });
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const tx = db.transaction(() => {
    if (type === 'CREDIT') {
      db.prepare('UPDATE users SET funds_available = funds_available + ? WHERE id = ?').run(amt, user.id);
    } else {
      if (user.funds_available < amt) throw new Error('Insufficient available funds');
      db.prepare('UPDATE users SET funds_available = funds_available - ? WHERE id = ?').run(amt, user.id);
    }
    const balance = db.prepare('SELECT funds_available FROM users WHERE id = ?').get(user.id).funds_available;
    db.prepare('INSERT INTO ledger (id, user_id, type, amount, note, balance_after) VALUES (?, ?, ?, ?, ?, ?)')
      .run(uuid(), user.id, type, amt, note || (type === 'CREDIT' ? 'Funds added by admin' : 'Funds debited by admin'), balance);
    return balance;
  });
  try {
    const balance = tx();
    res.json({ ok: true, funds_available: balance });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.get('/api/admin/orders', auth, adminOnly, (req, res) => {
  const rows = db.prepare(`
    SELECT o.*, i.symbol, i.name as instrument_name, u.name as user_name, u.client_id
    FROM orders o
    JOIN instruments i ON i.id = o.instrument_id
    JOIN users u ON u.id = o.user_id
    ORDER BY o.created_at DESC LIMIT 500
  `).all();
  res.json({ orders: rows });
});

app.get('/api/admin/positions', auth, adminOnly, (req, res) => {
  const rows = db.prepare(`
    SELECT p.*, i.symbol, i.name as instrument_name, i.ltp, u.name as user_name, u.client_id
    FROM positions p
    JOIN instruments i ON i.id = p.instrument_id
    JOIN users u ON u.id = p.user_id
    WHERE p.status = 'OPEN'
    ORDER BY p.updated_at DESC
  `).all();
  const enriched = rows.map(p => ({ ...p, pnl: computePositionPnl(p, p.ltp) }));
  res.json({ positions: enriched });
});

app.get('/api/admin/trades', auth, adminOnly, (req, res) => {
  const rows = db.prepare(`
    SELECT t.*, i.symbol, i.name as instrument_name, u.name as user_name, u.client_id
    FROM trades t
    JOIN instruments i ON i.id = t.instrument_id
    JOIN users u ON u.id = t.user_id
    ORDER BY t.created_at DESC LIMIT 500
  `).all();
  res.json({ trades: rows });
});

app.get('/api/admin/instruments', auth, adminOnly, (req, res) => {
  const rows = db.prepare('SELECT * FROM instruments ORDER BY symbol').all();
  res.json({ instruments: rows });
});

app.patch('/api/admin/instruments/:id/ltp', auth, adminOnly, (req, res) => {
  const { ltp } = req.body || {};
  const price = Number(ltp);
  if (!price || price <= 0) return res.status(400).json({ error: 'Invalid ltp' });
  const inst = getInstrument(req.params.id);
  if (!inst) return res.status(404).json({ error: 'Not found' });
  const high = Math.max(inst.high, price);
  const low = Math.min(inst.low, price);
  const change_pct = ((price - inst.close) / inst.close) * 100;
  db.prepare('UPDATE instruments SET ltp = ?, high = ?, low = ?, change_pct = ? WHERE id = ?')
    .run(price, high, low, change_pct, req.params.id);
  res.json({ ok: true, instrument: getInstrument(req.params.id) });
});

app.post('/api/admin/orders/place', auth, adminOnly, (req, res) => {
  const { user_id } = req.body || {};
  if (!user_id) return res.status(400).json({ error: 'user_id required' });
  try {
    const order = placeOrderForUser(user_id, req.body || {});
    res.json({ ok: true, order });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Order failed' });
  }
});

app.get('/api/admin/ledger/:userId', auth, adminOnly, (req, res) => {
  const rows = db.prepare(`SELECT * FROM ledger WHERE user_id = ? ORDER BY created_at DESC`).all(req.params.userId);
  res.json({ ledger: rows });
});

// ---------- Health ----------
app.get('/api/health', (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`AngelOne demo API running on http://localhost:${PORT}`);
  warmAngel();
});
