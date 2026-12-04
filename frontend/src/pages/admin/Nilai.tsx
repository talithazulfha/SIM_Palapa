import { useEffect, useState } from 'react';
import { pendaftaranApi, nilaiApi, kelasApi, periodePenilaianApi } from '../../lib/api';
import { STATUS_LABEL, STATUS_COLOR } from '../../lib/auth';
import KomponenNilaiPanel from '../../components/nilai/KomponenNilaiPanel';
import { useToast } from '../../components/ui/Toast';

export default function AdminNilaiPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab]         = useState<'ppkt' | 'privat' | 'komponen' | 'periode'>('ppkt');
  const [pesertaPPKT, setPesertaPPKT]     = useState<any[]>([]);
  const [pesertaPrivat, setPesertaPrivat] = useState<any[]>([]);
  const [kelas, setKelas]                 = useState<any[]>([]); // NEW: semua data kelas/mata kuliah
  const [selectedPend, setSelectedPend]   = useState<any>(null);
  const [nilaiList, setNilaiList]         = useState<any[]>([]);
  const [nilaiFinal, setNilaiFinal]       = useState<any[]>([]);
  const [selectedKelas, setSelectedKelas] = useState<string | null>(null);
  const [komponenProgram, setKomponenProgram] = useState<'ppkt' | 'privat'>('ppkt');
  const [komponenKelasId, setKomponenKelasId] = useState<number | null>(null);
  const [loading, setLoading]   = useState(false);
  const [savingAksi, setSavingAksi] = useState(false);

  // NEW: search peserta
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [ppkt, privat, kelasData] = await Promise.all([
          pendaftaranApi.findAll('ppkt', 'aktif'),
          pendaftaranApi.findAll('privat', 'aktif'),
          kelasApi.findAll(),
        ]);
        setPesertaPPKT(Array.isArray(ppkt) ? ppkt : []);
        setPesertaPrivat(Array.isArray(privat) ? privat : []);
        setKelas(Array.isArray(kelasData) ? kelasData : []);
      } catch (e) { console.error(e); }
    }
    load();
  }, []);

  async function loadNilai(p: any) {
    setSelectedPend(p);
    setSelectedKelas(null);
    setLoading(true);
    try {
      const [nd, nf] = await Promise.all([
        nilaiApi.getNilai(p.id_pendaftaran),
        nilaiApi.getNilaiFinal(p.id_pendaftaran),
      ]);
      setNilaiList(Array.isArray(nd) ? nd : []);
      setNilaiFinal(Array.isArray(nf) ? nf : []);
    } catch {
      setNilaiList([]);
      setNilaiFinal([]);
    } finally {
      setLoading(false);
    }
  }

  // NEW: daftar kelas yang "diambil" peserta terpilih, terlepas dari sudah ada nilai atau belum.
  // Asumsi: PPKT = semua kelas dengan jenis_program ppkt/both (kurikulum bersama).
  // Privat = kelas spesifik dari data pendaftaran kalau tersedia, fallback ke semua kelas privat.
  const kelasPesertaAktif: any[] = (() => {
    if (!selectedPend) return [];
    if (selectedPend.program === 'ppkt') {
      return kelas.filter((k: any) => k.jenis_program === 'ppkt' || k.jenis_program === 'both');
    }
    // privat
    if (selectedPend.kelas) {
      return Array.isArray(selectedPend.kelas) ? selectedPend.kelas : [selectedPend.kelas];
    }
    return kelas.filter((k: any) => k.jenis_program === 'privat' || k.jenis_program === 'both');
  })();

  // Gabungkan nama kelas dari kurikulum peserta dengan data nilai final (kalau ada)
  const kelasList: string[] = kelasPesertaAktif.map((k: any) => k.nama);

  const nilaiForKelas = nilaiFinal.find((n: any) => n.kelas === selectedKelas);
  const komponenForKelas: any[] = nilaiForKelas?.detail_komponen ?? [];

  const statusNilai    = nilaiList.length > 0 ? nilaiList[0].status : null;

  // NEW: id & status nilai spesifik untuk kelas yang lagi dibuka (detail view)
  const selectedKelasId: number | null =
    kelasPesertaAktif.find((k: any) => k.nama === selectedKelas)?.id_kelas ?? null;
  const nilaiItemsKelasIni = nilaiList.filter(
    (n: any) => n.komponen?.kelas?.nama === selectedKelas,
  );
  const statusKelasIni: 'approved' | 'submitted' | 'draft' | null =
    nilaiItemsKelasIni.length === 0
      ? null
      : nilaiItemsKelasIni.every((n: any) => n.status === 'approved')
      ? 'approved'
      : nilaiItemsKelasIni.some((n: any) => n.status === 'submitted')
      ? 'submitted'
      : 'draft';

  async function handleFinalisasi() {
    if (!selectedPend || !selectedKelasId) return;
    if (!confirm(`OK-kan nilai ${selectedPend.peserta?.akun?.nama} untuk kelas "${selectedKelas}"? Setelah ini instruktur tidak bisa mengubah nilai lagi.`)) return;
    setSavingAksi(true);
    try {
      const res = await nilaiApi.finalisasi(selectedPend.id_pendaftaran, selectedKelasId);
      showToast(res?.message || 'Nilai berhasil di-OK-kan');
      await loadNilai(selectedPend);
      setSelectedKelas(selectedKelas); // tetap di kelas yang sama setelah reload
    } catch (e: any) {
      showToast(e.message, 'error');
    } finally {
      setSavingAksi(false);
    }
  }

  async function handleBukaKembali() {
    if (!selectedPend || !selectedKelasId) return;
    if (!confirm('Buka kembali nilai kelas ini supaya instruktur bisa merevisi?')) return;
    setSavingAksi(true);
    try {
      const res = await nilaiApi.bukaEdit(selectedPend.id_pendaftaran, selectedKelasId);
      showToast(res?.message || 'Nilai dibuka kembali');
      await loadNilai(selectedPend);
      setSelectedKelas(selectedKelas);
    } catch (e: any) {
      showToast(e.message, 'error');
    } finally {
      setSavingAksi(false);
    }
  }

  const gradeColor = (n: number) =>
    n >= 80 ? 'badge-green' : n >= 70 ? 'badge-blue' : n >= 60 ? 'badge-amber' : 'badge-red';
  const grade = (n: number) =>
    n >= 80 ? 'A' : n >= 70 ? 'B' : n >= 60 ? 'C' : 'D';

  const displayedAll = activeTab === 'ppkt' ? pesertaPPKT : pesertaPrivat;

  // NEW: filter peserta sesuai pencarian nama
  const displayed = displayedAll.filter((p: any) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.peserta?.akun?.nama?.toLowerCase().includes(q) ||
      p.peserta?.akun?.no_hp?.includes(q) ||
      p.nomor_identitas?.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Nilai</h1>
          <p className="page-sub">Approve dan kelola nilai peserta</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button
          className={`tab ${activeTab === 'ppkt' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('ppkt');
            setSelectedPend(null);
            setNilaiList([]);
            setNilaiFinal([]);
            setSelectedKelas(null);
            setSearch('');
          }}
        >
          PPKT ({pesertaPPKT.length})
        </button>
        <button
          className={`tab ${activeTab === 'privat' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('privat');
            setSelectedPend(null);
            setNilaiList([]);
            setNilaiFinal([]);
            setSelectedKelas(null);
            setSearch('');
          }}
        >
          Privat ({pesertaPrivat.length})
        </button>
        <button
          className={`tab ${activeTab === 'komponen' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('komponen');
            setSelectedPend(null);
            setKomponenKelasId(null);
          }}
        >
          ⚙ Komponen Nilai
        </button>
        <button
          className={`tab ${activeTab === 'periode' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('periode');
            setSelectedPend(null);
          }}
        >
          🗓 Periode Penilaian PPKT
        </button>
      </div>

      {activeTab === 'periode' ? (
        <PeriodePenilaianTabView />
      ) : activeTab === 'komponen' ? (
        <KomponenNilaiTabView kelas={kelas} komponenProgram={komponenProgram} setKomponenProgram={setKomponenProgram} komponenKelasId={komponenKelasId} setKomponenKelasId={setKomponenKelasId} />
      ) : (
      <>
      {/* NEW: search bar peserta */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
        <div style={{ position: 'relative', maxWidth: '280px', flex: 1 }}>
          <span
            style={{
              position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)',
              fontSize: '.85rem', color: 'var(--text3)', pointerEvents: 'none',
            }}
          >
            🔍
          </span>
          <input
            className="form-input"
            style={{ width: '100%', paddingLeft: '32px', paddingRight: search ? '30px' : '12px', fontSize: '.84rem' }}
            placeholder="Cari nama / No. HP peserta..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Hapus pencarian"
              style={{
                position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)',
                border: 'none', background: 'transparent', cursor: 'pointer',
                color: 'var(--text3)', fontSize: '.9rem', lineHeight: 1, padding: '2px 4px',
              }}
            >
              ✕
            </button>
          )}
        </div>
        <span style={{ fontSize: '.8rem', color: 'var(--text3)' }}>{displayed.length} peserta</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '20px' }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Peserta Aktif</span>
          </div>
          <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
            {displayed.length === 0 ? (
              <div style={{ padding: '16px', fontSize: '.82rem', color: 'var(--text3)', textAlign: 'center' }}>
                {displayedAll.length === 0 ? 'Belum ada peserta' : `Tidak ditemukan untuk "${search}"`}
              </div>
            ) : (
              displayed.map((p: any) => (
                <div
                  key={p.id_pendaftaran}
                  onClick={() => loadNilai(p)}
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid var(--border)',
                    cursor: 'pointer',
                    background:
                      selectedPend?.id_pendaftaran === p.id_pendaftaran
                        ? 'var(--blue-lt)'
                        : '',
                  }}
                >
                  <div style={{ fontWeight: 500, fontSize: '.84rem' }}>
                    {p.peserta?.akun?.nama}
                  </div>
                  <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                    <span
                      className={`badge ${p.program === 'ppkt' ? 'badge-blue' : 'badge-purple'}`}
                      style={{ fontSize: '.64rem' }}
                    >
                      {p.program?.toUpperCase()}
                    </span>
                    <span
                      className={`badge ${STATUS_COLOR[p.status] || 'badge-gray'}`}
                      style={{ fontSize: '.64rem' }}
                    >
                      {STATUS_LABEL[p.status]}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          {!selectedPend ? (
            <div className="card">
              <div className="empty">
                <div className="empty-icon">📊</div>
                <div className="empty-text">Pilih peserta untuk melihat nilai</div>
              </div>
            </div>
          ) : loading ? (
            <div className="loading">
              <div className="spinner" />
            </div>
          ) : (
            <>
              <div className="card" style={{ marginBottom: '16px' }}>
                <div className="card-header">
                  <div style={{ flex: 1 }}>
                    <div className="card-title">{selectedPend.peserta?.akun?.nama}</div>
                    <div style={{ fontSize: '.76rem', color: 'var(--text3)', marginTop: '2px' }}>
                      {selectedPend.program?.toUpperCase()} · #{selectedPend.id_pendaftaran}
                    </div>
                  </div>
                  {statusNilai === 'approved' && (
                    <span className="badge badge-green" style={{ alignSelf: 'flex-start' }}>✓ Sudah disubmit instruktur</span>
                  )}
                </div>
                <div className="card-body" style={{ paddingTop: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '.82rem', color: 'var(--text2)' }}>
                      Status Nilai:
                    </span>
                    <span
                      className={`badge ${
                        statusNilai === 'approved'
                          ? 'badge-green'
                          : statusNilai === 'draft'
                          ? 'badge-gray'
                          : 'badge-red'
                      }`}
                    >
                      {statusNilai || 'Belum ada nilai'}
                    </span>
                  </div>
                </div>
              </div>

              {/* NEW: selama peserta punya kelas (kelasList), tabel selalu ditampilkan
                  walau belum ada nilai sama sekali — hanya kolom nilai yang kosong ("—") */}
              {kelasList.length === 0 ? (
                <div className="card">
                  <div className="empty">
                    <div className="empty-icon">📝</div>
                    <div className="empty-text">Belum ada kelas yang terdaftar untuk peserta ini</div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="card" style={{ marginBottom: '16px' }}>
                    <div className="card-header">
                      <span className="card-title">Mata Kuliah</span>
                      {selectedKelas && (
                        <button
                          className="btn btn-sm"
                          style={{ fontSize: '.75rem' }}
                          onClick={() => setSelectedKelas(null)}
                        >
                          ← Kembali
                        </button>
                      )}
                    </div>

                    {!selectedKelas ? (
                      /* ── Tabel per kelas ── */
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Mata Kuliah</th>
                              <th>Nilai Akhir</th>
                              <th>Grade</th>
                              <th></th>
                            </tr>
                          </thead>
                          <tbody>
                            {kelasList.map((mk) => {
                              const nf = nilaiFinal.find(
                                (n: any) => (n.kelas || n.nama_kelas || '—') === mk
                              );
                              const nilaiAngka = nf ? Number(nf.nilai_final) : null;
                              return (
                                <tr
                                  key={mk}
                                  style={{ cursor: 'pointer' }}
                                  onClick={() => setSelectedKelas(mk)}
                                >
                                  <td style={{ fontWeight: 500 }}>{mk}</td>
                                  <td style={{ fontWeight: 700, fontSize: '1rem' }}>
                                    {nilaiAngka !== null ? nilaiAngka.toFixed(1) : '—'}
                                  </td>
                                  <td>
                                    {nilaiAngka !== null ? (
                                      <span className={`badge ${gradeColor(nilaiAngka)}`}>
                                        {grade(nilaiAngka)}
                                      </span>
                                    ) : (
                                      <span className="badge badge-gray">—</span>
                                    )}
                                  </td>
                                  <td style={{ color: 'var(--text3)', fontSize: '.78rem' }}>
                                    Lihat detail →
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      /* ── Detail komponen per kelas ── */
                      <div>
                        <div
                          style={{
                            padding: '12px 16px',
                            borderBottom: '1px solid var(--border)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                          }}
                        >
                          <span style={{ fontWeight: 600, fontSize: '.9rem' }}>
                            {selectedKelas}
                          </span>
                          {nilaiForKelas ? (
                            <>
                              <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text1)' }}>
                                {Number(nilaiForKelas.nilai_final).toFixed(1)}
                              </span>
                              <span className={`badge ${gradeColor(Number(nilaiForKelas.nilai_final))}`}>
                                {grade(Number(nilaiForKelas.nilai_final))}
                              </span>
                            </>
                          ) : (
                            <span className="badge badge-gray" style={{ fontSize: '.75rem' }}>
                              Belum ada nilai
                            </span>
                          )}

                          {statusKelasIni && (
                            <span
                              className={`badge ${
                                statusKelasIni === 'approved' ? 'badge-green'
                                : statusKelasIni === 'submitted' ? 'badge-amber'
                                : 'badge-gray'
                              }`}
                              style={{ fontSize: '.72rem' }}
                            >
                              {statusKelasIni === 'approved' ? '🔒 sudah di-OK-kan'
                                : statusKelasIni === 'submitted' ? 'menunggu di-OK-kan'
                                : 'draft instruktur'}
                            </span>
                          )}

                          <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px' }}>
                            {statusKelasIni === 'submitted' && (
                              <button className="btn btn-primary btn-sm" onClick={handleFinalisasi} disabled={savingAksi}>
                                {savingAksi ? '...' : '✓ OK-kan Nilai'}
                              </button>
                            )}
                            {statusKelasIni === 'approved' && (
                              <button className="btn btn-secondary btn-sm" onClick={handleBukaKembali} disabled={savingAksi}>
                                {savingAksi ? '...' : '↺ Buka Kembali'}
                              </button>
                            )}
                          </div>
                        </div>

                        {statusKelasIni === 'submitted' && (
                          <div style={{ padding: '10px 16px', fontSize: '.78rem', color: 'var(--text3)', borderBottom: '1px solid var(--border)' }}>
                            Instruktur sudah submit nilai untuk kelas ini. Cek dulu komponennya di bawah, lalu klik <strong>OK-kan Nilai</strong> kalau sudah benar — nilai akan terkunci dan sertifikat baru bisa digenerate setelah ini.
                          </div>
                        )}

                        {komponenForKelas.length > 0 ? (
                          <div className="table-wrap">
                            <table>
                              <thead>
                                <tr>
                                  <th>Komponen</th>
                                  <th>Bobot</th>
                                  <th>Nilai</th>
                                  <th>Kontribusi</th>
                                </tr>
                              </thead>
                              <tbody>
                                {komponenForKelas.map((n: any, i: number) => (
                                  <tr key={i}>
                                    <td style={{ fontWeight: 500 }}>{n.nama}</td>
                                    <td>{n.bobot_snapshot}%</td>
                                    <td>{n.nilai}</td>
                                    <td>{Number(n.kontribusi).toFixed(1)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : nilaiItemsKelasIni.length > 0 ? (
                          /* Nilai sudah diinput instruktur tapi belum di-OK-kan admin (belum masuk nilaiFinal) */
                          <div className="table-wrap">
                            <table>
                              <thead>
                                <tr>
                                  <th>Komponen</th>
                                  <th>Bobot</th>
                                  <th>Nilai</th>
                                </tr>
                              </thead>
                              <tbody>
                                {nilaiItemsKelasIni.map((n: any) => (
                                  <tr key={n.id_nilai}>
                                    <td style={{ fontWeight: 500 }}>{n.komponen?.nama_komponen}</td>
                                    <td>{n.bobot_snapshot}%</td>
                                    <td>{n.nilai_angka ?? '—'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div
                            style={{
                              padding: '24px',
                              textAlign: 'center',
                              fontSize: '.82rem',
                              color: 'var(--text3)',
                            }}
                          >
                            {nilaiForKelas
                              ? 'Tidak ada detail komponen untuk mata kuliah ini'
                              : 'Instruktur belum menginput nilai untuk mata kuliah ini. Pastikan komponen nilai sudah dibuat di tab "⚙ Komponen Nilai".'}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
      </>
      )}
    </>
  );
}

function KomponenNilaiTabView({
  kelas, komponenProgram, setKomponenProgram, komponenKelasId, setKomponenKelasId,
}: {
  kelas: any[];
  komponenProgram: 'ppkt' | 'privat';
  setKomponenProgram: (p: 'ppkt' | 'privat') => void;
  komponenKelasId: number | null;
  setKomponenKelasId: (id: number | null) => void;
}) {
  const kelasFiltered = kelas.filter(
    (k: any) => k.jenis_program === komponenProgram || k.jenis_program === 'both'
  );
  const kelasAktif = kelasFiltered.find((k: any) => k.id_kelas === komponenKelasId);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '20px' }}>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Pilih Kelas</span>
        </div>
        <div style={{ display: 'flex', gap: '6px', padding: '10px 16px 0' }}>
          <button
            className={`tab ${komponenProgram === 'ppkt' ? 'active' : ''}`}
            style={{ fontSize: '.78rem' }}
            onClick={() => { setKomponenProgram('ppkt'); setKomponenKelasId(null); }}
          >
            PPKT
          </button>
          <button
            className={`tab ${komponenProgram === 'privat' ? 'active' : ''}`}
            style={{ fontSize: '.78rem' }}
            onClick={() => { setKomponenProgram('privat'); setKomponenKelasId(null); }}
          >
            Privat
          </button>
        </div>
        <div style={{ maxHeight: '600px', overflowY: 'auto', marginTop: '8px' }}>
          {kelasFiltered.length === 0 ? (
            <div style={{ padding: '16px', fontSize: '.82rem', color: 'var(--text3)', textAlign: 'center' }}>
              Belum ada kelas untuk program ini
            </div>
          ) : (
            kelasFiltered.map((k: any) => (
              <div
                key={k.id_kelas}
                onClick={() => setKomponenKelasId(k.id_kelas)}
                style={{
                  padding: '12px 16px',
                  borderBottom: '1px solid var(--border)',
                  cursor: 'pointer',
                  fontWeight: 500,
                  fontSize: '.84rem',
                  background: komponenKelasId === k.id_kelas ? 'var(--blue-lt)' : '',
                }}
              >
                {k.nama}
              </div>
            ))
          )}
        </div>
      </div>

      <div>
        {!kelasAktif ? (
          <div className="card">
            <div className="empty">
              <div className="empty-icon">⚙</div>
              <div className="empty-text">Pilih kelas di sebelah kiri untuk mengatur komponen nilainya</div>
            </div>
          </div>
        ) : (
          <>
            <div style={{ fontWeight: 600, fontSize: '.95rem', marginBottom: '10px' }}>
              {kelasAktif.nama}
            </div>
            <KomponenNilaiPanel kelas_id={kelasAktif.id_kelas} program={komponenProgram} />
          </>
        )}
      </div>
    </div>
  );
}
function PeriodePenilaianTabView() {
  const { showToast } = useToast();
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ nama_periode: '', tanggal_buka: '', tanggal_tutup: '' });

  async function load() {
    setLoading(true);
    try {
      const data = await periodePenilaianApi.list();
      setList(Array.isArray(data) ? data : []);
    } catch (e: any) {
      showToast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleBuat(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nama_periode.trim()) {
      showToast('Nama periode wajib diisi', 'error');
      return;
    }
    setSaving(true);
    try {
      await periodePenilaianApi.buat({
        nama_periode: form.nama_periode,
        tanggal_buka: form.tanggal_buka || undefined,
        tanggal_tutup: form.tanggal_tutup || undefined,
      });
      showToast('Periode penilaian berhasil dibuat');
      setForm({ nama_periode: '', tanggal_buka: '', tanggal_tutup: '' });
      setShowForm(false);
      await load();
    } catch (e: any) {
      showToast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function toggleAktif(p: any) {
    setSaving(true);
    try {
      if (p.aktif) {
        await periodePenilaianApi.tutup(p.id_periode_penilaian);
        showToast(`Periode "${p.nama_periode}" ditutup`);
      } else {
        await periodePenilaianApi.buka(p.id_periode_penilaian);
        showToast(`Periode "${p.nama_periode}" dibuka — instruktur PPKT sekarang bisa input nilai`);
      }
      await load();
    } catch (e: any) {
      showToast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  const adaYangAktif = list.some((p) => p.aktif);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <span className="card-title">Periode Penilaian PPKT</span>
          <div style={{ fontSize: '.78rem', color: 'var(--text3)', marginTop: '2px' }}>
            Instruktur PPKT cuma bisa input/ubah nilai kalau ada periode yang lagi <strong>aktif</strong>.
            Program Privat tidak terpengaruh — bebas kapan saja.
          </div>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm((s) => !s)}>
          {showForm ? 'Batal' : '+ Periode Baru'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleBuat} className="card-body" style={{ borderBottom: '1px solid var(--border)', display: 'grid', gap: '10px' }}>
          <div className="form-group">
            <label className="form-label">Nama Periode *</label>
            <input
              className="form-input"
              placeholder="Contoh: Penilaian Semester Genap 2026"
              value={form.nama_periode}
              onChange={(e) => setForm((f) => ({ ...f, nama_periode: e.target.value }))}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="form-group">
              <label className="form-label">Tanggal Buka (opsional, cuma catatan)</label>
              <input type="date" className="form-input" value={form.tanggal_buka} onChange={(e) => setForm((f) => ({ ...f, tanggal_buka: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Tanggal Tutup (opsional, cuma catatan)</label>
              <input type="date" className="form-input" value={form.tanggal_tutup} onChange={(e) => setForm((f) => ({ ...f, tanggal_tutup: e.target.value }))} />
            </div>
          </div>
          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Periode'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : list.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🗓</div>
          <div className="empty-text">Belum ada periode penilaian. Buat satu supaya instruktur PPKT bisa mulai input nilai.</div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama Periode</th>
                <th>Tanggal Buka</th>
                <th>Tanggal Tutup</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id_periode_penilaian}>
                  <td style={{ fontWeight: 500 }}>{p.nama_periode}</td>
                  <td style={{ fontSize: '.82rem' }}>{p.tanggal_buka ? new Date(p.tanggal_buka).toLocaleDateString('id-ID') : '—'}</td>
                  <td style={{ fontSize: '.82rem' }}>{p.tanggal_tutup ? new Date(p.tanggal_tutup).toLocaleDateString('id-ID') : '—'}</td>
                  <td>
                    <span className={`badge ${p.aktif ? 'badge-green' : 'badge-gray'}`}>
                      {p.aktif ? '● Aktif — instruktur bisa input nilai' : 'Tertutup'}
                    </span>
                  </td>
                  <td>
                    <button
                      className={`btn btn-sm ${p.aktif ? 'btn-secondary' : 'btn-primary'}`}
                      onClick={() => toggleAktif(p)}
                      disabled={saving}
                    >
                      {p.aktif ? 'Tutup' : 'Buka'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!adaYangAktif && list.length > 0 && (
        <div style={{ padding: '10px 16px', fontSize: '.78rem', color: 'var(--text3)', borderTop: '1px solid var(--border)' }}>
          ⚠️ Saat ini tidak ada periode yang aktif — instruktur PPKT tidak bisa input nilai sampai kamu buka salah satu periode di atas.
        </div>
      )}
    </div>
  );
}
