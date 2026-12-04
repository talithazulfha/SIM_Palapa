import { useEffect, useState } from 'react';
import { akunApi, absensiApi, pendaftaranApi } from '../../lib/api';

export default function PesertaAbsensiPage() {
  const [rekap, setRekap]     = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const prof = await akunApi.profile();
        if (!prof?.peserta) { setLoading(false); return; }

        const p = await pendaftaranApi.findByPeserta(prof.peserta.id_peserta);
        const list = Array.isArray(p) ? p.filter((x: any) => x.program === 'ppkt') : [];

        if (list.length === 0) { setLoading(false); return; }

        // utamakan PPKT yang aktif, lalu yang terbaru
        const pilih = list.find((x: any) => x.status === 'aktif') ?? list[0];
        const data = await absensiApi.rekapKehadiran(pilih.id_pendaftaran);
        setRekap(data ?? null);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Rekap Absensi</h1>
          <p className="page-sub">Riwayat kehadiran program PPKT</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">Rekap Kehadiran</span></div>

        {error ? (
          <div className="card-body">
            <div className="alert alert-red">Gagal memuat data absensi. Coba refresh halaman.</div>
          </div>
        ) : !rekap ? (
          <div className="empty">
            <div className="empty-icon">📋</div>
            <div className="empty-text">Belum ada data absensi atau belum terdaftar program PPKT</div>
          </div>
        ) : (
          <div className="card-body">
            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontWeight: 600 }}>Persentase Kehadiran</span>
                <span style={{
                  fontWeight: 700, fontSize: '1.2rem',
                  color: rekap.persentase_hadir >= 80 ? 'var(--green)'
                       : rekap.persentase_hadir >= 60 ? 'var(--amber)'
                       : 'var(--red)',
                }}>
                  {rekap.persentase_hadir}%
                </span>
              </div>
              <div style={{ height: '10px', background: 'var(--border)', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${rekap.persentase_hadir}%`,
                  background: rekap.persentase_hadir >= 80 ? 'var(--green)'
                             : rekap.persentase_hadir >= 60 ? 'var(--amber)'
                             : 'var(--red)',
                  borderRadius: '999px',
                  transition: 'width 0.5s ease',
                }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '12px' }}>
              {[
                { label: 'Total',       value: rekap.total,        color: 'var(--text)'  },
                { label: 'Hadir',       value: rekap.hadir,        color: 'var(--green)' },
                { label: 'Izin',        value: rekap.izin,         color: 'var(--amber)' },
                { label: 'Sakit',       value: rekap.sakit,        color: 'var(--blue)'  },
                { label: 'Tidak Hadir', value: rekap.tidak_hadir,  color: 'var(--red)'   },
              ].map(s => (
                <div key={s.label} style={{ textAlign: 'center', padding: '12px', background: 'var(--bg)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: s.color, fontFamily: "'Fraunces', serif" }}>
                    {s.value ?? 0}
                  </div>
                  <div style={{ fontSize: '.75rem', color: 'var(--text3)', marginTop: '2px' }}>{s.label}</div>
                </div>
              ))}
            </div>

            {rekap.detail && rekap.detail.length > 0 && (
              <div style={{ marginTop: '20px' }}>
                <div className="divider" />
                <p style={{ fontWeight: 600, fontSize: '.85rem', marginBottom: '12px' }}>Detail Kehadiran</p>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr><th>Pertemuan</th><th>Mata Kuliah</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {rekap.detail.map((d: any, i: number) => (
                        <tr key={i}>
                          <td><span className="badge badge-blue">Ke-{d.pertemuan?.pertemuan_ke}</span></td>
                          <td style={{ fontSize: '.82rem' }}>{d.pertemuan?.kelas?.nama || '—'}</td>
                          <td>
                            <span className={`badge ${
                              d.status === 'hadir'  ? 'badge-green'
                            : d.status === 'izin'   ? 'badge-amber'
                            : d.status === 'sakit'  ? 'badge-blue'
                            : 'badge-red'
                            }`}>
                              {d.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}