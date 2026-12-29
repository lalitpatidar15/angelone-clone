import { Platform } from 'react-native';

/**
 * Base URL of the AngelOne clone server (`D:\angelone\server`), including `/api`.
 *
 * - Deployed backend (Vercel): API_BASE_URL_OVERRIDE below points to the
 *   hardcoded server deployment (HTTPS - also works in release Android builds).
 * - Android emulator (local server): 10.0.2.2 is the host machine's loopback.
 * - iOS simulator (local server): localhost works.
 * - Physical phone (local server): replace with your computer's LAN IP, e.g.
 *   'http://192.168.1.20:4000/api' (phone + PC on the same Wi-Fi), or use
 *   `adb reverse tcp:4000 tcp:4000` and keep 'http://localhost:4000/api'.
 *
 * The server exposes public READ-ONLY market data under /api/market/*
 * (Yahoo Finance fallback / Angel One SmartAPI when configured). No broker
 * credentials live in the mobile app.
 */

/** Leave empty ('') to use the local dev server. Must include the `/api` suffix. */
export const API_BASE_URL_OVERRIDE: string = 'https://angelone-clone-three.vercel.app/api';

export const API_BASE_URL: string =
  API_BASE_URL_OVERRIDE ||
  Platform.select({
    android: 'http://10.0.2.2:4000/api',
    ios: 'http://localhost:4000/api',
    default: 'http://localhost:4000/api',
  }) ||
  'http://localhost:4000/api';

/** Timeout for live market-data requests (ms). */
export const MARKET_REQUEST_TIMEOUT_MS = 20000;

/** How often the app polls live quotes (ms). */
export const MARKET_POLL_INTERVAL_MS = 15000;