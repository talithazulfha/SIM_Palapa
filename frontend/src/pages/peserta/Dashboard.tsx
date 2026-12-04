import { useEffect, useState } from 'react';
import { akunApi, pendaftaranApi, kelasApi, materiApi, pertemuanApi, nilaiApi, absensiApi, instrukturApi } from '../../lib/api';
import { getNama, formatDate, STATUS_LABEL, STATUS_COLOR } from '../../lib/auth';

export default function PesertaDashboard() {
  const [pendaftaran, setPendaftaran]         = useState<any[]>([]);
  const [recentMateri, setRecentMateri]       = useState<any[]>([]);
  const [recentPertemuan, setRecentPertemuan] = useState<any[]>([]);
  const [rekapAbsensi, setRekapAbsensi]       = useState<any>(null);
  const [nilaiFinal, setNilaiFinal]           = useState<any[]>([]);
  const [sertifikat, setSertifikat]           = useState<any[]>([]);
  const [instrukturAktif, setInstrukturAktif] = useState<any>(null);
  const [loading, setLoading]                 = useState(true);
  const nama = getNama();

  useEffect(() => {
    async function load() {
      try {
        const prof = await akunApi.profile();
        if (!prof?.peserta?.id_peserta) return;

        const p = await pendaftaranApi.findByPeserta(prof.peserta.id_peserta);
        const pList = Array.isArray(p) ? p : [];
        setPendaftaran(pList);
        setSertifikat(pList.filter((x: any) => x.sertifikat_generated));

        const aktif = pList.find((x: any) => x.status === 'aktif');
        if (!aktif) return;

        await Promise.allSettled([
          kelasApi.findAll(aktif.program).then(async (mkl: any[]) => {
            if (!mkl?.length) return;
            const m = aktif.program === 'privat'
              ? await materiApi.getMateriPrivat(aktif.id_pendaftaran, mkl[0].id_kelas)
              : await materiApi.getMateriPPKT(mkl[0].id_kelas);
            setRecentMateri(Array.isArray(m) ? m.slice(0, 3) : []);
          }),
          aktif.program === 'privat'
            ? pertemuanApi.getPertemuanPrivat(aktif.id_pendaftaran).then((pt: any[]) => {
                setRecentPertemuan(Array.isArray(pt) ? pt.slice(-3).reverse() : []);
              })
            : absensiApi.rekapKehadiran(aktif.id_pendaftaran).then((r: any) => {
                setRekapAbsensi(r);
              }).catch(() => {}),
          nilaiApi.getNilaiFinal(aktif.id_pendaftaran).then((nf: any) => {
            setNilaiFinal(Array.isArray(nf) ? nf.slice(0, 3) : []);
          }).catch(() => {}),
          aktif.program === 'privat'
            ? instrukturApi.getInstrukturAktifPrivat(aktif.id_pendaftaran).then((ia: any) => {
                setInstrukturAktif(ia);
              }).catch(() => {})
            : Promise.resolve(),
        ]);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  const aktifPend = pendaftaran.find(p => p.status === 'aktif');

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Halo, {nama}! 👋</h1>
          <p className="page-sub">
            {aktifPend
              ? `Program ${aktifPend.program === 'privat' && instrukturAktif?.instruktur?.akun?.nama
                  ? `PRIVAT - ${instrukturAktif.instruktur.akun.nama}`
                  : aktifPend.program?.toUpperCase()} aktif · ${aktifPend.nomor_identitas || '#' + aktifPend.id_pendaftaran}`
              : 'Portal Peserta LKP Palapa Computer'}
          </p>
        </div>
      </div>

      {pendaftaran.length > 0 && !pendaftaran.some((p: any) => ['aktif', 'menunggu_pembayaran'].includes(p.status)) && (
        <div className="card" style={{ padding: '14px 16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '200px' }}>
            <div style={{ fontWeight: 600, fontSize: '.88rem' }}>Mau ambil program lain?</div>
            <div style={{ fontSize: '.78rem', color: 'var(--text3)', marginTop: '2px' }}>Data diri dan berkasmu dipakai ulang, tinggal pilih program.</div>
          </div>
          <a href="/daftar" className="btn btn-primary">Daftar Program Baru</a>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px', marginBottom: '24px' }}>

        <div className="card">
          <div className="card-header">
            <span className="card-title">📚 Materi Terbaru</span>
            <a href="/peserta/materi" style={{ fontSize: '.76rem', color: 'var(--blue)', marginLeft: 'auto' }}>Lihat semua →</a>
          </div>
          {recentMateri.length === 0 ? (
            <div style={{ padding: '16px', fontSize: '.82rem', color: 'var(--text3)', textAlign: 'center' }}>Belum ada materi</div>
          ) : recentMateri.map((item: any) => {
            const m = item.materi || item;
            return (
              <div key={m.id_materi} style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 500, fontSize: '.84rem' }}>{m.judul}</div>
                <div style={{ fontSize: '.72rem', color: 'var(--text3)', marginTop: '2px' }}>{formatDate(m.created_at)}</div>
              </div>
            );
          })}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">
              {aktifPend?.program === 'ppkt' ? '🗓️ Absensi' : '📅 Pertemuan Terakhir'}
            </span>
            <a
              href={aktifPend?.program === 'ppkt' ? '/peserta/absensi' : '/peserta/jadwal'}
              style={{ fontSize: '.76rem', color: 'var(--blue)', marginLeft: 'auto' }}
            >
              Lihat semua →
            </a>
          </div>

          {aktifPend?.program === 'ppkt' ? (
            rekapAbsensi == null ? (
              <div style={{ padding: '16px', fontSize: '.82rem', color: 'var(--text3)', textAlign: 'center' }}>
                Belum ada data absensi
              </div>
            ) : (
              <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(() => {
                  const hadir  = rekapAbsensi.hadir ?? 0;
                  const total  = rekapAbsensi.total ?? 0;
                  const persen = total > 0 ? Math.round((hadir / total) * 100) : 0;
                  const color  = persen >= 75 ? '#16a34a' : persen >= 50 ? '#d97706' : '#dc2626';
                  return (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.82rem' }}>
                        <span style={{ color: 'var(--text2)' }}>Kehadiran</span>
                        <span style={{ fontWeight: 600, color }}>{persen}%</span>
                      </div>
                      <div style={{ background: 'var(--border)', borderRadius: '99px', height: '8px', overflow: 'hidden' }}>
                        <div style={{ width: `${persen}%`, background: color, height: '100%', borderRadius: '99px', transition: 'width .4s' }} />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginTop: '4px' }}>
                        {[
                          { label: 'Hadir', value: rekapAbsensi.hadir ?? 0, color: '#16a34a' },
                          { label: 'Izin',  value: rekapAbsensi.izin  ?? 0, color: '#2563eb' },
                          { label: 'Alfa',  value: rekapAbsensi.alfa  ?? 0, color: '#dc2626' },
                        ].map(({ label, value, color: c }) => (
                          <div key={label} style={{ textAlign: 'center', background: 'var(--bg)', borderRadius: '8px', padding: '8px 4px', border: '1px solid var(--border)' }}>
                            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: c }}>{value}</div>
                            <div style={{ fontSize: '.7rem', color: 'var(--text3)' }}>{label}</div>
                          </div>
                        ))}
                      </div>
                      <div style={{ fontSize: '.75rem', color: 'var(--text3)', textAlign: 'center' }}>
                        {hadir} dari {total} pertemuan
                      </div>
                    </>
                  );
                })()}
              </div>
            )
          ) : (
            recentPertemuan.length === 0 ? (
              <div style={{ padding: '16px', fontSize: '.82rem', color: 'var(--text3)', textAlign: 'center' }}>
                Belum ada pertemuan
              </div>
            ) : recentPertemuan.map((pt: any) => (
              <div key={pt.id_pertemuan} style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge badge-purple" style={{ fontSize: '.7rem' }}>Ke-{pt.pertemuan_ke}</span>
                  <span style={{ fontSize: '.72rem', color: 'var(--text3)' }}>{formatDate(pt.tanggal)}</span>
                </div>
                <div style={{ fontSize: '.8rem', marginTop: '4px' }}>{pt.kelas?.nama || '—'}</div>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">📊 Nilai</span>
            <a href="/peserta/nilai" style={{ fontSize: '.76rem', color: 'var(--blue)', marginLeft: 'auto' }}>Lihat semua →</a>
          </div>
          {nilaiFinal.length === 0 ? (
            <div style={{ padding: '16px', fontSize: '.82rem', color: 'var(--text3)', textAlign: 'center' }}>Belum ada nilai</div>
          ) : nilaiFinal.map((n: any, i) => {
            const val   = n.nilai_akhir || 0;
            const grade = val >= 80 ? 'A' : val >= 70 ? 'B' : val >= 60 ? 'C' : 'D';
            return (
              <div key={i} style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '.84rem', fontWeight: 500 }}>{n.kelas?.nama || n.nama_kelas || '—'}</span>
                <span className={`badge ${val >= 80 ? 'badge-green' : val >= 70 ? 'badge-blue' : val >= 60 ? 'badge-amber' : 'badge-red'}`}>
                  {grade} ({val.toFixed(0)})
                </span>
              </div>
            );
          })}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">🎓 Sertifikat</span>
            <a href="/peserta/sertifikat" style={{ fontSize: '.76rem', color: 'var(--blue)', marginLeft: 'auto' }}>Lihat semua →</a>
          </div>
          {sertifikat.length === 0 ? (
            <div style={{ padding: '16px', fontSize: '.82rem', color: 'var(--text3)', textAlign: 'center' }}>Belum ada sertifikat</div>
          ) : sertifikat.map((p: any) => (
            <div key={p.id_pendaftaran} style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`badge ${p.program === 'ppkt' ? 'badge-blue' : 'badge-purple'}`}>{p.program?.toUpperCase()}</span>
                <span className="badge badge-green">✓ Terbit</span>
              </div>
              {p.nomor_sertifikat && (
                <div style={{ fontSize: '.72rem', fontFamily: 'monospace', color: 'var(--text3)', marginTop: '4px' }}>{p.nomor_sertifikat}</div>
              )}
            </div>
          ))}
        </div>

      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">Riwayat Pendaftaran</span></div>
        {pendaftaran.length === 0 ? (
          <div className="empty"><div className="empty-icon">📋</div><div className="empty-text">Belum ada pendaftaran</div></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>No. Identitas</th><th>Program</th><th>Status</th><th>Sertifikat</th><th>Tanggal Daftar</th></tr>
              </thead>
              <tbody>
                {pendaftaran.map((p: any) => (
                  <tr key={p.id_pendaftaran}>
                    <td style={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '.8rem' }}>{p.nomor_identitas || '—'}</td>
                    <td><span className={`badge ${p.program === 'ppkt' ? 'badge-blue' : 'badge-purple'}`}>{p.program?.toUpperCase()}</span></td>
                    <td><span className={`badge ${STATUS_COLOR[p.status] || 'badge-gray'}`}>{STATUS_LABEL[p.status] || p.status}</span></td>
                    <td>{p.sertifikat_generated ? <span className="badge badge-green">✓ Terbit</span> : <span className="badge badge-gray">Belum</span>}</td>
                    <td style={{ fontSize: '.78rem', color: 'var(--text3)' }}>{formatDate(p.tanggal_daftar)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}