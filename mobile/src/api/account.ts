import { API_BASE_URL, MARKET_REQUEST_TIMEOUT_MS } from './config';

/**
 * Authenticated client for the app's own backend (admin-controlled data:
 * user profile, funds, holdings, positions, orders, trades, ledger).
 * Market prices / content come from the read-only public feeds in
 * `market.ts` and `content.ts`.
 */

export interface AccountUser {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  client_id?: string;
  role?: string;
  status?: string;
  funds_available?: number;
  funds_used?: number;
  created_at?: string;
}

export interface AccountFunds {
  funds_available: number;
  funds_used: number;
}

export interface HoldingRow {
  id: string;
  instrument_id: string;
  qty: number;
  avg_price: number;
  symbol?: string | null;
  name?: string | null;
  ltp?: number;
  exchange?: string | null;
  close?: number | null;
  change_pct?: number | null;
  invested?: number;
  current?: number;
  pnl?: number;
  pnl_pct?: number;
}

export interface PositionRow {
  id: string;
  instrument_id: string;
  product?: string;
  qty: number;
  avg_price: number;
  side?: string;
  realized_pnl?: number;
  status?: string;
  symbol?: string | null;
  name?: string | null;
  ltp?: number;
  exchange?: string | null;
  pnl?: number;
  current_value?: number;
}

export interface PortfolioSummary {
  holdings: HoldingRow[];
  positions: PositionRow[];
  totals: {
    holdingsValue: number;
    holdingsInvested: number;
    holdingsPnl: number;
    positionsPnl: number;
    totalPnl: number;
    dayPnl: number;
  };
}

export interface AccountOrder {
  id: string;
  instrument_id: string;
  side: string;
  type: string;
  product: string;
  qty: number;
  price: number;
  status: string;
  filled_qty?: number;
  avg_price?: number;
  created_at: string;
  updated_at?: string;
  symbol?: string | null;
  name?: string | null;
  ltp?: number | null;
  exchange?: string | null;
}

export interface AccountTrade {
  id: string;
  order_id?: string;
  instrument_id?: string;
  side?: string;
  product?: string;
  qty: number;
  price: number;
  created_at: string;
  symbol?: string | null;
  name?: string | null;
}

export interface LedgerRow {
  id: string;
  user_id?: string;
  type: string;
  amount: number;
  note?: string;
  balance_after?: number;
  created_at: string;
}

export interface WatchlistItem {
  watch_id: string;
  id?: string;
  instrument_id?: string;
  symbol: string;
  name?: string;
  exchange?: string;
  ltp?: number;
  change_pct?: number;
}

export interface PlaceOrderPayload {
  instrument_id?: string;
  symbol?: string;
  name?: string;
  exchange?: string;
  segment?: string;
  ltp?: number;
  side: 'BUY' | 'SELL';
  type: 'MARKET' | 'LIMIT' | 'SL' | 'SL-M';
  product: 'DELIVERY' | 'INTRADAY' | 'MIS' | 'NRML' | 'CNC' | 'CO' | 'BO' | 'MTF';
  qty: number;
  price?: number;
}

type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'DELETE' | 'PATCH';
    body?: any;
    token?: string | null;
    timeoutMs?: number;
  } = {},
): Promise<ApiResult<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? MARKET_REQUEST_TIMEOUT_MS);
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (options.token) headers.Authorization = `Bearer ${options.token}`;
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    let json: any = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    if (!res.ok) {
      return { ok: false, error: (json && json.error) || `HTTP ${res.status}` };
    }
    if (json === null || typeof json !== 'object') {
      return { ok: false, error: 'Invalid server response' };
    }
    return { ok: true, data: json as T };
  } catch (e: any) {
    const msg = e && e.name === 'AbortError' ? 'Request timed out' : e?.message || 'Network request failed';
    return { ok: false, error: msg };
  } finally {
    clearTimeout(timer);
  }
}

/** POST /api/auth/login, returns token + safe user object. */
export function loginRequest(clientId: string, password: string): Promise<ApiResult<{ token: string; user: AccountUser }>> {
  return request<{ token: string; user: AccountUser }>('/auth/login', {
    method: 'POST',
    body: { client_id: clientId, password },
    timeoutMs: 12000,
  });
}

export interface OtpSendResult {
  ok: boolean;
  mobile: string;
  email?: string | null;
  dev_otp: string;
  expires_in: number;
  pin_set: boolean;
  name: string;
  client_id: string;
}

/** POST /api/auth/otp/send - request OTP for a mobile number or Client ID. */
export function sendOtpRequest(payload: {
  mobile?: string;
  client_id?: string;
}): Promise<ApiResult<OtpSendResult>> {
  return request<OtpSendResult>('/auth/otp/send', {
    method: 'POST',
    body: payload,
    timeoutMs: 15000,
  });
}

export interface OtpVerifyResult {
  ok: boolean;
  pin_token: string;
  pin_set: boolean;
  mobile: string;
  user: {
    id: string;
    name: string;
    phone?: string;
    client_id?: string;
    email?: string | null;
  };
}

