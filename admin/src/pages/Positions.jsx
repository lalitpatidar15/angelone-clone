import { useEffect, useMemo, useState } from 'react';
import api from '../lib/api';
import { fmtINR, signNum, pnlClass } from '../utils/format';
import { RefreshCw, Search } from 'lucide-react';

export default function Positions() {
  const [positions, setPositions] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  // The server refreshes instrument LTPs from live market data before responding.
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/admin/positions');
      setPositions(res.data.positions || []);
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
    return positions.filter(p => !s || p.symbol.toLowerCase().includes(s) || p.user_name.toLowerCase().includes(s) || p.client_id.toLowerCase().includes(s));
  }, [positions, q]);

  const totals = useMemo(() => {
    return filtered.reduce((acc, p) => {
      acc.pnl += Number(p.pnl || 0);
      acc.value += Number(p.ltp || 0) * Number(p.qty || 0);
      return acc;
    }, { pnl: 0, value: 0 });
  }, [filtered]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Positions</h1>
          <p className="page-sub">
            Monitor and control open positions across all clients. Live LTPs auto-refresh every 10 seconds
            {lastUpdated ? ` · updated ${lastUpdated.toLocaleTimeString('en-IN')}` : ''}.
          </p>
        </div>
        <div className="toolbar">
          <div className="search-input-wrap">
            <Search size={16} className="search-icon" />
            <input className="input" placeholder="Search client or symbol..." value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <button className="btn btn-outline" onClick={() => load()}><RefreshCw size={15} /> Refresh</button>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div className="stat-card">
          <div className="stat-label"><span>Open Positions</span></div>
          <div className="stat-value">{filtered.length}</div>
          <div className="stat-delta muted">Across filtered clients</div>
        </div>
        <div className="stat-card">
          <div className="stat-label"><span>Total Market Value</span></div>
          <div className="stat-value">₹{fmtINR(totals.value)}</div>
          <div className="stat-delta muted">Current value of open positions</div>
        </div>
        <div className="stat-card">
          <div className="stat-label"><span>Total P&amp;L</span></div>
          <div className={`stat-value ${pnlClass(totals.pnl)}`}>{signNum(totals.pnl)}</div>
          <div className="stat-delta muted">Unrealised P&amp;L</div>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Instrument</th>
                <th>Product</th>
                <th>Side</th>
                <th className="td-right">Qty</th>
                <th className="td-right">Avg Price</th>
                <th className="td-right">LTP</th>
                <th className="td-right">Current Value</th>
                <th className="td-right">P&amp;L</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="9" className="empty">Loading positions...</td></tr>}
              {!loading && filtered.length === 0 && <tr><td colSpan="9" className="empty">No open positions.</td></tr>}
              {filtered.map(p => (
                <tr key={p.id}>
                  <td>
                    <div style={{ fontWeight: 600, color: '#344054' }}>{p.user_name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.client_id}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{p.symbol}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.instrument_name}</div>
                  </td>
                  <td><span className="pill pill-gray">{p.product}</span></td>
                  <td><span className={`pill ${p.side === 'LONG' ? 'pill-green' : 'pill-red'}`}>{p.side}</span></td>
                  <td className="td-right num">{p.qty}</td>
                  <td className="td-right num">₹{fmtINR(p.avg_price)}</td>
                  <td className="td-right num">₹{fmtINR(p.ltp)}</td>
                  <td className="td-right num">₹{fmtINR(Number(p.ltp) * Number(p.qty))}</td>
                  <td className={`td-right num ${pnlClass(p.pnl)}`} style={{ fontWeight: 700 }}>{signNum(p.pnl)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
