import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../lib/api';
import { saveAuth, redirectByRole } from '../lib/auth';

export default function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const res = await authApi.login(username.trim(), password);
      saveAuth(res.access_token, res.role, res.nama, res.wajib_ganti_password);
      if (res.wajib_ganti_password) {
        navigate('/ganti-password-wajib', { replace: true });
      } else {
        navigate(redirectByRole(res.role), { replace: true });
      }
    } catch (err: any) {
      setError(
        err.message?.toLowerCase().includes('unauthorized') ||
        err.message?.toLowerCase().includes('invalid') ||
        err.message === 'Request gagal'
          ? 'Username atau password salah. Periksa kembali.'
          : err.message || 'Login gagal. Coba lagi.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1C2B3A 0%, #162030 50%, #0F1923 100%)',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: "'DM Sans', sans-serif",
        color: '#fff',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: 0.04,
          backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: 'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(37,99,235,.18) 0%, transparent 70%)',
        }}
      />

      <header
        style={{
          padding: '16px 5vw',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div
          style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: '1.1rem', cursor: 'pointer' }}
          onClick={() => navigate('/')}
        >
          LKP Palapa Computer
        </div>
      </header>

      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 16px',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div style={{ width: '100%', maxWidth: '400px' }}>
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '16px',
              backdropFilter: 'blur(16px)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
            }}
          >
            <div style={{ padding: '32px' }}>
              <h2
                style={{
                  fontFamily: "'Fraunces', serif",
                  fontSize: '1.6rem',
                  fontWeight: 700,
                  marginBottom: '8px',
                  textAlign: 'center',
                }}
              >
                Masuk ke Sistem
              </h2>
              <p
                style={{
                  fontSize: '.9rem',
                  color: 'rgba(255,255,255,.6)',
                  marginBottom: '28px',
                  textAlign: 'center',
                  lineHeight: 1.6,
                }}
              >
                Masukkan username dan password untuk mengakses akun kamu.
              </p>

              {error && (
                <div
                  className="alert alert-error"
                  style={{ marginBottom: '14px', display: 'flex', gap: '8px', alignItems: 'flex-start' }}
                >
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{ flexShrink: 0, marginTop: '1px' }}>
                    <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span style={{ fontSize: '.84rem' }}>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="form-group">
                  <label className="form-label" style={{ color: 'rgba(255,255,255,.8)' }}>
                    Username
                  </label>
                  <input
                    className="form-input form-input-dark"
                    type="text"
                    placeholder="Masukkan username"
                    value={username}
                    autoFocus
                    autoComplete="username"
                    disabled={loading}
                    onFocus={(e) => e.target.select()}
                    onChange={e => { setUsername(e.target.value); setError(''); }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ color: 'rgba(255,255,255,.8)' }}>
                    Password
                  </label>
                  <input
                    className="form-input form-input-dark"
                    type="password"
                    placeholder="Masukkan password"
                    value={password}
                    autoComplete="current-password"
                    disabled={loading}
                    onFocus={(e) => e.target.select()}
                    onChange={e => { setPassword(e.target.value); setError(''); }}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading || !username || !password}
                  style={{ width: '100%', justifyContent: 'center', marginTop: '6px', padding: '10px' }}
                >
                  {loading
                    ? <><span className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} /> Memproses...</>
                    : 'Masuk'}
                </button>
              </form>
            </div>
          </div>

          <p style={{ textAlign: 'center', fontSize: '.73rem', color: 'rgba(255,255,255,.4)', marginTop: '20px' }}>
            © {new Date().getFullYear()} LKP Palapa Computer
          </p>
        </div>
      </div>

      <style>{`
        .form-input-dark {
          background-color: rgba(0,0,0,.2);
          border: 1px solid rgba(255,255,255,.2);
          color: #fff;
        }
        .form-input-dark::placeholder {
          color: rgba(255,255,255,.4);
        }
        .form-input-dark:focus {
          border-color: #2563EB;
          background-color: rgba(0,0,0,.25);
        }
      `}</style>
    </div>
  );
}