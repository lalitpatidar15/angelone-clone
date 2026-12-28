import { useEffect, useMemo, useState } from 'react';
import api from '../lib/api';
import { fmtINR, fmtDate } from '../utils/format';
import { Plus, Search, RefreshCw } from 'lucide-react';

const empty = { user_id: '', instrument_id: '', side: 'BUY', type: 'MARKET', product: 'INTRADAY', qty: 1, price: '' };

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [instruments, setInstruments] = useState([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  // Instruments carry live market prices from the server (refreshed on each poll),
  // so the instrument dropdown and Estimated Value stay current while trading.
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [o, u, i] = await Promise.all([api.get('/admin/orders'), api.get('/admin/users'), api.get('/admin/instruments')]);
      setOrders(o.data.orders || []);
      setUsers((u.data.users || []).filter(x => x.role !== 'admin'));
      setInstruments(i.data.instruments || []);
      setLastUpdated(new Date());
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load(true);
    }, 10000);
    return () => clearInterval(id);
  }, []);

  const filtered = useMemo(() => {
    const s = q.toLowerCase();
    return orders.filter(o => {
      if (status !== 'ALL' && o.status !== status) return false;
      if (!s) return true;
      return (o.symbol || '').toLowerCase().includes(s) || (o.user_name || '').toLowerCase().includes(s) || (o.client_id || '').toLowerCase().includes(s);
    });
  }, [orders, q, status]);

  const selectedInstrument = instruments.find(i => i.id === form.instrument_id);

  const place = async (e) => {
    e.preventDefault();
    setSaving(true); setErr('');
    try {
      const payload = { ...form, qty: Number(form.qty), price: form.type === 'LIMIT' ? Number(form.price) : undefined };
      await api.post('/admin/orders/place', payload);
      setShow(false); setForm(empty); setMsg('Order placed successfully.');
      load(true);
    } catch (e) {
      setErr(e?.response?.data?.error || 'Failed to place order');
    } finally { setSaving(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Orders</h1>
          <p className="page-sub">
            Monitor and place orders across client accounts. Live instrument prices refresh every 10 seconds
            {lastUpdated ? ` · updated ${lastUpdated.toLocaleTimeString('en-IN')}` : ''}.
          </p>
        </div>
        <div className="toolbar">
          <div className="search-input-wrap">
            <Search size={16} className="search-icon" />
            <input className="input" placeholder="Search client or symbol..." value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <select className="select" style={{ width: 150 }} value={status} onChange={e => setStatus(e.target.value)}>
            <option value="ALL">All Status</option>
            <option value="EXECUTED">Executed</option>
            <option value="OPEN">Open</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <button className="btn btn-outline" onClick={() => load()}><RefreshCw size={15} /> Refresh</button>
          <button className="btn btn-primary" onClick={() => { setErr(''); setShow(true); }}><Plus size={16} /> Place Order</button>
        </div>
      </div>

      {msg && <div style={{ marginBottom: 16, padding: '10px 14px', background: '#eaf8f1', color: '#0a8a55', border: '1px solid #cfead9', borderRadius: 6, fontSize: 13 }}>{msg}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Client</th>
                <th>Instrument</th>
                <th>Side</th>
                <th>Type</th>
                <th>Product</th>
                <th className="td-right">Qty</th>
                <th className="td-right">Price</th>
                <th className="td-right">Avg Price</th>
                <th>Status</th>
                <th>Order ID</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="11" className="empty">Loading orders...</td></tr>}
              {!loading && filtered.length === 0 && <tr><td colSpan="11" className="empty">No orders found.</td></tr>}
              {filtered.map(o => (
                <tr key={o.id}>
                  <td style={{ color: 'var(--text-muted)' }}>{fmtDate(o.created_at)}</td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#344054' }}>{o.user_name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{o.client_id}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{o.symbol}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{o.instrument_name}</div>
                  </td>
                  <td><span className={`pill ${o.side === 'BUY' ? 'pill-green' : 'pill-red'}`}>{o.side}</span></td>
                  <td>{o.type}</td>
                  <td><span className="pill pill-gray">{o.product}</span></td>
                  <td className="td-right num">{o.qty}</td>
                  <td className="td-right num">₹{fmtINR(o.price)}</td>
                  <td className="td-right num">₹{fmtINR(o.avg_price || o.price)}</td>
                  <td><span className={`pill ${o.status === 'EXECUTED' ? 'pill-green' : o.status === 'CANCELLED' ? 'pill-gray' : o.status === 'REJECTED' ? 'pill-red' : 'pill-orange'}`}>{o.status}</span></td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 11, fontFamily: 'monospace' }}>{o.id.slice(0, 8)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {show && (
        <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && setShow(false)}>
          <div className="modal" style={{ maxWidth: 640 }}>
            <div className="modal-header">
              <h3 className="modal-title">Place Order (Admin)</h3>
              <button className="btn-ghost" onClick={() => setShow(false)}>✕</button>
            </div>
            <form onSubmit={place}>
              <div className="modal-body">
                {err && <div className="login-error" style={{ marginBottom: 14 }}>{err}</div>}
                <div className="form-grid">
                  <div className="field" style={{ gridColumn: 'span 2' }}>
                    <label>Client</label>
                    <select className="select" value={form.user_id} onChange={e => setForm({ ...form, user_id: e.target.value })} required>
                      <option value="">Select client...</option>
                      {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.client_id}) — ₹{fmtINR(u.funds_available)}</option>)}
                    </select>
                  </div>
                  <div className="field" style={{ gridColumn: 'span 2' }}>
                    <label>Instrument</label>
                    <select className="select" value={form.instrument_id} onChange={e => setForm({ ...form, instrument_id: e.target.value })} required>
                      <option value="">Select instrument...</option>
                      {instruments.map(i => <option key={i.id} value={i.id}>{i.symbol} — {i.name} (LTP ₹{fmtINR(i.ltp)})</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label>Side</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className={`btn ${form.side === 'BUY' ? 'btn-green' : 'btn-outline'}`} style={{ flex: 1 }} onClick={() => setForm({ ...form, side: 'BUY' })}>BUY</button>
                      <button type="button" className={`btn ${form.side === 'SELL' ? 'btn-red' : 'btn-outline'}`} style={{ flex: 1 }} onClick={() => setForm({ ...form, side: 'SELL' })}>SELL</button>
                    </div>
                  </div>
                  <div className="field">
                    <label>Product</label>
                    <select className="select" value={form.product} onChange={e => setForm({ ...form, product: e.target.value })}>
                      <option value="INTRADAY">INTRADAY (MIS)</option>
                      <option value="DELIVERY">DELIVERY (CNC)</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Order Type</label>
                    <select className="select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                      <option value="MARKET">MARKET</option>
                      <option value="LIMIT">LIMIT</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Quantity</label>
                    <input className="input" type="number" min="1" value={form.qty} onChange={e => setForm({ ...form, qty: e.target.value })} required />
                  </div>
                  {form.type === 'LIMIT' && (
                    <div className="field">
                      <label>Limit Price</label>
                      <input className="input" type="number" step="0.05" min="0" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required />
                    </div>
                  )}
                  <div className="field">
                    <label>Estimated Value</label>
                    <div className="input" style={{ background: '#f7f8fa', color: '#344054', display: 'flex', alignItems: 'center' }}>
                      ₹{fmtINR((Number(form.qty) || 0) * (form.type === 'LIMIT' ? Number(form.price || 0) : Number(selectedInstrument?.ltp || 0)))}
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShow(false)}>Cancel</button>
                <button type="submit" className={`btn ${form.side === 'BUY' ? 'btn-green' : 'btn-red'}`} disabled={saving}>{saving ? 'Placing...' : `${form.side} Order`}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
