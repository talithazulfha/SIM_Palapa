import { useEffect, useState } from 'react';
import { akunApi, nilaiApi, pendaftaranApi } from '../../lib/api';

export default function PesertaNilaiPage() {
  const [nilaiFinal, setNilaiFinal]         = useState<any[]>([]);
  const [selectedKelas, setSelectedKelas] = useState<any>(null);
  const [loading, setLoading]               = useState(true);
  const [error, setError]                   = useState(false);

  const [pendList, setPendList]       = useState<any[]>([]);
  const [pendId, setPendId]           = useState<number | null>(null);

  // 1) ambil semua pendaftaran peserta (bisa >1 jika pernah ikut program lain)
  useEffect(() => {
    async function loadPend() {
      try {
        const prof = await akunApi.profile();
        if (!prof?.peserta) { setLoading(false); return; }

        const p = await pendaftaranApi.findByPeserta(prof.peserta.id_peserta);
        const list = Array.isArray(p) ? p : [];
        if (list.length === 0) { setLoading(false); return; }

        setPendList(list);
        const utama = list.find((x: any) => x.status === 'aktif') ?? list[0];
        setPendId(utama.id_pendaftaran);
      } catch {
        setError(true);
        setLoading(false);
      }
    }
    loadPend();
  }, []);

  // 2) ambil nilai untuk pendaftaran yang dipilih
  useEffect(() => {
    if (pendId == null) return;
    let batal = false;
    async function loadNilai() {
      setLoading(true);
      setError(false);
      try {
        const final = await nilaiApi.getNilaiFinal(pendId as number);
        if (batal) return;
        const data = Array.isArray(final) ? final : [];
        setNilaiFinal(data);
        setSelectedKelas(data.length > 0 ? data[0] : null);
      } catch {
        if (!batal) setError(true);
      } finally {
        if (!batal) setLoading(false);
      }
    }
    loadNilai();
    return () => { batal = true; };
  }, [pendId]);

  const grade      = (n: number) => n >= 80 ? 'A' : n >= 70 ? 'B' : n >= 60 ? 'C' : 'D';
  const gradeColor = (n: number) => n >= 80 ? 'badge-green' : n >= 70 ? 'badge-blue' : n >= 60 ? 'badge-amber' : 'badge-red';
  const keterangan = (n: number) => n >= 80 ? 'Sangat Baik' : n >= 70 ? 'Baik' : n >= 60 ? 'Cukup' : 'Kurang';

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Nilai Saya</h1>
          <p className="page-sub">Lihat nilai dan hasil belajar</p>
        </div>
        {pendList.length > 1 && (
          <select
            className="form-control"
            style={{ maxWidth: '280px' }}
            value={pendId ?? ''}
            onChange={e => setPendId(Number(e.target.value))}
          >
            {pendList.map((x: any) => (
              <option key={x.id_pendaftaran} value={x.id_pendaftaran}>
                {x.program?.toUpperCase()} · {x.nomor_identitas || '#' + x.id_pendaftaran} · {x.status}
              </option>
            ))}
          </select>
        )}
      </div>

      {error ? (
        <div className="card">
          <div className="card-body">
            <div className="alert alert-red">Gagal memuat data nilai. Coba refresh halaman.</div>
          </div>
        </div>
      ) : nilaiFinal.length === 0 ? (
        <div className="card">
          <div className="empty">
            <div className="empty-icon">📊</div>
            <div className="empty-text">Belum ada nilai yang disetujui</div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '20px' }}>

          <div className="card">
            <div className="card-header"><span className="card-title">Mata Kuliah</span></div>
            {nilaiFinal.map((n: any, i: number) => (
              <div
                key={i}
                onClick={() => setSelectedKelas(n)}
                style={{
                  padding: '10px 16px',
                  borderBottom: '1px solid var(--border)',
                  cursor: 'pointer',
                  fontSize: '.84rem',
                  background: selectedKelas?.kelas === n.kelas ? 'var(--blue-lt)' : '',
                }}
              >
                <div style={{ fontWeight: 500 }}>{n.kelas}</div>
                <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '.78rem', color: 'var(--text3)' }}>{n.nilai_final?.toFixed(1)}</span>
                  <span className={`badge ${gradeColor(n.nilai_final || 0)}`}>{grade(n.nilai_final || 0)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">
                {selectedKelas ? selectedKelas.kelas : 'Detail Nilai'}
              </span>
              {selectedKelas && (
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: "'Fraunces', serif" }}>
                    {selectedKelas.nilai_final?.toFixed(1)}
                  </span>
                  <span className={`badge ${gradeColor(selectedKelas.nilai_final || 0)}`}>
                    {grade(selectedKelas.nilai_final || 0)}
                  </span>
                  <span style={{ fontSize: '.8rem', color: 'var(--text2)' }}>
                    {keterangan(selectedKelas.nilai_final || 0)}
                  </span>
                </div>
              )}
            </div>

            {!selectedKelas ? (
              <div className="empty">
                <div className="empty-icon">📊</div>
                <div className="empty-text">Pilih mata kuliah</div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Komponen</th>
                      <th style={{ textAlign: 'center' }}>Bobot</th>
                      <th style={{ textAlign: 'center' }}>Nilai</th>
                      <th style={{ textAlign: 'center' }}>Kontribusi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedKelas.detail_komponen || []).map((d: any, i: number) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 500 }}>{d.nama}</td>
                        <td style={{ textAlign: 'center', fontSize: '.82rem' }}>{d.bobot_snapshot}%</td>
                        <td style={{ textAlign: 'center', fontSize: '.82rem' }}>{d.nilai}</td>
                        <td style={{ textAlign: 'center', fontSize: '.82rem' }}>{d.kontribusi}</td>
                      </tr>
                    ))}
                    <tr style={{ borderTop: '2px solid var(--border)', fontWeight: 600 }}>
                      <td colSpan={3} style={{ textAlign: 'right', paddingRight: '12px', fontSize: '.84rem' }}>
                        Nilai Final
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`badge ${gradeColor(selectedKelas.nilai_final || 0)}`}>
                          {selectedKelas.nilai_final?.toFixed(1)}
                        </span>
                      </td>
                    </tr>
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