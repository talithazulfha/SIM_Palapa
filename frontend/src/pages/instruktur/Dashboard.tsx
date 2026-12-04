import { useEffect, useState } from 'react';
import { akunApi, instrukturApi } from '../../lib/api';
import { getNama } from '../../lib/auth';

export default function InstrukturDashboard() {
  const [profile, setProfile]         = useState<any>(null);
  const [kelasDiampu, setKelasDiampu] = useState<any[]>([]);
  const [pesertaPrivat, setPesertaPrivat] = useState<any[]>([]); // 🆕
  const [loading, setLoading]         = useState(true);
  const nama = getNama();

  useEffect(() => {
    async function load() {
      try {
        const prof = await akunApi.profile();
        setProfile(prof);

        const mk = await instrukturApi.getKelasSaya();
        setKelasDiampu(Array.isArray(mk) ? mk : []);

        const pp = await instrukturApi.getPesertaPrivatSaya();
        setPesertaPrivat(Array.isArray(pp) ? pp : []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  async function handleUploadTTD(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !profile?.instruktur?.id_instruktur) return;
    try {
      await instrukturApi.uploadTTDFile(profile.instruktur.id_instruktur, file);
      const prof = await akunApi.profile();
      setProfile(prof);
    } catch (err) { console.error(err); }
    finally { e.target.value = ''; }
  }

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Selamat datang, {nama}!</h1>
          <p className="page-sub">Instruktur LKP Palapa Computer</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon-wrap stat-icon-blue">
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24"><path d="M12 2l9 7-9 7-9-7z M3 9l9 7 9-7 M3 15l9 7 9-7"/></svg>
          </div>
          <div className="stat-label">Kelas Diampu</div>
          <div className="stat-value">{kelasDiampu.length}</div>
          <div className="stat-sub">Kelas yang Anda ampu</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrap stat-icon-purple">
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
              <path d="M16 14c1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3 1.34 3 3 3zM8 14c1.66 0 3-1.34 3-3S9.66 8 8 8s-3 1.34-3 3 1.34 3 3 3zM8 16c-2.67 0-8 1.34-8 4v2h10v-2c0-.99.36-2.71 2.34-4.02A9.5 9.5 0 0 0 8 16zM16 16c-.29 0-.62.02-.97.05C16.42 17.13 17 18.7 17 20v2h7v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
          </div>
          <div className="stat-label">Peserta Privat</div>
          <div className="stat-value">{pesertaPrivat.length}</div>
          <div className="stat-sub">Peserta privat yang Anda ajar</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrap stat-icon-green">
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"/></svg>
          </div>
          <div className="stat-label">Status Instruktur</div>
          <div className="stat-value" style={{ fontSize: '1rem' }}>
            {profile?.instruktur?.aktif !== false ? 'Aktif' : 'Nonaktif'}
          </div>
          <div className="stat-sub">Status akun instruktur</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrap stat-icon-amber">
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
          </div>
          <div className="stat-label">Tanda Tangan</div>
          <div className="stat-value" style={{ fontSize: '1rem' }}>
            {profile?.instruktur?.ttd_url ? 'Sudah Upload' : 'Belum'}
          </div>
          <div className="stat-sub">{profile?.instruktur?.ttd_url ? 'TTD sudah tersedia' : 'Silakan upload TTD'}</div>

          <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', marginTop: '8px', display: 'inline-block' }}>
            {profile?.instruktur?.ttd_url ? '↺ Ganti TTD' : '⬆ Upload TTD'}
            <input
              type="file"
              accept=".jpg,.jpeg,.png"
              style={{ display: 'none' }}
              onChange={handleUploadTTD}
            />
          </label>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Kelas yang Saya Ampu</span>
        </div>
        {kelasDiampu.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">📚</div>
            <div className="empty-text">Anda belum diampu pada kelas manapun</div>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Nama Kelas</th><th>Program</th><th>Status</th></tr>
              </thead>
              <tbody>
                {kelasDiampu.map((im: any) => (
                  <tr key={im.id}>
                    <td style={{ fontWeight: 500 }}>{im.kelas?.nama}</td>
                    <td>
                      <span className={`badge ${im.kelas?.jenis_program === 'ppkt' ? 'badge-blue' : 'badge-purple'}`}>
                        {im.kelas?.jenis_program?.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${im.is_aktif ? 'badge-green' : 'badge-red'}`}>
                        {im.is_aktif ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {profile?.instruktur && (
        <div className="card" style={{ marginTop: '20px' }}>
          <div className="card-header">
            <span className="card-title">Tanda Tangan Digital</span>
          </div>
          <div className="card-body">
            {profile.instruktur.ttd_url ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <img src={profile.instruktur.ttd_url} alt="TTD" style={{ maxHeight: '80px', maxWidth: '200px', border: '1px solid var(--border)', borderRadius: '8px' }} />
                <div>
                  <div style={{ fontWeight: 500, fontSize: '.85rem' }}>TTD sudah diupload</div>
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', marginTop: '8px', display: 'inline-block' }}>
                    Ganti TTD
                    <input type="file" accept=".jpg,.jpeg,.png" style={{ display: 'none' }} onChange={handleUploadTTD} />
                  </label>
                </div>
              </div>
            ) : (
              <div>
                <p style={{ fontSize: '.84rem', color: 'var(--text2)', marginBottom: '12px' }}>
                  Upload tanda tangan digital untuk digunakan pada sertifikat.
                </p>
                <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer', display: 'inline-block' }}>
                  ⬆ Upload TTD
                  <input type="file" accept=".jpg,.jpeg,.png" style={{ display: 'none' }} onChange={handleUploadTTD} />
                </label>
                <p style={{ fontSize: '.72rem', color: 'var(--text3)', marginTop: '6px' }}>Format: JPG, PNG · Maks 2MB</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}