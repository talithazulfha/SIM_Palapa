import { useEffect, useState } from 'react';
import { akunApi, authApi, pesertaApi, uploadApi } from '../../lib/api';
import { formatDate, clearWajibGantiPassword } from '../../lib/auth';
import { useToast } from '../../components/ui/Toast';

const DOK_LIST = [
  { label: 'KTP',           key: 'ktp',      field: 'ktp_url' },
  { label: 'Kartu Keluarga',key: 'kk',       field: 'kk_url' },
  { label: 'Ijazah',        key: 'ijazah',   field: 'ijazah_url' },
  { label: 'Pas Foto',      key: 'pas_foto', field: 'pas_foto_url' },
];

export default function PesertaProfilPage() {
  const { showToast } = useToast();
  const [profile, setProfile]     = useState<any>(null);
  const [loading, setLoading]     = useState(true);
  const [showSandi, setShowSandi] = useState(false);
  const [sandiForm, setSandiForm] = useState({ old_password: '', new_password: '', konfirmasi: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [uploadError, setUploadError] = useState<Record<string, string>>({});

  async function load() {
    try {
      const prof = await akunApi.profile();
      setProfile(prof);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function handleGantiSandi(e: React.FormEvent) {
    e.preventDefault();
    if (sandiForm.new_password !== sandiForm.konfirmasi) { setError('Password baru tidak cocok'); return; }
    setSaving(true); setError('');
    try {
      await authApi.changePassword(sandiForm.old_password, sandiForm.new_password);
      clearWajibGantiPassword();
      showToast('Password berhasil diubah');
      setShowSandi(false);
      setSandiForm({ old_password: '', new_password: '', konfirmasi: '' });
    } catch (e: any) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function handleUploadDokumen(jenis: string, field: string, file: File) {
    const pesertaId = profile?.peserta?.id_peserta;
    if (!pesertaId) return;
    setUploading(u => ({ ...u, [jenis]: true }));
    setUploadError(u => ({ ...u, [jenis]: '' }));
    try {
      await uploadApi.uploadDokumen(pesertaId, jenis, file);
      showToast(`${field.replace('_url', '').toUpperCase()} berhasil diupload`);
      load(); 
    } catch (e: any) {
      setUploadError(u => ({ ...u, [jenis]: e.message }));
      showToast(e.message, 'error');
    } finally {
      setUploading(u => ({ ...u, [jenis]: false }));
    }
  }

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  const psr = profile?.peserta;
  const dok = DOK_LIST.map(d => ({ ...d, url: psr?.[d.field] }));

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Profil Saya</h1>
          <p className="page-sub">Data akun dan dokumen</p>
        </div>
        <button className="btn btn-secondary" onClick={() => { setError(''); setShowSandi(true); }}>
          🔑 Ganti Password
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div className="card">
          <div className="card-header"><span className="card-title">Informasi Akun</span></div>
          <div className="card-body">
            <div style={{
              width: 60, height: 60, borderRadius: '14px', background: 'var(--blue)',
              color: '#fff', fontWeight: 700, fontSize: '1.5rem',
              display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px',
            }}>
              {profile?.nama?.charAt(0)}
            </div>
            {[
              ['Nama Lengkap', profile?.nama],
              ['Username', profile?.username],
              ['No. HP', profile?.no_hp || '—'],
              ['NIK', profile?.nik || '—'],
              ['Role', profile?.role],
              ['Status', profile?.status_aktif ? '✅ Aktif' : '❌ Nonaktif'],
              ['Bergabung', profile?.created_at ? formatDate(profile.created_at) : '—'],
            ].map(([label, val]) => (
              <div key={String(label)} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '.84rem' }}>
                <span style={{ color: 'var(--text3)' }}>{label}</span>
                <span style={{ fontWeight: 500 }}>{val}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">Dokumen</span></div>
          <div className="card-body">
            {dok.filter(d => d.url).length === 4
              ? <div className="alert alert-success" style={{ marginBottom: '16px' }}>✓ Semua dokumen sudah lengkap</div>
              : <div className="alert alert-amber" style={{ marginBottom: '16px' }}>⚠ {4 - dok.filter(d => d.url).length} dokumen belum diupload</div>}

            {dok.map(d => (
              <div key={d.key} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '.85rem' }}>{d.label}</div>
                    {d.url && (
                      <div style={{ fontSize: '.72rem', color: 'var(--text3)', marginTop: '2px' }}>
                        Sudah diupload
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    {d.url && (
                      <a href={d.url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">Lihat</a>
                    )}
                    <span className={`badge ${d.url ? 'badge-green' : 'badge-gray'}`}>
                      {d.url ? '✓' : 'Belum'}
                    </span>
                  </div>
                </div>

                <label style={{
                  display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer',
                  padding: '8px 12px', borderRadius: '8px', border: '1px dashed var(--border)',
                  background: 'var(--bg2)', fontSize: '.8rem', color: 'var(--text2)',
                  transition: 'border-color .2s',
                }}>
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
                  </svg>
                  {uploading[d.key] ? 'Mengupload...' : (d.url ? 'Ganti file' : 'Upload file')}
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    style={{ display: 'none' }}
                    disabled={uploading[d.key]}
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadDokumen(d.key, d.field, file);
                      e.target.value = '';
                    }}
                  />
                </label>
                {uploadError[d.key] && (
                  <div style={{ fontSize: '.76rem', color: 'var(--red)', marginTop: '4px' }}>{uploadError[d.key]}</div>
                )}
              </div>
            ))}
            <div style={{ marginTop: '8px', fontSize: '.74rem', color: 'var(--text3)' }}>
              Format: JPG, PNG, PDF · Maks. 5MB per file
            </div>
          </div>
        </div>
      </div>

      {showSandi && (
        <div className="modal-backdrop" onClick={() => setShowSandi(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Ganti Password</span>
              <button className="btn-icon" onClick={() => setShowSandi(false)}>✕</button>
            </div>
            <form onSubmit={handleGantiSandi}>
              <div className="modal-body">
                {error && <div className="alert alert-error">{error}</div>}
                <div className="form-group">
                  <label className="form-label">Password Lama *</label>
                  <input type="password" className="form-input" required value={sandiForm.old_password}
                    onChange={e => setSandiForm(f => ({ ...f, old_password: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Password Baru *</label>
                  <input type="password" className="form-input" required value={sandiForm.new_password}
                    onChange={e => setSandiForm(f => ({ ...f, new_password: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Konfirmasi Password Baru *</label>
                  <input type="password" className="form-input" required value={sandiForm.konfirmasi}
                    onChange={e => setSandiForm(f => ({ ...f, konfirmasi: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowSandi(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}