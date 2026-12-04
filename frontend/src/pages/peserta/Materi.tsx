import { useEffect, useState } from 'react';
import { akunApi, kelasApi, materiApi, pendaftaranApi, pertemuanApi } from '../../lib/api';
import { formatDate } from '../../lib/auth';

export default function PesertaMateriPage() {
  const [kelas, setKelas]                 = useState<any[]>([]);
  const [selectedKelas, setSelectedKelas] = useState<number>(0);
  const [materiList, setMateriList]         = useState<any[]>([]);
  const [aktivePend, setAktivePend]         = useState<any>(null);
  const [loading, setLoading]               = useState(true);
  const [loadingM, setLoadingM]             = useState(false);
  const [ppktPertemuanCount, setPpktPertemuanCount] = useState<number>(0);

  useEffect(() => {
    async function load() {
      try {
        const prof = await akunApi.profile();
        if (prof?.peserta) {
          const pendList = await pendaftaranApi.findByPeserta(prof.peserta.id_peserta);
          const aktif = Array.isArray(pendList)
            ? pendList.find((p: any) => p.status === 'aktif')
            : null;
          setAktivePend(aktif || null);
          if (aktif) {
            const mkl = await kelasApi.findAll(aktif.program);
            setKelas(mkl);
          }
        }
      } catch (e) {
        console.error('error di load:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function loadMateri(kelasId: number) {
    setSelectedKelas(kelasId);
    setLoadingM(true);
    setPpktPertemuanCount(0);
    try {
      if (aktivePend?.program === 'privat') {
        const data = await materiApi.getMateriPrivat(aktivePend.id_pendaftaran, kelasId);
        setMateriList(Array.isArray(data) ? data : []);
      } else {
        const [data, pertemuanList] = await Promise.all([
          materiApi.getMateriPPKT(kelasId),
          pertemuanApi.getPertemuanPPKT(kelasId),
        ]);

        const terlaksana = Array.isArray(pertemuanList)
          ? pertemuanList.filter((p: any) => {
              if (p.status) return p.status === 'terlaksana' || p.status === 'selesai';
              if (p.tanggal) return new Date(p.tanggal) <= new Date();
              return true;
            }).length
          : 0;

        setPpktPertemuanCount(terlaksana);

        const normalized = Array.isArray(data)
          ? data.map((m: any) => ({
              materi: m,
              unlocked: m.pertemuan_ke === null || m.pertemuan_ke === undefined || m.pertemuan_ke <= terlaksana,
            }))
          : [];
        setMateriList(normalized);
      }
    } catch (e) {
      console.error('error loadMateri:', e);
      setMateriList([]);
    } finally {
      setLoadingM(false);
    }
  }

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  if (!aktivePend) return (
    <div className="empty">
      <div className="empty-icon">📚</div>
      <div className="empty-text">Anda belum memiliki pendaftaran aktif</div>
    </div>
  );

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Materi Pembelajaran</h1>
          <p className="page-sub">Akses materi program {aktivePend.program?.toUpperCase()}</p>
        </div>
      </div>

      {kelas.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">📚</div>
          <div className="empty-text">Belum ada mata kuliah tersedia</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '20px' }}>
          <div className="card">
            <div className="card-header"><span className="card-title">Mata Kuliah</span></div>
            {kelas.map((m: any) => (
              <div
                key={m.id_kelas}
                onClick={() => loadMateri(m.id_kelas)}
                style={{
                  padding: '10px 16px',
                  borderBottom: '1px solid var(--border)',
                  cursor: 'pointer',
                  fontSize: '.84rem',
                  background: selectedKelas === m.id_kelas ? 'var(--blue-lt)' : '',
                }}
              >
                {m.nama}
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">Daftar Materi</span>

              {selectedKelas > 0 && aktivePend.program !== 'privat' && (
                <span style={{ fontSize: '.76rem', color: 'var(--text3)', marginLeft: 'auto' }}>
                  {ppktPertemuanCount} pertemuan terlaksana
                </span>
              )}
            </div>

            {!selectedKelas ? (
              <div className="empty">
                <div className="empty-icon">📚</div>
                <div className="empty-text">Pilih mata kuliah</div>
              </div>
            ) : loadingM ? (
              <div className="loading"><div className="spinner" /></div>
            ) : materiList.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">📄</div>
                <div className="empty-text">Belum ada materi tersedia</div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Judul</th>
                      <th>Pertemuan ke-</th>
                      <th>File</th>
                      <th>Upload</th>
                    </tr>
                  </thead>
                  <tbody>
                    {materiList.map((item: any) => {
                      const m        = item.materi || item;
                      const unlocked = item.unlocked !== undefined ? item.unlocked : true;
                      return (
                        <tr key={m.id_materi} style={{ opacity: unlocked ? 1 : 0.5 }}>
                          <td>
                            <div style={{ fontWeight: 500 }}>
                              {!unlocked && <span title="Belum tersedia">🔒 </span>}
                              {m.judul}
                            </div>
                            {m.deskripsi && (
                              <div style={{ fontSize: '.74rem', color: 'var(--text3)' }}>
                                {m.deskripsi}
                              </div>
                            )}
                            {!unlocked && (
                              <div style={{ color: '#9ca3af', fontSize: '13px', marginTop: '4px' }}>
                                🔒 {item.alasan_terkunci || `Tersedia setelah pertemuan ke-${m.pertemuan_ke}`}
                              </div>
                            )}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {m.pertemuan_ke
                              ? <span className="badge badge-blue">{m.pertemuan_ke}</span>
                              : <span style={{ color: 'var(--text3)' }}>—</span>}
                          </td>
                          <td>
                            {unlocked && m.file_url ? (
                              <a
                                href={m.file_url}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-secondary btn-sm"
                              >
                                ⬇ Download
                              </a>
                            ) : unlocked && m.link_url ? (
                              <a
                                href={m.link_url}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-secondary btn-sm"
                              >
                                🔗 Link
                              </a>
                            ) : (
                              <span className="badge badge-gray">
                                {unlocked ? '—' : 'Terkunci'}
                              </span>
                            )}
                          </td>
                          <td style={{ fontSize: '.78rem', color: 'var(--text3)' }}>
                            {formatDate(m.created_at)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}