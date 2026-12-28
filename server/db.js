import 'dotenv/config';
import { MongoClient } from 'mongodb';

/**
 * MongoDB connection (MongoDB Atlas in production, local MongoDB in dev).
 *
 * Set MONGODB_URI in server/.env, e.g.
 *   mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/angelone?retryWrites=true&w=majority
 * or locally
 *   mongodb://127.0.0.1:27017/angelone
 *
 * The database name is taken from the URI path (or MONGODB_DB if set),
 * defaulting to "angelone".
 *
 * The connection promise is cached on globalThis so serverless invocations
 * (Vercel) reuse the same pool while the function instance stays warm.
 */

const DEFAULT_URI = 'mongodb://127.0.0.1:27017/angelone';

function getUri() {
  return (process.env.MONGODB_URI || process.env.MONGO_URI || DEFAULT_URI).trim();
}

function resolveDbName(uri) {
  if (process.env.MONGODB_DB) return process.env.MONGODB_DB;
  try {
    const normalized = uri.replace(/^mongodb\+srv:/i, 'mongodb:');
    const name = new URL(normalized).pathname.replace(/^\//, '');
    if (name) return decodeURIComponent(name);
  } catch {
    // ignore malformed URL - fall through to default
  }
  return 'angelone';
}

const cache = (globalThis.__angeloneMongo ??= { client: null, promise: null, uri: null });

export function isMongoConfigured() {
  return Boolean(process.env.MONGODB_URI || process.env.MONGO_URI);
}

/** Returns the cached connection promise for the configured database. */
export function connectDb() {
  if (cache.promise) return cache.promise;

  const uri = getUri();
  const dbName = resolveDbName(uri);
  cache.uri = uri;

  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: Number(process.env.MONGODB_TIMEOUT_MS) || 8000,
    connectTimeoutMS: Number(process.env.MONGODB_TIMEOUT_MS) || 8000,
    maxPoolSize: 10,
    retryWrites: true,
  });

  cache.promise = client
    .connect()
    .then((connected) => {
      cache.client = connected;
      if (!isMongoConfigured()) {
        console.warn('[mongo] MONGODB_URI is not set - using local default', uri);
      }
      return connected.db(dbName);
    })
    .catch((err) => {
      cache.promise = null;
      cache.client = null;
      throw err;
    });

  return cache.promise;
}

export async function closeDb() {
  const client = cache.client;
  cache.client = null;
  cache.promise = null;
  if (client) await client.close().catch(() => {});
}

/**
 * Create the indexes the app relies on (unique ids / emails / client codes and
 * join keys). Safe to call repeatedly - MongoDB treats identical indexes as a
 * no-op.
 */
export async function ensureIndexes(db) {
  const specs = [
    ['users', { id: 1 }, { unique: true }],
    ['users', { email: 1 }, { unique: true }],
    ['users', { client_id: 1 }, { unique: true }],
    ['instruments', { id: 1 }, { unique: true }],
    ['instruments', { symbol: 1 }, {}],
    ['watchlist', { id: 1 }, { unique: true }],
    ['watchlist', { user_id: 1, instrument_id: 1 }, { unique: true }],
    ['orders', { id: 1 }, { unique: true }],
    ['orders', { user_id: 1, created_at: -1 }, {}],
    ['trades', { id: 1 }, { unique: true }],
    ['trades', { user_id: 1, created_at: -1 }, {}],
    ['positions', { id: 1 }, { unique: true }],
    ['positions', { user_id: 1, status: 1 }, {}],
    ['holdings', { id: 1 }, { unique: true }],
    ['holdings', { user_id: 1, instrument_id: 1 }, { unique: true }],
    ['ledger', { id: 1 }, { unique: true }],
    ['ledger', { user_id: 1, created_at: -1 }, {}],
    ['settings', { key: 1 }, { unique: true }],
  ];
  await Promise.all(specs.map(([name, keys, options]) => db.collection(name).createIndex(keys, options)));
}

export default connectDb;
