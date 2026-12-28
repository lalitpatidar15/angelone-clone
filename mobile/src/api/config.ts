import { Platform } from 'react-native';

/**
 * Base URL of the AngelOne clone server (`D:\angelone\server`).
 *
 * - Deployed backend (Vercel): set API_BASE_URL_OVERRIDE below to your server
 *   deployment, e.g. 'https://server-gq2poakty-lalit-patidars-projects.vercel.app/api' (HTTPS - also
 *   works in release Android builds).
 * - Android emulator (local server): 10.0.2.2 is the host machine's loopback.
 * - iOS simulator (local server): localhost works.
 * - Physical phone (local server): replace with your computer's LAN IP, e.g.
 *   'http://192.168.1.20:4000/api' (phone + PC on the same Wi-Fi), or use
 *   `adb reverse tcp:4000 tcp:4000` and keep 'http://localhost:4000/api'.
 *
 * The server exposes public READ-ONLY live market data under /api/market/live/*
 * (Angel One SmartAPI). No broker credentials live in the mobile app.
 */

/** Leave empty ('') to use the local dev server. Set to your Vercel server URL. */
export const API_BASE_URL_OVERRIDE: string = 'https://server-gq2poakty-lalit-patidars-projects.vercel.app';

export const API_BASE_URL: string =
  API_BASE_URL_OVERRIDE ||
  Platform.select({
    android: 'http://10.0.2.2:4000/api',
    ios: 'http://localhost:4000/api',
    default: 'http://localhost:4000/api',
  }) ||
  'http://localhost:4000/api';

/** Timeout for live market-data requests (ms). */
export const MARKET_REQUEST_TIMEOUT_MS = 7000;

/** How often the app polls live quotes (ms). */
export const MARKET_POLL_INTERVAL_MS = 15000;