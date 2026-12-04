import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../lib/api';
import { isLoggedIn, isWajibGantiPassword, clearWajibGantiPassword, getRole, redirectByRole } from '../lib/auth';

export default function GantiPasswordWajibPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ old_password: '', new_password: '', konfirmasi: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/login', { replace: true });
      return;
    }
    // Kalau ternyata sudah tidak wajib (misal buka tab lama), langsung lempar ke dashboard
    if (!isWajibGantiPassword()) {
      navigate(redirectByRole(getRole() || ''), { replace: true });
    }
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (form.new_password.length < 6) {
      setError('Password baru minimal 6 karakter');
      return;
    }
    if (form.new_password !== form.konfirmasi) {
      setError('Konfirmasi password tidak cocok');
      return;
    }
    if (form.new_password === form.old_password) {
      setError('Password baru harus berbeda dari password lama');
      return;
    }
    setSaving(true);
    try {
      await authApi.changePassword(form.old_password, form.new_password);
      clearWajibGantiPassword();
      navigate(redirectByRole(getRole() || ''), { replace: true });
    } catch (err: any) {
      setError(err.message || 'Gagal mengubah password. Coba lagi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', padding: '24px',
    }}>
      <div style={{ width: '100%', maxWidth: '420px' }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: '1.2rem', fontWeight: 700, color: 'var(--text)' }}>
            Ganti Password Wajib
          </h1>
          <p style={{ fontSize: '.8rem', color: 'var(--text2)', marginTop: '5px' }}>
            Akun kamu masih pakai password bawaan sistem. Demi keamanan, ganti dulu password sebelum lanjut.
          </p>
        </div>

        <div className="card">
          <div className="card-body">
            {error && (
              <div className="alert alert-error" style={{ marginBottom: '14px' }}>
                <span style={{ fontSize: '.84rem' }}>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label className="form-label">Password Saat Ini *</label>
                <input
                  className="form-input"
                  type="password"
                  autoFocus
                  autoComplete="current-password"
                  disabled={saving}
                  value={form.old_password}
                  onChange={e => setForm(f => ({ ...f, old_password: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password Baru *</label>
                <input
                  className="form-input"
                  type="password"
                  autoComplete="new-password"
                  disabled={saving}
                  value={form.new_password}
                  onChange={e => setForm(f => ({ ...f, new_password: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Konfirmasi Password Baru *</label>
                <input
                  className="form-input"
                  type="password"
                  autoComplete="new-password"
                  disabled={saving}
                  value={form.konfirmasi}
                  onChange={e => setForm(f => ({ ...f, konfirmasi: e.target.value }))}
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving || !form.old_password || !form.new_password || !form.konfirmasi}
                style={{ width: '100%', justifyContent: 'center', marginTop: '6px', padding: '10px' }}
              >
                {saving ? 'Menyimpan...' : 'Simpan & Lanjutkan'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
