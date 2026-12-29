import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Users, ShoppingBag, Briefcase, ArrowLeftRight,
  CandlestickChart, LogOut, Bell, Search, Wallet, FileText, Plug
} from 'lucide-react';
import { useEffect, useState } from 'react';
import api from '../lib/api';

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/users', label: 'Clients', icon: Users },
  { to: '/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/positions', label: 'Positions', icon: Briefcase },
  { to: '/trades', label: 'Trades', icon: ArrowLeftRight },
  { to: '/statements', label: 'Statements', icon: FileText },
  { to: '/instruments', label: 'Market', icon: CandlestickChart },
  { to: '/angel-one', label: 'Angel One', icon: Plug },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [indices, setIndices] = useState([]);
  const [q, setQ] = useState('');

  useEffect(() => {
    let mounted = true;
    const load = () => api.get('/market/indices').then(r => { if (mounted) setIndices(r.data.indices || []); }).catch(() => {});
    load();
    const t = setInterval(load, 15000);
    return () => { mounted = false; clearInterval(t); };
  }, []);

  const onSearch = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/instruments?q=${encodeURIComponent(q.trim())}`);
  };

  const titleMap = {
    '/': 'Dashboard',
    '/users': 'Clients',
    '/orders': 'Orders',
    '/positions': 'Positions',
    '/trades': 'Trade Book',
    '/statements': 'Statements',
    '/instruments': 'Market & Instruments',
    '/angel-one': 'Angel One Connector',
  };
  const pageTitle = titleMap[location.pathname] || 'Admin';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">A</div>
        </div>
        <nav className="sidebar-nav">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Icon />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item" onClick={() => { logout(); navigate('/login'); }} style={{ width: '100%' }}>
            <LogOut />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="main-wrap">
        <header className="topbar">
          <div className="topbar-left">
            <div className="indices">
              {indices.map((ix) => {
                const up = ix.change >= 0;
                return (
                  <div className="index-item" key={ix.name}>
                    <span className="index-name">{ix.name}</span>
                    <span className={`index-val ${up ? 'up' : 'down'}`}>{Number(ix.value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    <span className={`index-chg ${up ? 'up' : 'down'}`}>{up ? '+' : ''}{Number(ix.change).toFixed(2)} ({up ? '+' : ''}{Number(ix.change_pct).toFixed(2)}%)</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="topbar-right">
            <form className="topbar-search" onSubmit={onSearch}>
              <Search size={16} />
              <input placeholder="Search stocks, symbols..." value={q} onChange={(e) => setQ(e.target.value)} />
            </form>
            <button className="topbar-icon-btn" title="Notifications"><Bell size={18} /></button>
            <div className="profile-chip">
              <div className="avatar">{(user?.name || 'A').slice(0, 1).toUpperCase()}</div>
              <div className="profile-meta">
                <div className="profile-name">{user?.name || 'Admin'}</div>
                <div className="profile-id">{user?.client_id || 'ADMIN'} · Admin Console</div>
              </div>
            </div>
          </div>
        </header>

        <main className="content">
          <Outlet context={{ pageTitle }} />
        </main>
      </div>
    </div>
  );
}
