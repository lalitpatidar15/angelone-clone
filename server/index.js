import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuid } from 'uuid';
import { connectDb, ensureIndexes } from './db.js';
import { seedIfNeeded } from './seed.js';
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

// Hardcoded configuration (no .env required - works out of the box)
const PORT = 4000;
const JWT_SECRET = 'angelone-demo-secret-change-me';
// MongoDB Atlas connection string (hardcoded - replace with your cluster URI)
const MONGODB_URI = 'mongodb+srv://lalitpatidar1524_db_user:hlMKB1S8jcZ2tL6w@cluster0.g1leamc.mongodb.net/angelone?retryWrites=true&w=majority';

const app = express();

// SIMPLE CORS: allow all origins for development, credentials allowed
app.use(
  cors({
    origin: true,
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);
app.use(express.json());

/* ------------------------------ Auth ---------------------------------- */

app.post('/api/auth/login', async (req, res) => {
  const { client_id, password } = req.body || {};
  if (!client_id || !password) return res.status(400).json({ error: 'client_id and password required' });
  const user = await req.db.collection('users').findOne({ client_id: String(client_id).toUpperCase() });
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  if (user.status !== 'active') return res.status(403).json({ error: 'Account is blocked' });
  if (!bcrypt.compareSync(String(password), user.password_hash)) return res.status(401).json({ error: 'Invalid credentials' });
  const token = sign(user);
  const safe = await getUser(req.db, user.id);
  res.json({ token, user: safe });
});