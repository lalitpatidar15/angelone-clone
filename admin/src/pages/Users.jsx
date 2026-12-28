import { useEffect, useState } from 'react';
import api from '../lib/api';
import { fmtINR } from '../utils/format';
import { Plus, Search, Wallet, Ban, CheckCircle } from 'lucide-react';

const emptyForm = { name: '', email: '', phone: '', client_id: '', password: '', funds_available: '100000' };

export default function Users() {
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [fundModal, setFundModal] = useState(null); // { user, type, amount, note }
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users');
      setUsers(res.data.users || []);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const filtered = users.filter(u => {
    const s = q.toLowerCase();
    return !s || u.name.toLowerCase().includes(s) || u.client_id.toLowerCase().includes(s) || (u.email || '').toLowerCase().includes(s);
  });

  const createUser = async (e) => {
    e.preventDefault();
    setSaving(true); setErr('');
    try {
      await api.post('/admin/users', { ...form, funds_available: Number(form.funds_available || 0) });
      setShowAdd(false); setForm(emptyForm); load();
      setMsg('Client created successfully.');
    } catch (e) {
      setErr(e?.response?.data?.error || 'Failed to create client');
    } finally { setSaving(false); }
  };

  const toggleStatus = async (u) => {
    const next = u.status === 'active' ? 'blocked' : 'active';
    await api.patch(`/admin/users/${u.id}/status`, { status: next });
    load();
  };

  const submitFunds = async (e) => {
    e.preventDefault();
    if (!fundModal) return;
    setSaving(true); setErr('');
    try {
      await api.post(`/admin/users/${fundModal.user.id}/funds`, {
        amount: Number(fundModal.amount),
        type: fundModal.type,
        note: fundModal.note,
      });
      setFundModal(null);
      setMsg('Funds updated successfully.');
      load();
    } catch (e) {
      setErr(e?.response?.data?.error || 'Failed to update funds');
    } finally { setSaving(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Clients</h1>
          <p className="page-sub">Manage client accounts, access and funds.</p>
        </div>
        <div className="toolbar">
          <div className="search-input-wrap">
            <Search size={16} className="search-icon" />
            <input className="input" placeholder="Search by name, client ID, email..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={() => { setErr(''); setShowAdd(true); }}><Plus size={16} /> Add Client</button>
        </div>
      </div>

      {msg && <div style={{ marginBottom: 16, padding: '10px 14px', background: '#eaf8f1', color: '#0a8a55', border: '1px solid #cfead9', borderRadius: 6, fontSize: 13 }}>{msg}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Client ID</th>
                <th>Email / Phone</th>
                <th>Role</th>
                <th>Status</th>
                <th className="td-right">Available Funds</th>
                <th className="td-right">Used Margin</th>
                <th className="td-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="8" className="empty">Loading clients...</td></tr>}
              {!loading && filtered.length === 0 && <tr><td colSpan="8" className="empty">No clients found.</td></tr>}
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="avatar" style={{ width: 30, height: 30, fontSize: 11 }}>{u.name.slice(0,1).toUpperCase()}</div>
                      <div style={{ fontWeight: 600, color: '#344054' }}>{u.name}</div>
                    </div>
                  </td>
                  <td style={{ fontWeight: 600, color: '#4b5b75' }}>{u.client_id}</td>
                  <td>
                    <div>{u.email}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{u.phone || '-'}</div>
                  </td>
                  <td><span className={`pill ${u.role === 'admin' ? 'pill-blue' : 'pill-gray'}`}>{u.role.toUpperCase()}</span></td>
                  <td><span className={`pill ${u.status === 'active' ? 'pill-green' : 'pill-red'}`}>{u.status.toUpperCase()}</span></td>
                  <td className="td-right num">₹{fmtINR(u.funds_available)}</td>
                  <td className="td-right num">₹{fmtINR(u.funds_used)}</td>
                  <td className="td-right">
                    <div style={{ display: 'inline-flex', gap: 6 }}>
                      <button className="btn btn-outline btn-sm" onClick={() => { setErr(''); setFundModal({ user: u, type: 'CREDIT', amount: '', note: '' }); }}>
                        <Wallet size={14} /> Funds
                      </button>
                      {u.role !== 'admin' && (
                        <button className={`btn btn-sm ${u.status === 'active' ? 'btn-ghost' : 'btn-outline'}`} onClick={() => toggleStatus(u)} title={u.status === 'active' ? 'Block' : 'Unblock'}>
                          {u.status === 'active' ? <Ban size={14} /> : <CheckCircle size={14} />}
                          {u.status === 'active' ? 'Block' : 'Unblock'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && setShowAdd(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Add New Client</h3>
              <button className="btn-ghost" onClick={() => setShowAdd(false)}>✕</button>
            </div>
            <form onSubmit={createUser}>
              <div className="modal-body">
                {err && <div className="login-error" style={{ marginBottom: 14 }}>{err}</div>}
                <div className="form-grid">
                  <div className="field">
                    <label>Full Name</label>
                    <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                  </div>
                  <div className="field">
                    <label>Client ID</label>
                    <input className="input" value={form.client_id} onChange={e => setForm({ ...form, client_id: e.target.value.toUpperCase() })} placeholder="e.g. R100200" required />
                  </div>
                  <div className="field">
                    <label>Email</label>
                    <input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                  </div>
                  <div className="field">
                    <label>Phone</label>
                    <input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Password</label>
                    <input className="input" type="text" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
                  </div>
                  <div className="field">
                    <label>Opening Funds (₹)</label>
                    <input className="input" type="number" min="0" value={form.funds_available} onChange={e => setForm({ ...form, funds_available: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create Client'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {fundModal && (
        <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && setFundModal(null)}>
          <div className="modal" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <h3 className="modal-title">Manage Funds</h3>
              <button className="btn-ghost" onClick={() => setFundModal(null)}>✕</button>
            </div>
            <form onSubmit={submitFunds}>
              <div className="modal-body">
                {err && <div className="login-error" style={{ marginBottom: 14 }}>{err}</div>}
                <div style={{ marginBottom: 16, padding: '12px 14px', background: '#f7f8fa', borderRadius: 6, border: '1px solid #eceff3' }}>
                  <div style={{ fontWeight: 600, color: '#344054' }}>{fundModal.user.name} <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({fundModal.user.client_id})</span></div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Available: ₹{fmtINR(fundModal.user.funds_available)} · Used: ₹{fmtINR(fundModal.user.funds_used)}</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="field">
                    <label>Action</label>
                    <select className="select" value={fundModal.type} onChange={e => setFundModal({ ...fundModal, type: e.target.value })}>
                      <option value="CREDIT">Add Funds (Credit)</option>
                      <option value="DEBIT">Withdraw Funds (Debit)</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Amount (₹)</label>
                    <input className="input" type="number" min="1" value={fundModal.amount} onChange={e => setFundModal({ ...fundModal, amount: e.target.value })} required />
                  </div>
                  <div className="field">
                    <label>Note</label>
                    <input className="input" value={fundModal.note} onChange={e => setFundModal({ ...fundModal, note: e.target.value })} placeholder="Optional note" />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setFundModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update Funds'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
