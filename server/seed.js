import db from './db.js';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';

const instruments = [
  // NIFTY / indices as pseudo instruments for display
  { symbol: 'RELIANCE', name: 'Reliance Industries Ltd', exchange: 'NSE', segment: 'EQ', ltp: 2894.55, open: 2870.00, high: 2912.40, low: 2862.10, close: 2868.30, change_pct: 0.91, volume: 8421930, lot_size: 1 },
  { symbol: 'TCS', name: 'Tata Consultancy Services', exchange: 'NSE', segment: 'EQ', ltp: 4142.20, open: 4105.00, high: 4168.75, low: 4098.10, close: 4108.60, change_pct: 0.82, volume: 1930450, lot_size: 1 },
  { symbol: 'HDFCBANK', name: 'HDFC Bank Ltd', exchange: 'NSE', segment: 'EQ', ltp: 1652.80, open: 1640.00, high: 1661.90, low: 1634.50, close: 1638.25, change_pct: 0.89, volume: 11234560, lot_size: 1 },
  { symbol: 'INFY', name: 'Infosys Ltd', exchange: 'NSE', segment: 'EQ', ltp: 1528.40, open: 1545.00, high: 1552.30, low: 1521.00, close: 1544.10, change_pct: -1.02, volume: 6234012, lot_size: 1 },
  { symbol: 'ICICIBANK', name: 'ICICI Bank Ltd', exchange: 'NSE', segment: 'EQ', ltp: 1124.65, open: 1110.00, high: 1130.20, low: 1106.40, close: 1112.30, change_pct: 1.11, volume: 9843210, lot_size: 1 },
  { symbol: 'SBIN', name: 'State Bank of India', exchange: 'NSE', segment: 'EQ', ltp: 828.35, open: 820.00, high: 834.90, low: 817.25, close: 819.80, change_pct: 1.04, volume: 15432010, lot_size: 1 },
  { symbol: 'BHARTIARTL', name: 'Bharti Airtel Ltd', exchange: 'NSE', segment: 'EQ', ltp: 1342.10, open: 1330.00, high: 1355.00, low: 1326.80, close: 1328.45, change_pct: 1.03, volume: 4521090, lot_size: 1 },
  { symbol: 'ITC', name: 'ITC Ltd', exchange: 'NSE', segment: 'EQ', ltp: 432.75, open: 430.00, high: 435.60, low: 428.10, close: 429.50, change_pct: 0.76, volume: 20345120, lot_size: 1 },
  { symbol: 'LT', name: 'Larsen & Toubro Ltd', exchange: 'NSE', segment: 'EQ', ltp: 3624.90, open: 3590.00, high: 3648.00, low: 3582.30, close: 3595.40, change_pct: 0.82, volume: 1834520, lot_size: 1 },
  { symbol: 'HINDUNILVR', name: 'Hindustan Unilever Ltd', exchange: 'NSE', segment: 'EQ', ltp: 2398.50, open: 2415.00, high: 2422.00, low: 2388.10, close: 2412.70, change_pct: -0.59, volume: 1234098, lot_size: 1 },
  { symbol: 'AXISBANK', name: 'Axis Bank Ltd', exchange: 'NSE', segment: 'EQ', ltp: 1186.40, open: 1170.00, high: 1194.80, low: 1166.20, close: 1172.55, change_pct: 1.18, volume: 7345210, lot_size: 1 },
  { symbol: 'KOTAKBANK', name: 'Kotak Mahindra Bank', exchange: 'NSE', segment: 'EQ', ltp: 1764.25, open: 1780.00, high: 1786.50, low: 1758.00, close: 1778.90, change_pct: -0.82, volume: 3210450, lot_size: 1 },
  { symbol: 'BAJFINANCE', name: 'Bajaj Finance Ltd', exchange: 'NSE', segment: 'EQ', ltp: 6892.00, open: 6820.00, high: 6945.00, low: 6808.40, close: 6825.50, change_pct: 0.97, volume: 834210, lot_size: 1 },
  { symbol: 'MARUTI', name: 'Maruti Suzuki India', exchange: 'NSE', segment: 'EQ', ltp: 12840.00, open: 12750.00, high: 12920.00, low: 12720.00, close: 12760.00, change_pct: 0.63, volume: 342100, lot_size: 1 },
  { symbol: 'TATAMOTORS', name: 'Tata Motors Ltd', exchange: 'NSE', segment: 'EQ', ltp: 992.45, open: 980.00, high: 1002.30, low: 976.50, close: 981.20, change_pct: 1.15, volume: 12450320, lot_size: 1 },
  { symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical', exchange: 'NSE', segment: 'EQ', ltp: 1486.30, open: 1495.00, high: 1502.40, low: 1478.00, close: 1494.60, change_pct: -0.56, volume: 2134090, lot_size: 1 },
  { symbol: 'TITAN', name: 'Titan Company Ltd', exchange: 'NSE', segment: 'EQ', ltp: 3428.70, open: 3400.00, high: 3452.00, low: 3392.40, close: 3405.10, change_pct: 0.69, volume: 934210, lot_size: 1 },
  { symbol: 'ADANIENT', name: 'Adani Enterprises Ltd', exchange: 'NSE', segment: 'EQ', ltp: 3184.50, open: 3220.00, high: 3235.00, low: 3168.00, close: 3218.40, change_pct: -1.05, volume: 1834210, lot_size: 1 },
  { symbol: 'WIPRO', name: 'Wipro Ltd', exchange: 'NSE', segment: 'EQ', ltp: 482.60, open: 478.00, high: 486.40, low: 476.20, close: 477.85, change_pct: 0.99, volume: 8342100, lot_size: 1 },
  { symbol: 'ONGC', name: 'Oil & Natural Gas Corp', exchange: 'NSE', segment: 'EQ', ltp: 274.85, open: 272.00, high: 277.40, low: 270.80, close: 271.90, change_pct: 1.08, volume: 18345210, lot_size: 1 },
];

function seed() {
  const existing = db.prepare('SELECT COUNT(*) as c FROM users').get();
  if (existing.c > 0) {
    console.log('Seed skipped: data already exists');
    return;
  }

  const insertInstrument = db.prepare(`
    INSERT INTO instruments (id, symbol, name, exchange, segment, ltp, open, high, low, close, change_pct, volume, lot_size)
    VALUES (@id, @symbol, @name, @exchange, @segment, @ltp, @open, @high, @low, @close, @change_pct, @volume, @lot_size)
  `);

  const insertUser = db.prepare(`
    INSERT INTO users (id, name, email, phone, client_id, password_hash, role, status, funds_available, funds_used)
    VALUES (@id, @name, @email, @phone, @client_id, @password_hash, @role, @status, @funds_available, @funds_used)
  `);

  const insertWatch = db.prepare(`INSERT INTO watchlist (id, user_id, instrument_id, sort_order) VALUES (@id, @user_id, @instrument_id, @sort_order)`);
  const insertLedger = db.prepare(`INSERT INTO ledger (id, user_id, type, amount, note, balance_after) VALUES (@id, @user_id, @type, @amount, @note, @balance_after)`);

  const tx = db.transaction(() => {
    const instrumentIds = [];
    for (const ins of instruments) {
      const id = uuid();
      instrumentIds.push({ id, symbol: ins.symbol });
      insertInstrument.run({ id, ...ins });
    }

    const adminId = uuid();
    insertUser.run({
      id: adminId,
      name: 'Admin',
      email: 'admin@angelone.demo',
      phone: '9999999999',
      client_id: 'A000001',
      password_hash: bcrypt.hashSync('admin123', 10),
      role: 'admin',
      status: 'active',
      funds_available: 0,
      funds_used: 0,
    });

    const userId = uuid();
    const startingFunds = 500000;
    insertUser.run({
      id: userId,
      name: 'Rahul Sharma',
      email: 'rahul@demo.com',
      phone: '9876543210',
      client_id: 'R123456',
      password_hash: bcrypt.hashSync('user123', 10),
      role: 'user',
      status: 'active',
      funds_available: startingFunds,
      funds_used: 0,
    });

    insertLedger.run({ id: uuid(), user_id: userId, type: 'CREDIT', amount: startingFunds, note: 'Initial funds credited', balance_after: startingFunds });

    // Default watchlist for demo user
    const defaults = ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'SBIN', 'TATAMOTORS', 'ITC'];
    defaults.forEach((sym, i) => {
      const inst = instrumentIds.find(x => x.symbol === sym);
      if (inst) insertWatch.run({ id: uuid(), user_id: userId, instrument_id: inst.id, sort_order: i });
    });

    // Seed a sample holding and a position for realism
    const reliance = instrumentIds.find(x => x.symbol === 'RELIANCE');
    const tcs = instrumentIds.find(x => x.symbol === 'TCS');
    const infy = instrumentIds.find(x => x.symbol === 'INFY');
    if (reliance) {
      db.prepare(`INSERT INTO holdings (id, user_id, instrument_id, qty, avg_price) VALUES (?, ?, ?, ?, ?)`)
        .run(uuid(), userId, reliance.id, 10, 2750.00);
    }
    if (tcs) {
      db.prepare(`INSERT INTO holdings (id, user_id, instrument_id, qty, avg_price) VALUES (?, ?, ?, ?, ?)`)
        .run(uuid(), userId, tcs.id, 5, 3980.00);
    }
    if (infy) {
      db.prepare(`INSERT INTO positions (id, user_id, instrument_id, product, qty, avg_price, side, realized_pnl, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(uuid(), userId, infy.id, 'INTRADAY', 20, 1540.00, 'LONG', 0, 'OPEN');
    }

    // default settings
    db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES ('market_open', 'true')`).run();
    db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES ('brokerage_flat', '20')`).run();
  });

  tx();
  console.log('Seed complete');
}

seed();
