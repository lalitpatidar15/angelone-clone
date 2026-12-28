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
  // Use hardcoded URI if set, otherwise fall back to default
  return MONGODB_URI || DEFAULT_URI;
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
