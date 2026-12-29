import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, BarChart3, Zap } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [clientId, setClientId] = useState('A000001');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(clientId.trim(), password);
      navigate('/');
    } catch (err) {
      const apiError = err?.response?.data?.error;
      const fallback =
        err?.message === 'Network Error'
          ? 'Cannot reach the API server. Check your internet connection and try again.'
          : err?.code === 'ECONNABORTED'
            ? 'Login request timed out. Please try again.'
            : 'Login failed. Please check your credentials.';
      setError(apiError || fallback);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-brand">
          <div className="login-brand-mark">A</div>
          <div className="login-brand-name">Angel<span>One</span></div>
        </div>

        <div className="login-hero">
          <h1>Trade smarter.<br />Control everything.</h1>
          <p>
            A unified admin console to manage clients, monitor orders, control positions,
            and track statements in real time — built for speed and clarity.
          </p>
        </div>

        <div className="login-features">
          <div className="login-feature">
            <div className="login-feature-icon"><BarChart3 size={18} /></div>
            <div>
              <h4>Live Control</h4>
              <p>Monitor orders, positions and P&amp;L across clients.</p>
            </div>
          </div>
          <div className="login-feature">
            <div className="login-feature-icon"><Shield size={18} /></div>
            <div>
              <h4>Secure Access</h4>
              <p>Role-based admin access with protected actions.</p>
            </div>
          </div>
          <div className="login-feature">
            <div className="login-feature-icon"><Zap size={18} /></div>
            <div>
              <h4>Fast Execution</h4>
              <p>Place and manage trades on behalf of clients.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <h2>Welcome back</h2>
          <p className="login-sub">Log in to the AngelOne Admin Console</p>

          <form className="login-form" onSubmit={onSubmit}>
            {error && <div className="login-error">{error}</div>}
            <div className="field">
              <label>Client ID</label>
              <input
                className="input"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                placeholder="Enter Client ID"
                autoComplete="username"
                required
              />
            </div>
            <div className="field">
              <label>Password</label>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                required
              />
            </div>
            <button className="login-btn" type="submit" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <div className="login-hint">
            <strong>Admin credentials</strong><br />
            Client ID: <strong>A000001</strong> / Password: <strong>admin123</strong><br />
            Client accounts (e.g. R123456) can only sign in to the mobile app, not this admin console.
          </div>

          <div className="login-footer">
            This is a demo trading clone for educational purposes. Not affiliated with Angel One Ltd.
            Market prices are fetched live from external market-data providers (Yahoo Finance / Angel One SmartAPI).
          </div>
        </div>
      </div>
    </div>
  );
}
