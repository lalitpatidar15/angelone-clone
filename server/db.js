import { MongoClient } from 'mongodb';

/**
 * MongoDB connection - uses hardcoded URI (no .env required).
 * 
 * Hardcoded URI: mongodb+srv://lalitpatidar1524_db_user:hlMKB1S8jcZ2tL6w@cluster0.g1leamc.mongodb.net/angelone?retryWrites=true&w=majority
 * To use a different MongoDB instance, modify MONGODB_URI below.
 */

const MONGODB_URI = 'mongodb+srv://lalitpatidar1524_db_user:hlMKB1S8jcZ2tL6w@cluster0.g1leamc.mongodb.net/angelone?retryWrites=true&w=majority';
const DEFAULT_URI = 'mongodb://127.0.0.1:27017/angelone';

function getUri() {
  // Hardcoded Atlas URI by default (no env vars required). A MONGODB_URI env
  // var (e.g. local MongoDB for development/tests) can override it.
  return process.env.MONGODB_URI || MONGODB_URI || DEFAULT_URI;
}

function resolveDbName(uri) {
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

/** Returns the cached connection promise for the configured database. */
export function connectDb() {
  if (cache.promise) return cache.promise;

  const uri = getUri();
  const dbName = resolveDbName(uri);
  cache.uri = uri;

  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 8000,
    maxPoolSize: 10,
    retryWrites: true,
  });

  cache.promise = client
    .connect()
    .then((connected) => {
      cache.client = connected;
      return connected.db(dbName);
    })
    .catch((err) => {
      cache.promise = null;
      cache.client = null;
      throw err;
    });

  return cache.promise;
}

/** Close the MongoDB connection (useful for Vercel serverless shutdown) */
export async function closeDb() {
  const client = cache.client;
  cache.client = null;
  cache.promise = null;
  if (client) await client.close().catch(() => {});
}

/** Check if MongoDB is configured and reachable */
export function isMongoConfigured() {
  return Boolean(getUri());
}

/** Create the indexes the app relies on (unique ids / emails / client codes and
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
