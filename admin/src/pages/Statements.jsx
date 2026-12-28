import { useEffect, useMemo, useState } from 'react';
import api from '../lib/api';
import { fmtINR, fmtDate } from '../utils/format';
import { Search, RefreshCw } from 'lucide-react';

export default function Statements() {
  const [users, setUsers] = useState([]);
  const [userId, setUserId] = useState('');
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState('');

  useEffect(() => {
    api.get('/admin/users').then(res => {
      const list = (res.data.users || []).filter(u => u.role !== 'admin');
      setUsers(list);
      if (list[0]) setUserId(list[0].id);
    }).catch(() => {});
  }, []);

  const load = async (id) => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get(`/admin/ledger/${id}`);
      setLedger(res.data.ledger || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(userId); }, [userId]);

  const selectedUser = users.find(u => u.id === userId);
  const filtered = useMemo(() => {
    const s = q.toLowerCase().trim();
    if (!s) return ledger;
    return ledger.filter(r => (r.note || '').toLowerCase().includes(s) || (r.type || '').toLowerCase().includes(s));
  }, [ledger, q]);

  const totals = useMemo(() => {
    return filtered.reduce((acc, r) => {
      if (r.type === 'CREDIT') acc.credit += Number(r.amount || 0);
      else acc.debit += Number(r.amount || 0);
      return acc;
    }, { credit: 0, debit: 0 });
  }, [filtered]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Statements</h1>
          <p className="page-sub">Client ledger and funds statement (credits/debits).</p>
        </div>
        <div className="toolbar">
          <select className="select" style={{ minWidth: 260 }} value={userId} onChange={e => setUserId(e.target.value)}>
            {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.client_id})</option>)}
          </select>
          <div className="search-input-wrap">
            <Search size={16} className="search-icon" />
            <input className="input" placeholder="Search note..." value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <button className="btn btn-outline" onClick={() => load(userId)}><RefreshCw size={15} /> Refresh</button>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div className="stat-card">
          <div className="stat-label"><span>Client</span></div>
          <div className="stat-value" style={{ fontSize: 22 }}>{selectedUser?.name || '-'}</div>
          <div className="stat-delta muted">{selectedUser ? `${selectedUser.client_id} · Available ₹${fmtINR(selectedUser.funds_available)}` : 'Select a client'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label"><span>Total Credits</span></div>
          <div className="stat-value pos">₹{fmtINR(totals.credit)}</div>
          <div className="stat-delta muted">In filtered statement</div>
        </div>
        <div className="stat-card">
          <div className="stat-label"><span>Total Debits</span></div>
          <div className="stat-value neg">₹{fmtINR(totals.debit)}</div>
          <div className="stat-delta muted">In filtered statement</div>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Note</th>
                <th className="td-right">Amount</th>
                <th className="td-right">Balance After</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="5" className="empty">Loading statement...</td></tr>}
              {!loading && filtered.length === 0 && <tr><td colSpan="5" className="empty">No ledger entries found.</td></tr>}
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td style={{ color: 'var(--text-muted)' }}>{fmtDate(r.created_at)}</td>
                  <td><span className={`pill ${r.type === 'CREDIT' ? 'pill-green' : 'pill-red'}`}>{r.type}</span></td>
                  <td style={{ color: '#344054' }}>{r.note}</td>
                  <td className={`td-right num ${r.type === 'CREDIT' ? 'pos' : 'neg'}`} style={{ fontWeight: 600 }}>
                    {r.type === 'CREDIT' ? '+' : '-'}₹{fmtINR(r.amount)}
                  </td>
                  <td className="td-right num">₹{fmtINR(r.balance_after)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
