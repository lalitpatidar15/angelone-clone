import { useEffect, useState } from 'react';
import api from '../lib/api';
import { fmtINR, fmtCompact, pnlClass, signNum } from '../utils/format';
import { Users, ShoppingBag, ArrowLeftRight, Briefcase, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const chartData = [
  { time: '9:15', value: 22120 },
  { time: '9:45', value: 22180 },
  { time: '10:15', value: 22140 },
  { time: '10:45', value: 22260 },
  { time: '11:15', value: 22310 },
  { time: '11:45', value: 22280 },
  { time: '12:15', value: 22350 },
  { time: '12:45', value: 22320 },
  { time: '13:15', value: 22410 },
  { time: '13:45', value: 22380 },
  { time: '14:15', value: 22440 },
  { time: '14:45', value: 22410 },
  { time: '15:15', value: 22456 },
];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [s, o, p] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/orders'),
        api.get('/admin/positions'),
      ]);
      setStats(s.data.stats);
      setOrders((o.data.orders || []).slice(0, 8));
      setPositions((p.data.positions || []).slice(0, 6));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const cards = [
    { label: 'Total Clients', value: stats?.users ?? '-', icon: Users, color: '#3f5bd9', bg: '#eef2ff', delta: 'Active registered clients' },
    { label: 'Total Orders', value: stats?.orders ?? '-', icon: ShoppingBag, color: '#0f9d6a', bg: '#eaf8f1', delta: 'All time orders placed' },
    { label: 'Trade Volume', value: stats ? `₹${fmtCompact(stats.volume)}` : '-', icon: ArrowLeftRight, color: '#e08a00', bg: '#fff7e6', delta: 'Gross traded value' },
    { label: 'Open Positions', value: stats?.openPositions ?? '-', icon: Briefcase, color: '#e45555', bg: '#fdecec', delta: 'Currently open positions' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">Overview of platform activity, orders and positions.</p>
        </div>
        <div className="toolbar">
          <button className="btn btn-outline" onClick={load}>Refresh</button>
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div className="stat-card" key={c.label}>
              <div className="stat-label">
                <span>{c.label}</span>
                <span style={{ width: 30, height: 30, borderRadius: 8, background: c.bg, color: c.color, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={16} />
                </span>
              </div>
              <div className="stat-value">{loading ? '—' : c.value}</div>
              <div className="stat-delta muted">{c.delta}</div>
            </div>
          );
        })}
      </div>

      <div className="split section-gap">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Market Overview</h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>NIFTY 50 intraday movement (simulated)</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--green)', fontWeight: 600, fontSize: 13 }}>
              <TrendingUp size={16} /> 22,456.80 <span style={{ fontSize: 12 }}>+0.64%</span>
            </div>
          </div>
          <div className="card-body" style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="niftyFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3f5bd9" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#3f5bd9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#edf0f5" vertical={false} />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#8a93a1' }} axisLine={false} tickLine={false} />
                <YAxis domain={['dataMin - 40', 'dataMax + 40']} tick={{ fontSize: 11, fill: '#8a93a1' }} axisLine={false} tickLine={false} width={55} />
                <Tooltip contentStyle={{ borderRadius: 6, border: '1px solid #e6e8ee', fontSize: 12 }} />
                <Area type="monotone" dataKey="value" stroke="#3f5bd9" strokeWidth={2} fill="url(#niftyFill)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Open Positions</h3>
            <span className="pill pill-blue">{positions.length} shown</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Symbol</th>
                  <th className="td-right">P&amp;L</th>
                </tr>
              </thead>
              <tbody>
                {positions.length === 0 && (
                  <tr><td colSpan="3" className="empty">No open positions</td></tr>
                )}
                {positions.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: '#344054' }}>{p.user_name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.client_id}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.symbol}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.side} · Qty {p.qty}</div>
                    </td>
                    <td className={`td-right num ${pnlClass(p.pnl)}`} style={{ fontWeight: 600 }}>
                      {signNum(p.pnl)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Orders</h3>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Latest activity across all clients</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Client</th>
                <th>Symbol</th>
                <th>Side</th>
                <th>Type</th>
                <th>Product</th>
                <th className="td-right">Qty</th>
                <th className="td-right">Price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 && (
                <tr><td colSpan="9" className="empty">{loading ? 'Loading...' : 'No orders yet'}</td></tr>
              )}
              {orders.map((o) => (
                <tr key={o.id}>
                  <td style={{ color: 'var(--text-muted)' }}>{new Date(o.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#344054' }}>{o.user_name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{o.client_id}</div>
                  </td>
                  <td style={{ fontWeight: 600 }}>{o.symbol}</td>
                  <td><span className={`pill ${o.side === 'BUY' ? 'pill-green' : 'pill-red'}`}>{o.side}</span></td>
                  <td>{o.type}</td>
                  <td><span className="pill pill-gray">{o.product}</span></td>
                  <td className="td-right num">{o.qty}</td>
                  <td className="td-right num">{fmtINR(o.avg_price || o.price)}</td>
                  <td>
                    <span className={`pill ${o.status === 'EXECUTED' ? 'pill-green' : o.status === 'CANCELLED' ? 'pill-gray' : o.status === 'REJECTED' ? 'pill-red' : 'pill-orange'}`}>
                      {o.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
