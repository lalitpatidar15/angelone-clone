import { useEffect, useMemo, useState } from 'react';
import api from '../lib/api';
import { fmtINR, fmtDate } from '../utils/format';
import { RefreshCw, Search } from 'lucide-react';

export default function Trades() {
  const [trades, setTrades] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/trades');
      setTrades(res.data.trades || []);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const s = q.toLowerCase();
    return trades.filter(t => !s || t.symbol.toLowerCase().includes(s) || t.user_name.toLowerCase().includes(s) || t.client_id.toLowerCase().includes(s));
  }, [trades, q]);

  const turnover = filtered.reduce((a, t) => a + Number(t.price) * Number(t.qty), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Trade Book</h1>
          <p className="page-sub">Executed trades and statement view for all clients.</p>
        </div>
        <div className="toolbar">
          <div className="search-input-wrap">
            <Search size={16} className="search-icon" />
            <input className="input" placeholder="Search client or symbol..." value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <button className="btn btn-outline" onClick={load}><RefreshCw size={15} /> Refresh</button>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div className="stat-card">
          <div className="stat-label"><span>Total Trades</span></div>
          <div className="stat-value">{filtered.length}</div>
          <div className="stat-delta muted">Executed trade entries</div>
        </div>
        <div className="stat-card">
          <div className="stat-label"><span>Gross Turnover</span></div>
          <div className="stat-value">₹{fmtINR(turnover)}</div>
          <div className="stat-delta muted">Value of filtered trades</div>
        </div>
        <div className="stat-card">
          <div className="stat-label"><span>Buy / Sell</span></div>
          <div className="stat-value" style={{ fontSize: 22 }}>
            <span className="pos">{filtered.filter(t => t.side === 'BUY').length} Buy</span>
            <span style={{ color: '#c8ced8', margin: '0 8px' }}>/</span>
            <span className="neg">{filtered.filter(t => t.side === 'SELL').length} Sell</span>
          </div>
          <div className="stat-delta muted">Trade side breakdown</div>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Client</th>
                <th>Instrument</th>
                <th>Side</th>
                <th>Product</th>
                <th className="td-right">Qty</th>
                <th className="td-right">Price</th>
                <th className="td-right">Value</th>
                <th>Trade ID</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="9" className="empty">Loading trades...</td></tr>}
              {!loading && filtered.length === 0 && <tr><td colSpan="9" className="empty">No trades found.</td></tr>}
              {filtered.map(t => (
                <tr key={t.id}>
                  <td style={{ color: 'var(--text-muted)' }}>{fmtDate(t.created_at)}</td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#344054' }}>{t.user_name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.client_id}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{t.symbol}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.instrument_name}</div>
                  </td>
                  <td><span className={`pill ${t.side === 'BUY' ? 'pill-green' : 'pill-red'}`}>{t.side}</span></td>
                  <td><span className="pill pill-gray">{t.product}</span></td>
                  <td className="td-right num">{t.qty}</td>
                  <td className="td-right num">₹{fmtINR(t.price)}</td>
                  <td className="td-right num">₹{fmtINR(Number(t.price) * Number(t.qty))}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 11, fontFamily: 'monospace' }}>{t.id.slice(0, 8)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
