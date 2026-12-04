import { useEffect, useState } from 'react';
import { pendaftaranApi, instrukturApi, absensiApi, kelasApi, jadwalApi } from '../../lib/api'; // 🆕 tambah jadwalApi
import { formatDate, STATUS_LABEL, STATUS_COLOR } from '../../lib/auth';
import { useToast } from '../../components/ui/Toast';

export default function InstrukturPesertaPage() {
  const { showToast } = useToast();
  const [pesertaPPKT, setPesertaPPKT]     = useState<any[]>([]);
  const [pesertaPrivat, setPesertaPrivat] = useState<any[]>([]);
  const [kelasPPKTDiampu, setKelasPPKTDiampu] = useState<any[]>([]);
  const [kelasPrivat, setKelasPrivat]   = useState<any[]>([]);
  const [loading, setLoading]             = useState(true);
  const [tab, setTab]                     = useState<'ppkt' | 'privat'>('ppkt');
  const [selected, setSelected]           = useState<any>(null);
  const [search, setSearch]               = useState('');
  const [filterStatus, setFilterStatus]   = useState('');
  const [rekap, setRekap]                 = useState<any>(null);

  // 🆕 state untuk info instruktur & jadwal privat peserta yang dipilih
  const [infoPrivat, setInfoPrivat] = useState<{ namaInstruktur: string | null; hari: string | null }>({
    namaInstruktur: null, hari: null,
  });

  useEffect(() => {
    async function load() {
      try {
        const [kelasSaya, pesertaPrivatRaw] = await Promise.all([
          instrukturApi.getKelasSaya(),
          instrukturApi.getPesertaPrivatSaya(),
        ]);

        const mkArr = Array.isArray(kelasSaya) ? kelasSaya : [];
        const ppktKelas = mkArr.filter((im: any) => im.kelas?.jenis_program === 'ppkt');
        const privatKelas = mkArr.filter((im: any) => im.kelas?.jenis_program === 'privat');

        setKelasPPKTDiampu(ppktKelas);
        setKelasPrivat(privatKelas);

        let ppkt: any[] = [];
        if (ppktKelas.length > 0) {
          ppkt = await instrukturApi.getPesertaPPKT();
        }

        setPesertaPPKT(Array.isArray(ppkt) ? ppkt : []);
        const privat = Array.isArray(pesertaPrivatRaw)
          ? pesertaPrivatRaw.map((ip: any) => ip.pendaftaran).filter(Boolean)
          : [];
        setPesertaPrivat(privat);

        if (ppktKelas.length === 0 && privat.length > 0) setTab('privat');
      } catch {
        setPesertaPPKT([]); setPesertaPrivat([]);
      } finally { setLoading(false); }
    }
    load();
  }, []);

  const HARI_SINGKAT: Record<string, string> = {
    senin: 'Senin', selasa: 'Selasa', rabu: 'Rabu', kamis: 'Kamis',
    jumat: 'Jumat', sabtu: 'Sabtu', minggu: 'Minggu',
  };

  async function handleSelect(p: any) {
    setSelected(p); setRekap(null);
    setInfoPrivat({ namaInstruktur: null, hari: null }); // 🆕 reset dulu

    try { const data = await absensiApi.rekapKehadiran(p.id_pendaftaran); setRekap(data); }
    catch { setRekap(null); }

    // 🆕 khusus untuk peserta privat: ambil nama instruktur + hari jadwal
    if (p.program === 'privat') {
      try {
        const [insAktif, bookingList] = await Promise.all([
          instrukturApi.getInstrukturAktifPrivat(p.id_pendaftaran),
          jadwalApi.bookingAktifList(p.id_pendaftaran),
        ]);
        const namaInstruktur = insAktif?.instruktur?.akun?.nama || null;
        const daftarHari = Array.isArray(bookingList)
          ? bookingList.map((b: any) => {
              const raw = b?.jadwal?.hari || b?.hari;
              return raw ? (HARI_SINGKAT[String(raw).toLowerCase()] || raw) : null;
            }).filter(Boolean)
          : [];
        const hari = daftarHari.length > 0 ? daftarHari.join(', ') : null;
        setInfoPrivat({ namaInstruktur, hari });
      } catch {
        setInfoPrivat({ namaInstruktur: null, hari: null });
      }
    }
  }

  const baseDisplayed = tab === 'ppkt' ? pesertaPPKT : pesertaPrivat;
  const displayed = baseDisplayed
    .filter((p: any) => {
      const q = search.toLowerCase();
      if (!q) return true;
      return (p.peserta?.akun?.nama || '').toLowerCase().includes(q)
        || (p.nomor_identitas || '').toLowerCase().includes(q)
        || (p.peserta?.akun?.no_hp || '').toLowerCase().includes(q);
    })
    .filter((p: any) => !filterStatus || p.status === filterStatus);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Peserta</h1>
          <p className="page-sub">Peserta yang saya kelola</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button className={`tab ${tab === 'ppkt' ? 'active' : ''}`} onClick={() => { setTab('ppkt'); setSelected(null); }}>
          PPKT ({pesertaPPKT.length})
        </button>
        <button className={`tab ${tab === 'privat' ? 'active' : ''}`} onClick={() => { setTab('privat'); setSelected(null); }}>
          Privat ({pesertaPrivat.length})
        </button>
      </div>

      {tab === 'ppkt' && kelasPPKTDiampu.length > 0 && (
        <div className="alert alert-amber" style={{ marginBottom: '12px', fontSize: '.82rem' }}>
          Anda mengampu kelas PPKT:
          {kelasPPKTDiampu.map((im: any) => (
            <span key={im.id} className="badge badge-blue" style={{ marginLeft: '6px', fontSize: '.7rem' }}>
              {im.kelas?.nama}
            </span>
          ))}.
          Semua peserta PPKT aktif di bawah ini akan menerima nilai dari Anda.
        </div>
      )}
      {tab === 'ppkt' && kelasPPKTDiampu.length === 0 && !loading && (
        <div className="alert alert-amber" style={{ marginBottom: '12px', fontSize: '.84rem' }}>
          ℹ Anda belum diampu pada kelas PPKT manapun. Hubungi admin.
        </div>
      )}
      {tab === 'privat' && pesertaPrivat.length === 0 && !loading && (
        <div className="alert alert-amber" style={{ marginBottom: '12px', fontSize: '.84rem', lineHeight: 1.6 }}>
          ℹ Belum ada peserta Privat. Peserta akan otomatis muncul di sini setelah mereka memilih jadwal ketersediaan yang telah Anda buat di halaman <a href="/instruktur/jadwal" style={{ color: 'inherit' }}>Jadwal</a>.
        </div>
      )}
      {tab === 'privat' && pesertaPrivat.length > 0 && kelasPrivat.length > 0 && (
        <div style={{ marginBottom: '12px', fontSize: '.82rem', color: 'var(--text3)' }}>
          Anda mengajarkan kelas privat:
          {kelasPrivat.map((im: any) => (
            <span key={im.id} className="badge badge-purple" style={{ marginLeft: '6px', fontSize: '.7rem' }}>
              {im.kelas?.nama}
            </span>
          ))}
          {' '}ke seluruh peserta privat di bawah.
        </div>
      )}

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <input
          type="text" placeholder="Cari nama, no. identitas, atau no. HP..."
          className="form-input" value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: '300px' }}
        />
        <select className="form-select" style={{ maxWidth: '180px' }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">Semua Status</option>
          <option value="aktif">Aktif</option>
          <option value="selesai">Selesai</option>
          <option value="menunggu_pembayaran">Menunggu Pembayaran</option>
          <option value="batal">Batal</option>
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 340px' : '1fr', gap: '20px' }}>
        <div className="card">
          {loading ? <div className="loading"><div className="spinner" /></div> : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>#</th><th>Nama</th><th>No. Identitas</th><th>No. HP</th><th>Tgl Daftar</th><th>Status</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {displayed.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text3)', padding: '32px' }}>Tidak ada peserta</td></tr>
                  ) : displayed.map((p: any, i) => (
                    <tr key={p.id_pendaftaran} style={{ background: selected?.id_pendaftaran === p.id_pendaftaran ? 'var(--blue-lt)' : '' }}>
                      <td style={{ color: 'var(--text3)' }}>{i + 1}</td>
                      <td><div style={{ fontWeight: 500 }}>{p.peserta?.akun?.nama}</div></td>
                      <td style={{ fontFamily: 'monospace', fontSize: '.78rem', color: 'var(--text2)' }}>{p.nomor_identitas || '—'}</td>
                      <td style={{ fontSize: '.78rem' }}>{p.peserta?.akun?.no_hp || '—'}</td>
                      <td style={{ fontSize: '.78rem', color: 'var(--text3)' }}>{formatDate(p.tanggal_daftar)}</td>
                      <td><span className={`badge ${STATUS_COLOR[p.status] || 'badge-gray'}`}>{STATUS_LABEL[p.status] || p.status}</span></td>
                      <td><button className="btn btn-secondary btn-sm" onClick={() => handleSelect(p)}>Detail</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selected && (
          <div className="card">
            <div className="card-header">
              <span className="card-title">Detail Peserta</span>
              <button className="btn-icon" style={{ marginLeft: 'auto' }} onClick={() => setSelected(null)}>✕</button>
            </div>
            <div className="card-body" style={{ fontSize: '.83rem' }}>

              {/* 🆕 Ringkasan khusus privat: PRIVAT · Nama Instruktur · Hari */}
              {selected.program === 'privat' && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap',
                  padding: '8px 10px', background: 'var(--bg2)', borderRadius: '8px', marginBottom: '10px',
                }}>
                  <span className="badge badge-purple" style={{ fontSize: '.72rem' }}>PRIVAT</span>
                  <span style={{ color: 'var(--text3)' }}>·</span>
                  <span style={{ fontWeight: 600 }}>
                    {infoPrivat.namaInstruktur || '— belum ada instruktur —'}
                  </span>
                  {infoPrivat.hari && (
                    <>
                      <span style={{ color: 'var(--text3)' }}>·</span>
                      <span className="badge badge-blue" style={{ fontSize: '.72rem' }}>{infoPrivat.hari}</span>
                    </>
                  )}
                </div>
              )}

              {[
                ['Nama',          selected.peserta?.akun?.nama],
                ['No. HP',        selected.peserta?.akun?.no_hp || '—'],
                ['NIK',           selected.peserta?.akun?.nik || '—'],
                ['Program',       selected.program?.toUpperCase()],
                ['No. Identitas', selected.nomor_identitas || '—'],
                ['Status',        STATUS_LABEL[selected.status] || selected.status],
                ['Tgl Daftar',    formatDate(selected.tanggal_daftar)],
              ].map(([l, v]) => (
                <div key={String(l)} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--text3)' }}>{l}</span>
                  <span style={{ fontWeight: 500 }}>{v}</span>
                </div>
              ))}

              {rekap && (
                <div style={{ marginTop: '14px' }}>
                  <div style={{ fontWeight: 600, marginBottom: '8px' }}>Rekap Kehadiran</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {[
                      ['Hadir',       rekap.hadir,       'badge-green'],
                      ['Izin',        rekap.izin,        'badge-blue'],
                      ['Sakit',       rekap.sakit,       'badge-amber'],
                      ['Tidak Hadir', rekap.tidak_hadir, 'badge-red'],
                    ].map(([label, val, cls]) => (
                      <div key={String(label)} style={{ padding: '8px', border: '1px solid var(--border)', borderRadius: '8px', textAlign: 'center' }}>
                        <div className={`badge ${cls}`} style={{ marginBottom: '4px' }}>{label}</div>
                        <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{val ?? 0}</div>
                      </div>
                    ))}
                  </div>
                  {rekap.persentase_kehadiran !== undefined && (
                    <div style={{ marginTop: '10px', padding: '8px', background: 'var(--bg2)', borderRadius: '8px', textAlign: 'center', fontSize: '.84rem' }}>
                      Kehadiran: <strong>{rekap.persentase_kehadiran}%</strong>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}