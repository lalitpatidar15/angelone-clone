import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../lib/api';
import { fmtINR, fmtCompact, pnlClass, signNum } from '../utils/format';
import { Users, ShoppingBag, ArrowLeftRight, Briefcase, TrendingUp, Zap, Shield, Repeat } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const POLL_MS = 15000;

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [positions, setPositions] = useState([]);
  const [indices, setIndices] = useState([]);
  const [candles, setCandles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [marketError, setMarketError] = useState('');
  const busyRef = useRef(false);

  // All data comes live from the API: stats/orders/positions from MongoDB
  // (with live instrument prices) and the NIFTY chart from Yahoo Finance
  // (Angel One SmartAPI when configured). Nothing is simulated.
  const [authStats, setAuthStats] = useState(null);

  const load = async (silent = false) => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      const [s, o, p, idx, cd, auth] = await Promise.allSettled([
        api.get('/admin/stats'),
        api.get('/admin/orders'),
        api.get('/admin/positions'),
        api.get('/market/indices'),
        api.get('/market/live/candles', { params: { symbol: 'NIFTY', range: '1D' } }),
        api.get('/admin/auth-stats'),
      ]);
      if (s.status === 'fulfilled') setStats(s.value.data.stats);
      if (o.status === 'fulfilled') setOrders((o.value.data.orders || []).slice(0, 8));
      if (p.status === 'fulfilled') setPositions((p.value.data.positions || []).slice(0, 6));
      if (idx.status === 'fulfilled') {
        setIndices(idx.value.data.indices || []);
        setMarketError('');
      } else {
        setMarketError(idx.reason?.response?.data?.error || 'Live indices unavailable');
      }
      if (cd.status === 'fulfilled' && Array.isArray(cd.value.data.candles)) {
        setCandles(cd.value.data.candles);
      }
      if (auth.status === 'fulfilled') setAuthStats(auth.value.data.authStats);
      setLastUpdated(new Date());
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load(true);
    }, POLL_MS);
    return () => clearInterval(id);
  }, []);

  const nifty = useMemo(() => {
    return (
      indices.find((i) => String(i.key || '').toUpperCase() === 'NIFTY') ||
      indices.find((i) => /NIFTY 50/i.test(i.name || '')) ||
      null
    );
  }, [indices]);

  const chartData = useMemo(
    () =>
      candles
        .filter((c) => Number(c.c) > 0)
        .map((c) => ({
          time: new Date(c.t).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
          value: Number(c.c),
        })),
    [candles],
  );

  const up = nifty ? Number(nifty.change) >= 0 : true;

  const cards = [
    { label: 'Total Clients', value: stats?.users ?? '-', icon: Users, color: '#3f5bd9', bg: '#eef2ff', delta: 'Active registered clients' },
    { label: 'Total Orders', value: stats?.orders ?? '-', icon: ShoppingBag, color: '#0f9d6a', bg: '#eaf8f1', delta: 'All time orders placed' },
    { label: 'Trade Volume', value: stats ? `₹${fmtCompact(stats.volume)}` : '-', icon: ArrowLeftRight, color: '#e08a00', bg: '#fff7e6', delta: 'Gross traded value' },
    { label: 'Open Positions', value: stats?.openPositions ?? '-', icon: Briefcase, color: '#e45555', bg: '#fdecec', delta: 'Currently open positions' },
    { label: 'OTP Codes Active', value: authStats?.totalOtpCodes ?? '-', icon: Zap, color: '#e08a00', bg: '#fff7e6', delta: 'Pending OTP verifications' },
    { label: 'Users with PIN', value: authStats?.usersWithPinSet ?? '-', icon: Shield, color: '#3f5bd9', bg: '#eef2ff', delta: 'Users who set 4-digit login PIN' },
    { label: 'Total Users', value: authStats?.totalUsers ?? '-', icon: Users, color: '#3f5bd9', bg: '#eef2ff', delta: 'Registered users on platform' },
    { label: 'Avg OTP Attempts', value: authStats?.avgOtpAttempts ?? '-', icon: Repeat, color: '#e08a00', bg: '#fff7e6', delta: 'Average OTP verification attempts' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">
            Overview of platform activity, live market movement, orders and positions.
            {lastUpdated ? ` Updated ${lastUpdated.toLocaleTimeString('en-IN')} · auto-refresh every 15s.` : ''}
          </p>
        </div>
        <div className="toolbar">
          <button className="btn btn-outline" onClick={() => load()}>Refresh</button>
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
        {/* Auth flow stats cards - show below main cards when auth data is available */}
        {authStats && (
          <div className="stat-card" style={{ marginTop: 12, borderLeft: '3px solid #3B5AF1' }}>
            <div className="stat-label" style={{ fontSize: 11, color: '#5b73e8' }}>Auth Flow Status</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 6 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{authStats.totalOtpCodes}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>OTP Codes</div>
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{authStats.usersWithPinSet}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>PIN Set</div>
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{authStats.totalUsers}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Total Users</div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="split section-gap">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Market Overview</h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>NIFTY 50 intraday movement (live)</div>
            </div>
            {nifty ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: up ? 'var(--green)' : 'var(--red)', fontWeight: 600, fontSize: 13 }}>
                <TrendingUp size={16} /> {fmtINR(nifty.value)} <span style={{ fontSize: 12 }}>{up ? '+' : ''}{Number(nifty.change).toFixed(2)} ({Number(nifty.change_pct).toFixed(2)}%)</span>
              </div>
            ) : (
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{marketError || 'Loading live index...'}</span>
            )}
          </div>
          <div className="card-body" style={{ height: 300 }}>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="niftyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3f5bd9" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="#3f5bd9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#edf0f5" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#8a93a1' }} axisLine={false} tickLine={false} minTickGap={40} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#8a93a1' }} axisLine={false} tickLine={false} width={65} tickFormatter={(v) => fmtINR(v, 0)} />
                  <Tooltip formatter={(v) => [`₹${fmtINR(v)}`, 'NIFTY 50']} contentStyle={{ borderRadius: 6, border: '1px solid #e6e8ee', fontSize: 12 }} />
                  <Area type="monotone" dataKey="value" stroke="#3f5bd9" strokeWidth={2} fill="url(#niftyFill)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                {loading ? 'Loading live NIFTY chart...' : 'Live intraday chart unavailable right now.'}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Live Indices</h3>
            <span className="pill pill-blue">{indices.length} live</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Index</th>
                  <th className="td-right">Value</th>
                  <th className="td-right">Change</th>
                </tr>
              </thead>
              <tbody>
                {indices.length === 0 && (
                  <tr><td colSpan="3" className="empty">{loading ? 'Loading live indices...' : (marketError || 'Live indices unavailable')}</td></tr>
                )}
                {indices.map((idx) => {
                  const idxUp = Number(idx.change) >= 0;
                  return (
                    <tr key={idx.key || idx.name}>
                      <td style={{ fontWeight: 600, color: '#344054' }}>{idx.name}</td>
                      <td className="td-right num">₹{fmtINR(idx.value)}</td>
                      <td className={`td-right num ${idxUp ? 'pos' : 'neg'}`} style={{ fontWeight: 600 }}>
                        {idxUp ? '+' : ''}{Number(idx.change).toFixed(2)} ({idxUp ? '+' : ''}{Number(idx.change_pct).toFixed(2)}%)
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="split section-gap">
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
                  <th className="td-right">LTP</th>
                  <th className="td-right">P&amp;L</th>
                </tr>
              </thead>
              <tbody>
                {positions.length === 0 && (
                  <tr><td colSpan="4" className="empty">No open positions</td></tr>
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
                    <td className="td-right num">₹{fmtINR(p.ltp)}</td>
                    <td className={`td-right num ${pnlClass(p.pnl)}`} style={{ fontWeight: 600 }}>
                      {signNum(p.pnl)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
                  <th className="td-right">Qty</th>
                  <th className="td-right">Price</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 && (
                  <tr><td colSpan="7" className="empty">{loading ? 'Loading...' : 'No orders yet'}</td></tr>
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
    </div>
  );
}
