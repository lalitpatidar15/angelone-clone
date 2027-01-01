import { useEffect, useState } from 'react';
import {
  PlugZap,
  RefreshCw,
  Save,
  Trash2,
  Wifi,
  WifiOff,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Loader2,
  Search,
} from 'lucide-react';
import api from '../lib/api';

const EMPTY_FORM = {
  apiKey: 'SMgJpWWh', // Hardcoded API key fallback
  clientCode: '',
  password: '',
  totpSecret: '',
  jwtToken: '',
  refreshToken: '',
  localIp: '127.0.0.1',
  publicIp: '127.0.0.1',
  mac: '00:00:00:00:00:00',
};

const EMPTY_ORDER = {
  userId: '',
  segment: 'NSE_EQ',
  exchange: 'NSE',
  symbol: '',
  name: '',
  instrument_id: '',
  ltp: '',
  side: '',
  type: '',
  product: '',
  qty: '',
  price: '',
};

const SEGMENTS = [
  { value: 'NSE_EQ', label: 'NSE Equity', exchange: 'NSE', segment: 'EQ' },
  { value: 'BSE_EQ', label: 'BSE Equity', exchange: 'BSE', segment: 'EQ' },
  { value: 'NFO_FO', label: 'NSE F&O (Futures / Options)', exchange: 'NFO', segment: 'FO' },
  { value: 'CDS', label: 'NSE Currency Derivatives', exchange: 'CDS', segment: 'CDS' },
  { value: 'MCX', label: 'MCX Commodity', exchange: 'MCX', segment: 'COMMODITY' },
  { value: 'BFO', label: 'BSE F&O', exchange: 'BFO', segment: 'FO' },
  { value: 'BCD', label: 'BSE Currency Derivatives', exchange: 'BCD', segment: 'CDS' },
];

const PRODUCTS = [
  { value: 'INTRADAY', label: 'INTRADAY (Intraday equity)' },
  { value: 'MIS', label: 'MIS (Margin Intraday)' },
  { value: 'DELIVERY', label: 'DELIVERY (Equity delivery)' },
  { value: 'CNC', label: 'CNC (Cash & Carry)' },
  { value: 'NRML', label: 'NRML (Normal / Carry forward)' },
  { value: 'CO', label: 'CO (Cover Order)' },
  { value: 'BO', label: 'BO (Bracket Order)' },
  { value: 'MTF', label: 'MTF (Margin Trading Facility)' },
];

const ORDER_TYPES = ['MARKET', 'LIMIT', 'SL', 'SL-M'];

const SECRET_FIELDS = ['apiKey', 'password', 'totpSecret', 'jwtToken', 'refreshToken'];

const HARDCODED_API_KEY = 'SMgJpWWh';

