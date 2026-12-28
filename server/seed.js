import bcrypt from 'bcryptjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v4 as uuid } from 'uuid';
import { connectDb, ensureIndexes, closeDb } from './db.js';
import { fetchYahooInstruments, syncInstrumentsFromYahoo } from './marketData.js';

/**
 * Insert demo data once (instruments, admin + demo user, watchlist, holdings,
 * positions, ledger, settings). Idempotent: does nothing when users already
 * exist. Uses a "seed_lock" document in settings so two serverless cold starts
 * cannot seed twice at the same time.
 *
 * The instrument universe is fetched from the NSE NIFTY 50 list and every
 * price / name is fetched from Yahoo Finance - there is NO hardcoded instrument
 * or price list here any more.
 */
export async function seedIfNeeded(db) {
  const users = db.collection('users');
  const settings = db.collection('settings');

  if ((await users.countDocuments()) > 0) {
    console.log('Seed skipped: data already exists');
    return false;
  }

  try {
    await settings.insertOne({ key: 'seed_lock', value: new Date().toISOString() });
  } catch (e) {
    if (e?.code === 11000) {
      console.log('Seed skipped: already seeded or in progress');
      return false;
    }
    throw e;
  }

  try {
    // Symbols + names from NSE, live prices from Yahoo Finance.
    const fetched = await fetchYahooInstruments();
    const now = new Date().toISOString();
    const instrumentDocs = fetched.map((ins) => ({ id: uuid(), ...ins, created_at: now }));
    await db.collection('instruments').insertMany(instrumentDocs);
    const instrumentIds = instrumentDocs.map((d) => ({ id: d.id, symbol: d.symbol, ltp: d.ltp }));
    const findInst = (sym) => instrumentIds.find((x) => x.symbol === sym);

    const adminDoc = {
      id: uuid(),
      name: 'Admin',
      email: 'admin@angelone.demo',
      phone: '9999999999',
      client_id: 'A000001',
      password_hash: bcrypt.hashSync('admin123', 10),
      role: 'admin',
      status: 'active',
      funds_available: 0,
      funds_used: 0,
      created_at: now,
    };

    const startingFunds = 500000;
    const userDoc = {
      id: uuid(),
      name: 'Rahul Sharma',
      email: 'rahul@demo.com',
      phone: '9876543210',
      client_id: 'R123456',
      password_hash: bcrypt.hashSync('user123', 10),
      role: 'user',
      status: 'active',
      funds_available: startingFunds,
      funds_used: 0,
      created_at: now,
    };
    await users.insertMany([adminDoc, userDoc]);
    const userId = userDoc.id;

    await db.collection('ledger').insertOne({
      id: uuid(),
      user_id: userId,
      type: 'CREDIT',
      amount: startingFunds,
      note: 'Initial funds credited',
      balance_after: startingFunds,
      created_at: now,
    });

    // Default watchlist for the demo user: preferred liquid names when present,
    // otherwise the first symbols returned by the API.
    const preferred = ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'SBIN', 'TATAMOTORS', 'ITC'];
    const defaults = preferred.filter((sym) => findInst(sym));
    for (const row of instrumentIds) {
      if (defaults.length >= 8) break;
      if (!defaults.includes(row.symbol)) defaults.push(row.symbol);
    }
    const watchDocs = [];
    defaults.forEach((sym, i) => {
      const inst = findInst(sym);
      if (inst) watchDocs.push({ id: uuid(), user_id: userId, instrument_id: inst.id, sort_order: i });
    });
    if (watchDocs.length) await db.collection('watchlist').insertMany(watchDocs);

    // Sample holdings and a position for realism (prices derived from live data).
    const holdingsDocs = [];
    const pickHoldings = [findInst('RELIANCE'), findInst('TCS'), findInst(instrumentIds[2]?.symbol)]
      .filter(Boolean)
      .filter((v, i, arr) => arr.findIndex((x) => x.symbol === v.symbol) === i)
      .slice(0, 2);
    for (const inst of pickHoldings) {
      holdingsDocs.push({
        id: uuid(),
        user_id: userId,
        instrument_id: inst.id,
        qty: inst.symbol === 'RELIANCE' ? 10 : 5,
        avg_price: Number((inst.ltp * 0.96).toFixed(2)),
        created_at: now,
        updated_at: now,
      });
    }
    if (holdingsDocs.length) await db.collection('holdings').insertMany(holdingsDocs);

    const posInst = findInst('INFY') || instrumentIds[2];
    if (posInst) {
      await db.collection('positions').insertOne({
        id: uuid(),
        user_id: userId,
        instrument_id: posInst.id,
        product: 'INTRADAY',
        qty: 20,
        avg_price: Number((posInst.ltp * 0.99).toFixed(2)),
        side: 'LONG',
        realized_pnl: 0,
        status: 'OPEN',
        created_at: now,
        updated_at: now,
      });
    }

    // default settings
    await settings.updateOne({ key: 'market_open' }, { $set: { value: 'true' } }, { upsert: true });
    await settings.updateOne({ key: 'brokerage_flat' }, { $set: { value: '20' } }, { upsert: true });
  } catch (e) {
    // Release the lock so a later attempt can retry.
    await settings.deleteOne({ key: 'seed_lock' }).catch(() => {});
    throw e;
  }

  console.log('Seed complete');
  return true;
}

// Allow running standalone: `npm run seed`
// - fresh database: seeds demo users + instruments from NSE/Yahoo
// - existing database: refreshes instruments from Yahoo Finance
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const db = await connectDb();
    await ensureIndexes(db);
    const seeded = await seedIfNeeded(db);
    if (!seeded) {
      const result = await syncInstrumentsFromYahoo(db);
      console.log(
        `Instruments synced from Yahoo Finance: ${result.total} total (${result.inserted} inserted, ${result.updated} updated)`,
      );
    }
    const count = await db.collection('instruments').countDocuments();
    console.log(`Instruments in database: ${count}`);
    await closeDb();
    process.exit(0);
  } catch (e) {
    console.error('Seed failed:', e.message || e);
    await closeDb();
    process.exit(1);
  }
}
