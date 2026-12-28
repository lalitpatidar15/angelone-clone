import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../lib/api';
import { fmtINR, pnlClass } from '../utils/format';
import { Search, RefreshCw, Globe, Pencil, Activity } from 'lucide-react';

const POLL_MS = 10000;

export default function Instruments() {
  const [params] = useSearchParams();
  const [instruments, setInstruments] = useState([]);
  const [meta, setMeta] = useState({ market_state: null, source: 'yahoo_finance' });
  const [q, setQ] = useState(params.get('q') || '');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [edit, setEdit] = useState(null); // { instrument, ltp }
  const [saving, setSaving] = useState(false);
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const busyRef = useRef(false);

  // Load live instruments from the server. The server refreshes stale stored
  // prices from Yahoo Finance (Angel One SmartAPI when configured), so every
  // poll returns current market prices during live market hours.
  const load = async (silent = false) => {
    if (busyRef.current) return;
    busyRef.current = true;
    if (!silent) setLoading(true);
    setRefreshing(true);
    try {
      const res = await api.get('/admin/instruments');
      setInstruments(res.data.instruments || []);
      setMeta({
        market_state: res.data.market_state || null,
        source: res.data.source || 'yahoo_finance',
      });
      setLastUpdated(new Date());
    } catch (e) {
      if (!silent) setErr(e?.response?.data?.error || 'Failed to load instruments');
    } finally {
      busyRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { const pq = params.get('q'); if (pq) setQ(pq); }, [params]);

  // Auto-refresh so prices keep changing live while the market is open.
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load(true);
    }, POLL_MS);
    return () => clearInterval(id);
  }, []);

  const filtered = useMemo(() => {
    const s = q.toLowerCase().trim();
    if (!s) return instruments;
    return instruments.filter(i => i.symbol.toLowerCase().includes(s) || (i.name || '').toLowerCase().includes(s));
  }, [instruments, q]);

  const marketState = String(meta.market_state || '').toUpperCase();
  const marketOpen = marketState === 'REGULAR' || marketState === 'PRE' || marketState === 'POST';
  const statusLabel = marketOpen
    ? `MARKET ${marketState === 'REGULAR' ? 'OPEN' : marketState}`
    : marketState
      ? `MARKET ${marketState}`
      : 'AUTO-REFRESH ON';

  const openEdit = (inst) => {
    setErr(''); setMsg(''); setQuote(null);
    setEdit({ instrument: inst, ltp: String(inst.ltp) });
  };

  const fetchLive = async () => {
    if (!edit) return;
    setQuoteLoading(true); setErr('');
    try {
      const res = await api.get('/market/quote', { params: { symbol: edit.instrument.symbol } });
      setQuote(res.data.quote);
    } catch (e) {
      setErr(e?.response?.data?.error || 'Failed to fetch live quote');
    } finally { setQuoteLoading(false); }
  };

  const applyQuote = () => {
    if (quote?.ltp) setEdit((prev) => ({ ...prev, ltp: String(quote.ltp.toFixed(2)) }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (!edit) return;
    setSaving(true); setErr('');
    try {
      await api.patch(`/admin/instruments/${edit.instrument.id}/ltp`, { ltp: Number(edit.ltp) });
      setMsg(`LTP updated for ${edit.instrument.symbol}. Live market refresh will keep tracking the exchange price.`);
      setEdit(null);
      load(true);
    } catch (e) {
      setErr(e?.response?.data?.error || 'Failed to update LTP');
    } finally { setSaving(false); }
  };

  // Force a full re-sync of symbols + prices from NSE / Yahoo Finance.
  const syncUniverse = async () => {
    setSyncing(true); setErr(''); setMsg('');
    try {
      const res = await api.post('/admin/instruments/sync');
      setMsg(`Synced ${res.data.total} instruments from NSE / Yahoo Finance (${res.data.inserted} new, ${res.data.updated} updated).`);
      await load(true);
    } catch (e) {
      setErr(e?.response?.data?.error || 'Failed to sync instruments');
    } finally { setSyncing(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Market &amp; Instruments</h1>
          <p className="page-sub">
            Real-time prices from Yahoo Finance (Angel One SmartAPI when configured). Prices auto-refresh every 10 seconds and keep changing while the market is live.
          </p>
        </div>
        <div className="toolbar">
          <div className="search-input-wrap">
            <Search size={16} className="search-icon" />
            <input className="input" placeholder="Search symbol or company..." value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <button className="btn btn-outline" onClick={() => load()} disabled={refreshing}><RefreshCw size={15} /> Refresh</button>
          <button className="btn btn-outline" onClick={syncUniverse} disabled={syncing}><Globe size={15} /> {syncing ? 'Syncing...' : 'Sync Universe'}</button>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, fontSize: 12, color: '#556070', flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 10px', borderRadius: 999, background: marketOpen ? '#eaf8f1' : '#fff7e6', color: marketOpen ? '#0a8a55' : '#b06a00', fontWeight: 700 }}>
          <Activity size={13} /> {statusLabel}
        </span>
        <span>
          {instruments.length} instruments · Source: {meta.source === 'yahoo_finance' ? 'Yahoo Finance' : meta.source}
          {lastUpdated ? ` · updated ${lastUpdated.toLocaleTimeString('en-IN')}` : ''}
        </span>
        {refreshing && <span>· refreshing...</span>}
      </div>

      {msg && <div style={{ marginBottom: 16, padding: '10px 14px', background: '#eaf8f1', color: '#0a8a55', border: '1px solid #cfead9', borderRadius: 6, fontSize: 13 }}>{msg}</div>}
      {!msg && err && !edit && <div className="login-error" style={{ marginBottom: 16 }}>{err}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Company</th>
                <th>Exchange</th>
                <th className="td-right">LTP</th>
                <th className="td-right">Change</th>
                <th className="td-right">Open</th>
                <th className="td-right">High</th>
                <th className="td-right">Low</th>
                <th className="td-right">Close</th>
                <th className="td-right">Volume</th>
                <th className="td-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="11" className="empty">Loading live instruments...</td></tr>}
              {!loading && filtered.length === 0 && <tr><td colSpan="11" className="empty">No instruments found.</td></tr>}
              {filtered.map((i) => {
                const up = Number(i.change_pct) >= 0;
                return (
                  <tr key={i.id}>
                    <td style={{ fontWeight: 700, color: '#2f3a4a' }}>{i.symbol}</td>
                    <td style={{ color: '#556070' }}>{i.name}</td>
                    <td><span className="pill pill-gray">{i.exchange}</span></td>
                    <td className={`td-right num ${up ? 'pos' : 'neg'}`} style={{ fontWeight: 700 }}>₹{fmtINR(i.ltp)}</td>
                    <td className={`td-right num ${up ? 'pos' : 'neg'}`}>{up ? '+' : ''}{Number(i.change_pct || 0).toFixed(2)}%</td>
                    <td className="td-right num">₹{fmtINR(i.open)}</td>
                    <td className="td-right num">₹{fmtINR(i.high)}</td>
                    <td className="td-right num">₹{fmtINR(i.low)}</td>
                    <td className="td-right num">₹{fmtINR(i.close)}</td>
                    <td className="td-right num">{Number(i.volume || 0).toLocaleString('en-IN')}</td>
                    <td className="td-right">
                      <button className="btn btn-outline btn-sm" onClick={() => openEdit(i)}><Pencil size={13} /> Update LTP</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {edit && (
        <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && setEdit(null)}>
          <div className="modal" style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h3 className="modal-title">Update LTP — {edit.instrument.symbol}</h3>
              <button className="btn-ghost" onClick={() => setEdit(null)}>✕</button>
            </div>
            <form onSubmit={save}>
              <div className="modal-body">
                {err && <div className="login-error" style={{ marginBottom: 14 }}>{err}</div>}
                <div style={{ marginBottom: 16, padding: '12px 14px', background: '#f7f8fa', borderRadius: 6, border: '1px solid #eceff3' }}>
                  <div style={{ fontWeight: 600, color: '#344054' }}>{edit.instrument.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                    Current LTP: ₹{fmtINR(edit.instrument.ltp)} · Close: ₹{fmtINR(edit.instrument.close)}
                  </div>
                </div>

                <div className="field" style={{ marginBottom: 14 }}>
                  <label>New LTP (₹)</label>
                  <input className="input" type="number" step="0.05" min="0" value={edit.ltp} onChange={e => setEdit({ ...edit, ltp: e.target.value })} required />
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={fetchLive} disabled={quoteLoading}>
                    <Globe size={14} /> {quoteLoading ? 'Fetching...' : 'Fetch Live Quote (API)'}
                  </button>
                  {quote && <button type="button" className="btn btn-ghost btn-sm" onClick={applyQuote}>Apply fetched price</button>}
                </div>

                {quote && (
                  <div style={{ padding: '12px 14px', background: '#f3f6ff', border: '1px solid #dfe6fb', borderRadius: 6, fontSize: 12, color: '#44506a' }}>
                    <div style={{ fontWeight: 700, color: '#2f49c6', marginBottom: 6 }}>External Quote ({quote.source})</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      <span>Symbol: <strong>{quote.yahooSymbol}</strong></span>
                      <span>LTP: <strong>₹{fmtINR(quote.ltp)}</strong></span>
                      <span>Change: <strong className={pnlClass(quote.change)}>{quote.change >= 0 ? '+' : ''}{fmtINR(quote.change)} ({Number(quote.change_pct).toFixed(2)}%)</strong></span>
                      <span>Time: <strong>{new Date(quote.timestamp).toLocaleString('en-IN')}</strong></span>
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setEdit(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update LTP'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