export default function AngelOne() {
  const [status, setStatus] = useState(null);
  const [feed, setFeed] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [orderForm, setOrderForm] = useState(EMPTY_ORDER);
  const [instruments, setInstruments] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [notice, setNotice] = useState(null); // { type: 'ok' | 'err', text }
  const [testResult, setTestResult] = useState(null); // { ok, text }

  const applyStatus = (data, { keepSecrets = false } = {}) => {
    setStatus(data);
    setForm((prev) => ({
      ...prev,
      apiKey: keepSecrets ? prev.apiKey : '',
      password: keepSecrets ? prev.password : '',
      totpSecret: keepSecrets ? prev.totpSecret : '',
      jwtToken: keepSecrets ? prev.jwtToken : '',
      refreshToken: keepSecrets ? prev.refreshToken : '',
      clientCode: data?.clientCode || prev.clientCode || '',
      localIp: data?.localIp || '127.0.0.1',
      publicIp: data?.publicIp || '127.0.0.1',
      mac: data?.mac || '00:00:00:00:00:00',
    }));
  };

  const loadFeed = async () => {
    try {
      const res = await api.get('/market/live/status');
      setFeed(res.data || null);
    } catch {
      setFeed(null);
    }
  };

  const loadInstruments = async () => {
    try {
      const res = await api.get('/admin/instruments');
      setInstruments(Array.isArray(res.data?.instruments) ? res.data.instruments : []);
    } catch {
      setInstruments([]);
    }
  };

  const load = async () => {
    setLoading(true);
    setNotice(null);
    try {
      const res = await api.get('/admin/angel');
      applyStatus(res.data);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err?.response?.data?.error || err?.message || 'Could not load Angel One settings.',
      });
    } finally {
      setLoading(false);
    }
    loadFeed();
  };

  useEffect(() => {
    load();
    loadInstruments();
  }, []);

  const segmentDef = SEGMENTS.find((s) => s.value === orderForm.segment) || SEGMENTS[0];

  const runInstrumentSearch = async (e) => {
    if (e) e.preventDefault();
    const q = searchQuery.trim();
    setSearchError(null);
    if (!q) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await api.get('/market/live/search', {
        params: { q, exchange: segmentDef.exchange },
      });
      const live = Array.isArray(res.data?.results) ? res.data.results : [];
      const needle = q.toLowerCase();
      const local = instruments
        .filter(
          (i) =>
            (!i.exchange || i.exchange.toUpperCase() === segmentDef.exchange) &&
            `${i.symbol} ${i.name}`.toLowerCase().includes(needle),
        )
        .map((i) => ({
          symbol: i.symbol,
          tradingSymbol: i.symbol,
          exchange: i.exchange,
          name: i.name,
          instrumentType: i.segment,
          lotSize: i.lot_size,
          ltp: i.ltp,
          id: i.id,
        }));
      const seen = new Set();
      const merged = [...local, ...live].filter((r) => {
        const key = `${r.symbol}|${r.exchange}`;
        if (!r.symbol || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      setSearchResults(merged.slice(0, 20));
      if (!merged.length) setSearchError('No instruments found. You can still enter the symbol manually below.');
    } catch (err) {
      const needle = q.toLowerCase();
      const local = instruments
        .filter((i) => `${i.symbol} ${i.name}`.toLowerCase().includes(needle))
        .slice(0, 20);
      setSearchResults(local);
      setSearchError(
        local.length
          ? null
          : err?.response?.data?.error || 'Search failed. Enter the symbol manually below.',
      );
    } finally {
      setSearching(false);
    }
  };

  const selectInstrument = (r) => {
    setOrderForm((prev) => ({
      ...prev,
      instrument_id: r.id || '',
      symbol: String(r.symbol || '').toUpperCase(),
      name: r.name || '',
      ltp: r.ltp ? String(r.ltp) : prev.ltp,
    }));
  };

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const buildPayload = () => {
    const payload = {
      clientCode: form.clientCode.trim(),
      localIp: form.localIp.trim(),
      publicIp: form.publicIp.trim(),
      mac: form.mac.trim(),
    };
    for (const key of SECRET_FIELDS) {
      if (form[key].trim()) payload[key] = form[key].trim();
    }
    // Use hardcoded API key if no API key provided
    if (!payload.apiKey) payload.apiKey = HARDCODED_API_KEY;
    return payload;
  };

  const onSave = async (e) => {
    e.preventDefault();
    setNotice(null);
    setTestResult(null);
    if (!form.clientCode.trim()) {
      setNotice({ type: 'err', text: 'Client Code is required.' });
      return;
    }
    setSaving(true);
    try {
      const res = await api.put('/admin/angel', buildPayload());
      applyStatus(res.data);
      setNotice({ type: 'ok', text: res.data?.message || 'Angel One credentials saved.' });
      loadFeed();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err?.response?.data?.error || err?.message || 'Could not save Angel One settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const onTest = async () => {
    setNotice(null);
    setTestResult(null);
    setTesting(true);
    try {
      const res = await api.post('/admin/angel/test', buildPayload());
      setTestResult({
        ok: !!res.data?.ok,
        text: res.data?.message || res.data?.error || (res.data?.ok ? 'Connected.' : 'Connection failed.'),
      });
    } catch (err) {
      setTestResult({
        ok: false,
        text: err?.response?.data?.error || err?.message || 'Connection test failed.',
      });
    } finally {
      setTesting(false);
    }
  };

  const onRemove = async () => {
    if (!window.confirm('Remove saved Angel One credentials and switch back to the public fallback feed?')) return;
    setNotice(null);
    setTestResult(null);
    setRemoving(true);
    try {
      const res = await api.delete('/admin/angel');
      applyStatus(res.data);
      setNotice({ type: 'ok', text: res.data?.message || 'Angel One credentials removed.' });
      loadFeed();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err?.response?.data?.error || err?.message || 'Could not remove Angel One settings.',
      });
    } finally {
      setRemoving(false);
    }
  };

  const placeOrder = async () => {
    const { userId, symbol, instrument_id, side, type, product, qty, price, ltp, name } = orderForm || {};
    if (!userId || !symbol || !side || !type || !product) {
      setNotice({ type: 'err', text: 'User, instrument, side, order type and product are required.' });
      return;
    }
    if ((type === 'LIMIT' || type === 'SL') && !price) {
      setNotice({ type: 'err', text: 'Price is required for LIMIT / SL orders.' });
      return;
    }
    const userText = userId.trim();
    const isClientId = /^[A-Za-z]\d{5,}$/.test(userText);
    setSaving(true);
    try {
      const body = {
        user_id: isClientId ? undefined : userText,
        client_id: isClientId ? userText.toUpperCase() : undefined,
        instrument_id: instrument_id || undefined,
        symbol: symbol.trim().toUpperCase(),
        exchange: segmentDef.exchange,
        segment: segmentDef.segment,
        name: name || undefined,
        ltp: ltp ? Number(ltp) : undefined,
        side: String(side).toUpperCase(),
        type: String(type).toUpperCase(),
        product: String(product).toUpperCase(),
        qty: Number(qty),
        price: price ? Number(price) : undefined,
      };
      const res = await api.post('/admin/orders/place', body);
      const o = res.data?.order;
      setNotice({
        type: 'ok',
        text: `Order placed: ${o?.side || ''} ${o?.qty || qty} ${o?.symbol || symbol} (${o?.exchange || segmentDef.exchange}) ${o?.product || product} @ ₹${o?.avg_price ?? price ?? o?.price ?? 'mkt'}`,
      });
      loadFeed();
      loadInstruments();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err?.response?.data?.error || err?.message || 'Order failed.',
      });
    } finally {
      setSaving(false);
    }
  };

  const isAngelFeed = feed?.source === 'angel_one';
  const angelConfigured = !!status?.configured;
  const feedConnected = !!feed?.connected;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Angel One Connector</h1>
          <p className="page-sub">
            Connect your Angel One SmartAPI account for live quotes, charts, option chain and scrip search.
          </p>
        </div>
        <div className="toolbar">
          <button className="btn btn-outline" type="button" onClick={load} disabled={loading}>
            <RefreshCw size={15} /> {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={notice.type === 'err' ? 'login-error' : undefined}
          style={
            notice.type === 'ok'
              ? {
                  background: '#eaf8f1',
                  color: '#0a7a4b',
                  border: '1px solid #bfe6d2',
                  borderRadius: 6,
                  padding: '10px 14px',
                  fontSize: 13,
                  marginBottom: 16,
                }
              : { marginBottom: 16 }
          }
        >
          {notice.text}
        </div>
      )}

      <div className="card section-gap">
        <div className="card-header">
          <h3 className="card-title">Connection status</h3>
          <span className={`pill ${angelConfigured ? 'pill-green' : 'pill-gray'}`}>
            {angelConfigured ? 'Configured' : 'Not configured'}
          </span>
        </div>
        <div className="card-body">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 16,
            }}
          >
            <div>
              <div className="stat-label">Active market-data feed</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
                {feedConnected ? <Wifi size={16} color="#0a8a55" /> : <WifiOff size={16} color="#c53f3f" />}
                {isAngelFeed
                  ? 'Angel One SmartAPI (live)'
                  : feed?.source === 'yahoo_finance'
                    ? 'Yahoo Finance / Groww public fallback'
                    : feed?.source || 'Unknown'}
              </div>
              <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                {feed?.angelOne?.message || feed?.message || '—'}
              </div>
            </div>

            <div>
              <div className="stat-label">Credentials source</div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>
                {status?.source === 'admin'
                  ? 'Admin panel (MongoDB)'
                  : status?.source === 'env'
                    ? 'Server environment variables'
                    : 'None'}
              </div>
              <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                {status?.updated_at
                  ? `Saved ${new Date(status.updated_at).toLocaleString('en-IN')}${status.updated_by ? ` by ${status.updated_by}` : ''}`
                  : 'Enter credentials below to connect.'}
              </div>
            </div>

            <div>
              <div className="stat-label">Saved credentials</div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>
                {status?.clientCode ? `Client: ${status.clientCode}` : 'Client Code not set'}
              </div>
              <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                API key: {status?.hasApiKey ? status.apiKey : 'not saved'} · PIN/password:{' '}
                {status?.hasPassword ? 'saved' : 'not saved'} · TOTP: {status?.hasTotpSecret ? 'saved' : 'not saved'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Admin Order Placement Form */}
      <div className="card section-gap">
        <div className="card-header">
          <h3 className="card-title">Place Order (Admin Control)</h3>
          <span className="pill pill-red">All segments: Equity, F&amp;O, Currency, Commodity</span>
        </div>
        <form className="card-body" onSubmit={(e) => { e.preventDefault(); placeOrder(); }}>
          <div className="form-grid">
            <div className="field">
              <label>User ID / Client ID *</label>
              <input
                className="input"
                value={orderForm.userId}
                onChange={(e) => setOrderForm({ ...orderForm, userId: e.target.value })}
                placeholder="e.g. R123456 or user UUID"
                autoComplete="off"
                required
              />
            </div>
            <div className="field">
              <label>Segment / Exchange *</label>
              <select
                className="input"
                value={orderForm.segment}
                onChange={(e) => {
                  const def = SEGMENTS.find((s) => s.value === e.target.value) || SEGMENTS[0];
                  setOrderForm({
                    ...orderForm,
                    segment: def.value,
                    exchange: def.exchange,
                    instrument_id: '',
                    symbol: '',
                    name: '',
                    ltp: '',
                  });
                  setSearchResults([]);
                  setSearchError(null);
                }}>
                {SEGMENTS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label>Search instrument in {segmentDef.label} (live API)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      runInstrumentSearch();
                    }
                  }}
                  placeholder="e.g. RELIANCE, NIFTY24FEB25000CE, CRUDEOIL, USDINR"
                  autoComplete="off"
                />
                <button className="btn btn-outline" type="button" onClick={runInstrumentSearch} disabled={searching}>
                  {searching ? <Loader2 size={15} /> : <Search size={15} />} Search
                </button>
              </div>
              {searchError && <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>{searchError}</div>}
              {searchResults.length > 0 && (
                <div style={{ maxHeight: 180, overflowY: 'auto', border: '1px solid #ddd', borderRadius: 6, marginTop: 8 }}>
                  {searchResults.map((r) => (
                    <button
                      key={`${r.symbol}-${r.exchange}`}
                      type="button"
                      onClick={() => selectInstrument(r)}
                      style={{
                        display: 'flex',
                        width: '100%',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '8px 10px',
                        border: 0,
                        borderBottom: '1px solid #eee',
                        background: orderForm.symbol === r.symbol ? '#eef2ff' : '#fff',
                        cursor: 'pointer',
                        textAlign: 'left',
                        fontSize: 12,
                      }}>
                      <span><strong>{r.symbol}</strong> · {r.exchange} {r.instrumentType ? `· ${r.instrumentType}` : ''}</span>
                      <span className="muted">{r.name}{r.ltp ? ` · ₹${r.ltp}` : ''}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="field">
              <label>Symbol *</label>
              <input
                className="input"
                value={orderForm.symbol}
                onChange={(e) => setOrderForm({ ...orderForm, symbol: e.target.value.toUpperCase(), instrument_id: '' })}
                placeholder="e.g. RELIANCE / CRUDEOIL / NIFTY24FEB25000CE"
                autoComplete="off"
                required
              />
            </div>
            <div className="field">
              <label>Exchange / Segment</label>
              <input
                className="input"
                value={`${segmentDef.exchange} / ${segmentDef.segment}`}
                readOnly
              />
            </div>
            <div className="field">
              <label>Reference LTP (for new / non-equity symbols)</label>
              <input
                className="input"
                type="number"
                value={orderForm.ltp}
                onChange={(e) => setOrderForm({ ...orderForm, ltp: e.target.value })}
                min="0"
                step="0.05"
                placeholder="Fetched automatically when available"
              />
            </div>
            <div className="field">
              <label>Side *</label>
              <select
                className="input"
                value={orderForm.side}
                onChange={(e) => setOrderForm({ ...orderForm, side: e.target.value })}
                required>
                <option value="">-- Select Side --</option>
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
            </div>
            <div className="field">
              <label>Order Type *</label>
              <select
                className="input"
                value={orderForm.type}
                onChange={(e) => setOrderForm({ ...orderForm, type: e.target.value })}
                required>
                <option value="">-- Select Type --</option>
                {ORDER_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Product *</label>
              <select
                className="input"
                value={orderForm.product}
                onChange={(e) => setOrderForm({ ...orderForm, product: e.target.value })}
                required>
                <option value="">-- Select Product --</option>
                {PRODUCTS.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Quantity / Lots *</label>
              <input
                className="input"
                type="number"
                value={orderForm.qty}
                onChange={(e) => setOrderForm({ ...orderForm, qty: e.target.value })}
                min="1"
                required
              />
            </div>
            <div className="field">
              <label>Price (LIMIT / SL orders)</label>
              <input
                className="input"
                type="number"
                value={orderForm.price}
                onChange={(e) => setOrderForm({ ...orderForm, price: e.target.value })}
                min="0"
                step="0.05"
                placeholder="Leave blank for MARKET / SL-M orders"
              />
            </div>
          </div>

          <div className="toolbar" style={{ marginTop: 14 }}>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? <Loader2 size={15} /> : <Save size={15} />}
              {saving ? 'Placing...' : 'Place Order'}
            </button>
            <button
              className="btn btn-outline"
              type="button"
              onClick={() => {
                setOrderForm(EMPTY_ORDER);
                setSearchQuery('');
                setSearchResults([]);
                setSearchError(null);
              }}
              disabled={saving}>
              {saving ? <Loader2 size={15} /> : <RefreshCw size={15} />}
              {saving ? 'Resetting...' : 'Reset'}
            </button>
          </div>
        </form>
      </div>

      <div className="card section-gap">
        <div className="card-header">
          <h3 className="card-title">Angel One SmartAPI credentials</h3>
          <span className="pill pill-blue">Read-only market data</span>
        </div>
        <form className="card-body" onSubmit={onSave}>
          <div className="form-grid">
            <div className="field">
              <label>Client Code *</label>
              <input
                className="input"
                value={form.clientCode}
                onChange={setField('clientCode')}
                placeholder="e.g. A123456"
                autoComplete="off"
                required
              />
            </div>
            <div className="field">
              <label>API Key *</label>
              <input
                className="input"
                type="password"
                value={form.apiKey}
                onChange={setField('apiKey')}
                placeholder={status?.hasApiKey ? `Saved (${status.apiKey}) — leave blank to keep` : 'Angel One SmartAPI API key'}
                autoComplete="new-password"
              />
            </div>
            <div className="field">
              <label>PIN / Password *</label>
              <input
                className="input"
                type="password"
                value={form.password}
                onChange={setField('password')}
                placeholder={status?.hasPassword ? 'Saved — leave blank to keep' : 'Trading PIN / password'}
                autoComplete="new-password"
              />
            </div>
            <div className="field">
              <label>TOTP Secret (Base32) *</label>
              <input
                className="input"
                type="password"
                value={form.totpSecret}
                onChange={setField('totpSecret')}
                placeholder={status?.hasTotpSecret ? 'Saved — leave blank to keep' : 'Base32 TOTP secret from Angel One'}
                autoComplete="new-password"
              />
            </div>
            <div className="field">
              <label>JWT Token (optional)</label>
              <input
                className="input"
                type="password"
                value={form.jwtToken}
                onChange={setField('jwtToken')}
                placeholder={status?.hasJwtToken ? 'Saved — leave blank to keep' : 'Optional existing JWT token'}
                autoComplete="new-password"
              />
            </div>
            <div className="field">
              <label>Refresh Token (optional)</label>
              <input
                className="input"
                type="password"
                value={form.refreshToken}
                onChange={setField('refreshToken')}
                placeholder={status?.hasRefreshToken ? 'Saved — leave blank to keep' : 'Optional refresh token'}
                autoComplete="new-password"
              />
            </div>
            <div className="field">
              <label>Client Local IP</label>
              <input className="input" value={form.localIp} onChange={setField('localIp')} placeholder="127.0.0.1" />
            </div>
            <div className="field">
              <label>Client Public IP</label>
              <input className="input" value={form.publicIp} onChange={setField('publicIp')} placeholder="127.0.0.1" />
            </div>
            <div className="field">
              <label>MAC Address</label>
              <input className="input" value={form.mac} onChange={setField('mac')} placeholder="00:00:00:00:00:00" />
            </div>
          </div>

          <p className="muted" style={{ fontSize: 12, margin: '14px 0 0', lineHeight: 1.6 }}>
            Enter API Key, Client Code and either PIN/Password + TOTP Secret, or a Refresh/JWT token.
            Leave secret fields blank when updating to keep the previously saved value.
          </p>

          {testResult && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginTop: 14,
                padding: '10px 12px',
                borderRadius: 6,
                fontSize: 13,
                background: testResult.ok ? '#eaf8f1' : '#fdecec',
                color: testResult.ok ? '#0a7a4b' : '#c53f3f',
                border: `1px solid ${testResult.ok ? '#bfe6d2' : '#f7d6d6'}`,
              }}
            >
              {testResult.ok ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
              <span>{testResult.text}</span>
            </div>
          )}

          <div className="toolbar" style={{ marginTop: 18 }}>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? <Loader2 size={15} /> : <Save size={15} />}
              {saving ? 'Saving...' : 'Save & Connect'}
            </button>
            <button className="btn btn-outline" type="button" onClick={onTest} disabled={testing}>
              {testing ? <Loader2 size={15} /> : <PlugZap size={15} />}
              {testing ? 'Testing...' : 'Test Connection'}
            </button>
            <button className="btn btn-outline" type="button" onClick={onRemove} disabled={removing || !status?.configured}>
              {removing ? <Loader2 size={15} /> : <Trash2 size={15} />}
              {removing ? 'Removing...' : 'Disconnect'}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={16} /> How the connector works
            </span>
          </h3>
        </div>
        <div className="card-body" style={{ fontSize: 13, color: '#556070', lineHeight: 1.8 }}>
          <div>
            • Credentials are stored server-side in MongoDB and used only for read-only Angel One SmartAPI
            market data: live quotes, historical/intraday candles, option chain and scrip search.
          </div>
          <div>
            • Orders, trades, positions, holdings, funds and statements remain controlled by the admin panel
            and this app&apos;s database — the connector never places orders on Angel One.
          </div>
          <div>
            • When Angel One is not connected or a request fails, the server automatically falls back to the
            public Yahoo Finance / Groww feeds so the mobile app and dashboard keep working.
          </div>
          <div>
            • After saving, use <strong>Test Connection</strong> to verify the login. If the client is
            already connected, the mobile app and admin market pages switch to Angel One data on the next
            refresh.
          </div>
        </div>
      </div>
    </div>
  );
}
