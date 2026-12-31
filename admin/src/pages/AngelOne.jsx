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

const SECRET_FIELDS = ['apiKey', 'password', 'totpSecret', 'jwtToken', 'refreshToken'];

const HARDCODED_API_KEY = 'SMgJpWWh';

export default function AngelOne() {
  const [status, setStatus] = useState(null);
  const [feed, setFeed] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [orderForm, setOrderForm] = useState({
    user_id: '',
    instrument_id: '',
    side: '',
    type: '',
    product: '',
    qty: '',
    price: '',
  });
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
  }, []);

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
    const { user_id, instrument_id, side, type, product, qty, price } = orderForm || {};
    if (!user_id || !instrument_id || !side || !type || !product) {
      setNotice({ type: 'err', text: 'All fields required except price.' });
      return;
    }
    setSaving(true);
    try {
      const res = await api.post('/admin/orders/place', {
        user_id,
        instrument_id,
        side: String(side).toUpperCase(),
        type: String(type).toUpperCase(),
        product: String(product).toUpperCase(),
        qty: Number(qty),
        price: price ? Number(price) : null,
      });
      setNotice({ type: 'ok', text: 'Order placed successfully: ' + (res.data.ok ? 'OK' : res.data.error) });
      loadFeed();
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
          <span className="pill pill-red">Admin only - places order on behalf of user</span>
        </div>
        <form className="card-body" onSubmit={(e) => { e.preventDefault(); placeOrder(); }}>
          <div className="form-grid">
            <div className="field">
              <label>User ID *</label>
              <input
                className="input"
                value={orderForm?.user_id || ''}
                onChange={(e) => setOrderForm({ ...orderForm, user_id: e.target.value })}
                placeholder="e.g. R123456"
                autoComplete="off"
                required
              />
            </div>
            <div className="field">
              <label>Instrument ID *</label>
              <input
                className="input"
                value={orderForm?.instrument_id || ''}
                onChange={(e) => setOrderForm({ ...orderForm, instrument_id: e.target.value })}
                placeholder="e.g. NIFTY24MAY18500CE"
                autoComplete="off"
                required
              />
            </div>
            <div className="field">
              <label>Side *</label>
              <select
                className="input"
                value={orderForm?.side || ''}
                onChange={(e) => setOrderForm({ ...orderForm, side: e.target.value })}
                required>
                <option value="">-- Select Side --</option>
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
            </div>
            <div className="field">
              <label>Type *</label>
              <select
                className="input"
                value={orderForm?.type || ''}
                onChange={(e) => setOrderForm({ ...orderForm, type: e.target.value })}
                required>
                <option value="">-- Select Type --</option>
                <option value="MARKET">MARKET</option>
                <option value="LIMIT">LIMIT</option>
              </select>
            </div>
            <div className="field">
              <label>Product *</label>
              <select
                className="input"
                value={orderForm?.product || ''}
                onChange={(e) => setOrderForm({ ...orderForm, product: e.target.value })}
                required>
                <option value="">-- Select Product --</option>
                <option value="INTRADAY">INTRADAY</option>
                <option value="DELIVERY">DELIVERY</option>
              </select>
            </div>
            <div className="field">
              <label>Quantity *</label>
              <input
                className="input"
                type="number"
                value={orderForm?.qty || ''}
                onChange={(e) => setOrderForm({ ...orderForm, qty: e.target.value })}
                min="1"
                required
              />
            </div>
            <div className="field">
              <label>Price (for LIMIT orders)</label>
              <input
                className="input"
                type="number"
                value={orderForm?.price || ''}
                onChange={(e) => setOrderForm({ ...orderForm, price: e.target.value })}
                min="0"
                step="0.05"
                placeholder="Leave blank for MARKET order"
              />
            </div>
          </div>

          <div className="toolbar" style={{ marginTop: 14 }}>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? <Loader2 size={15} /> : <Save size={15} />}
              {saving ? 'Placing...' : 'Place Order'}
            </button>
            <button className="btn btn-outline" type="button" onClick={() => setOrderForm(EMPTY_FORM)} disabled={saving}>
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