/** POST /api/auth/otp/verify - verify the 6-digit OTP. */
export function verifyOtpRequest(
  mobile: string,
  otp: string,
): Promise<ApiResult<OtpVerifyResult>> {
  return request<OtpVerifyResult>('/auth/otp/verify', {
    method: 'POST',
    body: { mobile, otp },
    timeoutMs: 15000,
  });
}

/** POST /api/auth/pin/verify - unlock with the 4-digit login PIN. */
export function verifyPinRequest(
  pinToken: string,
  pin: string,
): Promise<ApiResult<{ token: string; user: AccountUser }>> {
  return request<{ token: string; user: AccountUser }>('/auth/pin/verify', {
    method: 'POST',
    body: { pin_token: pinToken, pin },
    timeoutMs: 15000,
  });
}

/** POST /api/auth/pin/set - first-time 4-digit login PIN setup. */
export function setPinRequest(
  pinToken: string,
  pin: string,
): Promise<ApiResult<{ token: string; user: AccountUser }>> {
  return request<{ token: string; user: AccountUser }>('/auth/pin/set', {
    method: 'POST',
    body: { pin_token: pinToken, pin },
    timeoutMs: 15000,
  });
}

/** GET /api/me. */
export async function fetchMe(token: string): Promise<AccountUser | null> {
  const res = await request<{ user: AccountUser }>('/me', { token });
  return res.ok && res.data.user ? res.data.user : null;
}

/** GET /api/funds. */
export async function fetchFunds(token: string): Promise<AccountFunds | null> {
  const res = await request<{ funds: AccountFunds }>('/funds', { token });
  return res.ok && res.data.funds ? res.data.funds : null;
}

/** GET /api/portfolio/summary. */
export async function fetchPortfolioSummary(token: string): Promise<PortfolioSummary | null> {
  const res = await request<PortfolioSummary>('/portfolio/summary', { token, timeoutMs: 15000 });
  return res.ok ? res.data : null;
}

/** GET /api/holdings. */
export async function fetchHoldings(token: string): Promise<{ holdings: HoldingRow[]; totals: any } | null> {
  const res = await request<{ holdings: HoldingRow[]; totals: any }>('/holdings', { token });
  return res.ok ? res.data : null;
}

/** GET /api/positions. */
export async function fetchPositions(token: string): Promise<{ positions: PositionRow[]; totals: any } | null> {
  const res = await request<{ positions: PositionRow[]; totals: any }>('/positions', { token });
  return res.ok ? res.data : null;
}

/** GET /api/orders. */
export async function fetchOrders(token: string): Promise<AccountOrder[] | null> {
  const res = await request<{ orders: AccountOrder[] }>('/orders', { token });
  return res.ok && Array.isArray(res.data.orders) ? res.data.orders : null;
}

/** POST /api/orders (local simulated execution against admin-managed funds/holdings). */
export function placeOrderRequest(
  token: string,
  payload: PlaceOrderPayload,
): Promise<ApiResult<{ ok: boolean; order: AccountOrder }>> {
  return request<{ ok: boolean; order: AccountOrder }>('/orders', {
    method: 'POST',
    token,
    body: payload,
    timeoutMs: 12000,
  });
}

/** POST /api/orders/:id/cancel. */
export function cancelOrderRequest(token: string, orderId: string): Promise<ApiResult<{ ok: boolean }>> {
  return request<{ ok: boolean }>(`/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
    token,
  });
}

/** GET /api/trades. */
export async function fetchTrades(token: string): Promise<AccountTrade[] | null> {
  const res = await request<{ trades: AccountTrade[] }>('/trades', { token });
  return res.ok && Array.isArray(res.data.trades) ? res.data.trades : null;
}

/** GET /api/ledger. */
export async function fetchLedger(token: string): Promise<LedgerRow[] | null> {
  const res = await request<{ ledger: LedgerRow[] }>('/ledger', { token });
  return res.ok && Array.isArray(res.data.ledger) ? res.data.ledger : null;
}

/** GET /api/watchlist (server-managed watchlist for the logged-in user). */
export async function fetchUserWatchlist(token: string): Promise<WatchlistItem[] | null> {
  const res = await request<{ watchlist: WatchlistItem[] }>('/watchlist', { token });
  return res.ok && Array.isArray(res.data.watchlist) ? res.data.watchlist : null;
}

/** POST /api/watchlist. */
export function addWatchlistRequest(token: string, instrumentId: string): Promise<ApiResult<{ ok: boolean; id: string }>> {
  return request<{ ok: boolean; id: string }>('/watchlist', {
    method: 'POST',
    token,
    body: { instrument_id: instrumentId },
  });
}

/** DELETE /api/watchlist/:instrumentId. */
export function removeWatchlistRequest(token: string, instrumentId: string): Promise<ApiResult<{ ok: boolean }>> {
  return request<{ ok: boolean }>(`/watchlist/${encodeURIComponent(instrumentId)}`, {
    method: 'DELETE',
    token,
  });
}

export const formatRupees = (value: number | null | undefined) => {
  const n = Number(value) || 0;
  const sign = n < 0 ? '-' : '';
  return `${sign}₹${Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
};
