import { useEffect, useMemo, useState } from 'react';
import { nilaiApi, instrukturApi, kelasApi, pertemuanApi, periodePenilaianApi } from '../../lib/api';
import { useToast } from '../../components/ui/Toast';

const BATAS_PERTEMUAN = 24;

function initials(name?: string) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase();
}

type BadgeColor = 'green' | 'amber' | 'gray' | 'blue';
const BADGE_PALETTE: Record<BadgeColor, { bg: string; fg: string }> = {
  green: { bg: '#dcfce7', fg: '#15803d' },
  amber: { bg: '#fef3c7', fg: '#b45309' },
  gray:  { bg: 'var(--border)', fg: 'var(--text3)' },
  blue:  { bg: 'var(--blue-lt)', fg: 'var(--blue)' },
};
const ACCENT_HEX: Record<BadgeColor, string> = {
  green: '#22c55e', amber: '#f59e0b', gray: 'transparent', blue: 'var(--blue)',
};

function Badge({ color, label }: { color: BadgeColor; label: string }) {
  const p = BADGE_PALETTE[color];
  return (
    <span style={{
      fontSize: '.68rem', fontWeight: 600, padding: '3px 9px', borderRadius: '99px',
      background: p.bg, color: p.fg, whiteSpace: 'nowrap', flexShrink: 0,
    }}>
      {label}
    </span>
  );
}

// derive a status badge from { terisi, total, status } (kelas context known -> percentage available)
function nilaiBadge(st?: { terisi: number; total: number; status: string | null }): { color: BadgeColor; label: string } | null {
  if (!st || st.total === 0) return null;
  if (st.status === 'approved') return { color: 'green', label: '🔒 Sudah di-OK admin' };
  if (st.terisi === 0) return { color: 'gray', label: 'Belum dinilai' };
  if (st.terisi < st.total) return { color: 'blue', label: `${st.terisi}/${st.total} · ${Math.round((st.terisi / st.total) * 100)}%` };
  return { color: 'blue', label: 'Lengkap · siap submit' };
}

export default function InstrukturNilaiPage() {
  const { showToast } = useToast();
  const [program, setProgram] = useState<'ppkt' | 'privat'>('ppkt');
  const [periodePPKTAktif, setPeriodePPKTAktif] = useState<boolean | null>(null);
  const [search, setSearch] = useState('');

  const [kelasPPKT, setKelasPPKT]             = useState<any[]>([]);
  const [selectedKelas, setSelectedKelas]     = useState<any>(null);
  const [pesertaPPKT, setPesertaPPKT]         = useState<any[]>([]);
  const [selectedPeserta, setSelectedPeserta] = useState<any>(null);

  const [pesertaPrivat, setPesertaPrivat]             = useState<any[]>([]);
  const [selectedPrivat, setSelectedPrivat]           = useState<any>(null);
  const [kelasPrivat, setKelasPrivat]                 = useState<any[]>([]);
  const [selectedKelasPrivat, setSelectedKelasPrivat] = useState<any>(null);

  const [jumlahPertemuan, setJumlahPertemuan]   = useState<number | null>(null);
  const [loadingPertemuan, setLoadingPertemuan] = useState(false);

  const [komponen, setKomponen]       = useState<any[]>([]);
  const [nilaiData, setNilaiData]     = useState<any>(null);
  const [nilaiInput, setNilaiInput]   = useState<Record<number, number>>({});
  const [loading, setLoading]         = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingPeserta, setLoadingPeserta] = useState(false);
  const [saving, setSaving]           = useState(false);

  // --- grading-status lookups, shown as badges on list cards ---
  const [statusPPKT, setStatusPPKT]                 = useState<Record<number, { terisi: number; total: number; status: string | null }>>({});
  const [loadingStatusPPKT, setLoadingStatusPPKT]   = useState(false);
  const [statusPrivatPeserta, setStatusPrivatPeserta] = useState<Record<number, { any: boolean; anyApproved: boolean }>>({});
  const [loadingStatusPrivatPeserta, setLoadingStatusPrivatPeserta] = useState(false);
  const [statusPrivatKelas, setStatusPrivatKelas]   = useState<Record<number, { terisi: number; total: number; status: string | null }>>({});
  const [loadingStatusPrivatKelas, setLoadingStatusPrivatKelas] = useState(false);

  useEffect(() => {
    periodePenilaianApi.list()
      .then((list: any[]) => setPeriodePPKTAktif(Array.isArray(list) && list.some((p) => p.aktif)))
      .catch(() => setPeriodePPKTAktif(null));
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const [kelasSaya, pesertaPrivatRaw, semuaKelas] = await Promise.all([
          instrukturApi.getKelasSaya(),
          instrukturApi.getPesertaPrivatSaya(),
          kelasApi.findAll(),
        ]);
        const mkArr = Array.isArray(kelasSaya) ? kelasSaya : [];
        const ppkt  = mkArr.filter((im: any) => im.kelas?.jenis_program === 'ppkt');
        setKelasPPKT(ppkt);

        const privKelas = Array.isArray(semuaKelas)
          ? semuaKelas
              .filter((m: any) => m.jenis_program === 'privat' && m.aktif !== false)
              .map((m: any) => ({ kelas: m }))
          : [];
        setKelasPrivat(privKelas);

        const privList = Array.isArray(pesertaPrivatRaw)
          ? pesertaPrivatRaw.map((ip: any) => ip.pendaftaran).filter(Boolean)
          : [];
        setPesertaPrivat(privList);

        if (ppkt.length === 0 && privList.length > 0) setProgram('privat');
        if (privList.length > 0) computeStatusPrivatPeserta(privList);
      } catch (e) { console.error(e); }
      finally { setLoadingList(false); }
    }
    load();
  }, []);

  function switchProgram(p: 'ppkt' | 'privat') {
    setProgram(p);
    setSearch('');
    setSelectedKelas(null); setSelectedPeserta(null); setPesertaPPKT([]);
    setSelectedPrivat(null); setSelectedKelasPrivat(null); setJumlahPertemuan(null);
    setKomponen([]); setNilaiData(null);
  }

  // overall "sudah pernah dinilai" status per privat peserta, computed without kelas context
  async function computeStatusPrivatPeserta(list: any[]) {
    setLoadingStatusPrivatPeserta(true);
    try {
      const entries = await Promise.all(list.map(async (p: any) => {
        try {
          const nilaiArr = await nilaiApi.getNilai(p.id_pendaftaran);
          const arr = Array.isArray(nilaiArr) ? nilaiArr : [];
          const terisi = arr.filter((n: any) => n.nilai_angka !== null && n.nilai_angka !== undefined).length;
          return [p.id_pendaftaran, {
            any: terisi > 0,
            anyApproved: arr.some((n: any) => n.status === 'approved'),
          }];
        } catch { return [p.id_pendaftaran, { any: false, anyApproved: false }]; }
      }));
      setStatusPrivatPeserta(Object.fromEntries(entries));
    } finally { setLoadingStatusPrivatPeserta(false); }
  }

  // per-peserta completion % for a specific PPKT kelas
  async function computeStatusPPKT(kelas_id: number, list: any[]) {
    setLoadingStatusPPKT(true);
    try {
      const komp = await nilaiApi.getKomponen(kelas_id, 'ppkt' as any).catch(() => []);
      const total = Array.isArray(komp) ? komp.length : 0;
      const entries = await Promise.all(list.map(async (p: any) => {
        try {
          const nilaiArr = await nilaiApi.getNilai(p.id_pendaftaran);
          const arr = Array.isArray(nilaiArr) ? nilaiArr : [];
          const filtered = arr.filter((n: any) => n.komponen?.kelas?.id_kelas === kelas_id);
          const terisi = filtered.filter((n: any) => n.nilai_angka !== null && n.nilai_angka !== undefined).length;
          const status = filtered.length > 0 ? filtered[0].status : null;
          return [p.id_pendaftaran, { terisi, total, status }];
        } catch { return [p.id_pendaftaran, { terisi: 0, total, status: null }]; }
      }));
      setStatusPPKT(Object.fromEntries(entries));
    } finally { setLoadingStatusPPKT(false); }
  }

  // per-kelas completion % for a specific privat peserta
  async function computeStatusPrivatKelas(pendaftaran: any) {
    setLoadingStatusPrivatKelas(true);
    try {
      const nilaiArr = await nilaiApi.getNilai(pendaftaran.id_pendaftaran).catch(() => []);
      const arr = Array.isArray(nilaiArr) ? nilaiArr : [];
      const entries = await Promise.all(kelasPrivat.map(async (im: any) => {
        const kelas_id = im.kelas?.id_kelas;
        try {
          const komp = await nilaiApi.getKomponen(kelas_id, 'privat' as any).catch(() => []);
          const total = Array.isArray(komp) ? komp.length : 0;
          const filtered = arr.filter((n: any) => n.komponen?.kelas?.id_kelas === kelas_id);
          const terisi = filtered.filter((n: any) => n.nilai_angka !== null && n.nilai_angka !== undefined).length;
          const status = filtered.length > 0 ? filtered[0].status : null;
          return [kelas_id, { terisi, total, status }];
        } catch { return [kelas_id, { terisi: 0, total: 0, status: null }]; }
      }));
      setStatusPrivatKelas(Object.fromEntries(entries));
    } finally { setLoadingStatusPrivatKelas(false); }
  }

  async function handlePilihKelasPPKT(im: any) {
    setSelectedKelas(im);
    setSelectedPeserta(null);
    setSearch('');
    setKomponen([]); setNilaiData(null);
    setLoadingPeserta(true);
    try {
      const peserta = await instrukturApi.getPesertaPPKT();
      const list = Array.isArray(peserta) ? peserta : [];
      setPesertaPPKT(list);
      computeStatusPPKT(im.kelas?.id_kelas, list);
    } catch { setPesertaPPKT([]); }
    finally { setLoadingPeserta(false); }
  }

  async function handlePilihPesertaPPKT(p: any) {
    setSelectedPeserta(p);
    setNilaiInput({});
    await loadNilai(p, 'ppkt', selectedKelas?.kelas?.id_kelas);
  }

  function handlePilihPesertaPrivat(p: any) {
    setSelectedPrivat(p);
    setSelectedKelasPrivat(null);
    setSearch('');
    setKomponen([]); setNilaiData(null); setNilaiInput({});
    setJumlahPertemuan(null);
    computeStatusPrivatKelas(p);
  }

  async function handlePilihKelasPrivat(im: any) {
    setSelectedKelasPrivat(im);
    setNilaiInput({});
    setKomponen([]); setNilaiData(null);
    if (!selectedPrivat) return;
    setLoadingPertemuan(true);
    try {
      const pertemuanArr = await pertemuanApi.getPertemuanPrivat(selectedPrivat.id_pendaftaran);
      const jumlah = Array.isArray(pertemuanArr)
        ? pertemuanArr.filter((p: any) => (p.status_kehadiran ?? 'hadir') === 'hadir').length
        : 0;
      setJumlahPertemuan(jumlah);
      if (jumlah >= BATAS_PERTEMUAN) {
        await loadNilai(selectedPrivat, 'privat', im.kelas?.id_kelas);
      }
    } catch { setJumlahPertemuan(0); }
    finally { setLoadingPertemuan(false); }
  }

  async function loadNilai(p: any, jenis: string, kelas_id: number) {
    setLoading(true);
    try {
      const [nilaiArr, komp] = await Promise.all([
        nilaiApi.getNilai(p.id_pendaftaran),
        nilaiApi.getKomponen(kelas_id, jenis as any).catch(() => []),
      ]);
      const arr      = Array.isArray(nilaiArr) ? nilaiArr : [];
      const filtered = arr.filter((n: any) => n.komponen?.kelas?.id_kelas === kelas_id);
      const status   = filtered.length > 0 ? filtered[0].status : null;
      setNilaiData({ status_nilai: status, list: filtered });
      setKomponen(Array.isArray(komp) ? komp : []);
      const initInput: Record<number, number> = {};
      filtered.forEach((n: any) => {
        if (n.nilai_angka !== null && n.nilai_angka !== undefined) {
          initInput[n.komponen.id_komponen] = Number(n.nilai_angka);
        }
      });
      setNilaiInput(initInput);
    } catch { setNilaiData(null); setKomponen([]); setNilaiInput({}); }
    finally { setLoading(false); }
  }

  function currentKelasId() {
    return program === 'ppkt' ? selectedKelas?.kelas?.id_kelas : selectedKelasPrivat?.kelas?.id_kelas;
  }

  async function handleSimpanSemua() {
    const pend = program === 'ppkt' ? selectedPeserta : selectedPrivat;
    if (!pend) return;
    const kelas_id = currentKelasId();
    const items = komponen
      .map((k: any) => ({ komponen_id: k.id_komponen, nilai_angka: nilaiInput[k.id_komponen] }))
      .filter((it) => it.nilai_angka !== undefined && it.nilai_angka !== null && !Number.isNaN(it.nilai_angka));
    if (items.length < komponen.length) {
      showToast('Isi nilai untuk semua komponen terlebih dahulu sebelum disimpan', 'error');
      return;
    }
    if (!confirm('Simpan dan submit nilai untuk peserta ini?')) return;
    setSaving(true);
    try {
      await nilaiApi.simpanBulk({ pendaftaran_id: pend.id_pendaftaran, items });
      showToast('Nilai berhasil disimpan');
      await loadNilai(pend, program, kelas_id);
      if (program === 'ppkt') computeStatusPPKT(kelas_id, pesertaPPKT);
      else computeStatusPrivatKelas(pend);
    } catch (e: any) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  }

  // Catatan: instruktur sudah tidak punya kewenangan "buka edit" sendiri.
  // Kalau nilai sudah di-OK-kan admin dan perlu direvisi, instruktur harus
  // menghubungi admin untuk membukanya lewat panel admin.

  // --- derived: which "step" of the flow is currently active ---
  const step: 'kelas' | 'peserta' | 'kelasPrivat' | 'nilai' =
    program === 'ppkt'
      ? (!selectedKelas ? 'kelas' : !selectedPeserta ? 'peserta' : 'nilai')
      : (!selectedPrivat ? 'peserta' : !selectedKelasPrivat ? 'kelasPrivat' : 'nilai');

  const privatSudahCukupPertemuan =
    program === 'privat' && jumlahPertemuan !== null && jumlahPertemuan >= BATAS_PERTEMUAN;

  // --- filtered lists (client-side search) ---
  const filteredKelasPPKT = useMemo(
    () => kelasPPKT.filter((im: any) => (im.kelas?.nama || '').toLowerCase().includes(search.toLowerCase())),
    [kelasPPKT, search]
  );
  const filteredPesertaPPKT = useMemo(
    () => pesertaPPKT.filter((p: any) => (p.peserta?.akun?.nama || '').toLowerCase().includes(search.toLowerCase())),
    [pesertaPPKT, search]
  );
  const filteredPesertaPrivat = useMemo(
    () => pesertaPrivat.filter((p: any) => (p.peserta?.akun?.nama || '').toLowerCase().includes(search.toLowerCase())),
    [pesertaPrivat, search]
  );
  const filteredKelasPrivat = useMemo(
    () => kelasPrivat.filter((im: any) => (im.kelas?.nama || '').toLowerCase().includes(search.toLowerCase())),
    [kelasPrivat, search]
  );

  // --- breadcrumb pieces ---
  type Crumb = { label: string; onClick?: () => void };
  const crumbs: Crumb[] = [];
  if (program === 'ppkt') {
    crumbs.push({ label: 'PPKT', onClick: selectedKelas ? () => switchProgram('ppkt') : undefined });
    if (selectedKelas) crumbs.push({
      label: selectedKelas.kelas?.nama,
      onClick: selectedPeserta ? () => { setSelectedPeserta(null); setKomponen([]); setNilaiData(null); setSearch(''); } : undefined,
    });
    if (selectedPeserta) crumbs.push({ label: selectedPeserta.peserta?.akun?.nama || '—' });
  } else {
    crumbs.push({ label: 'Privat', onClick: selectedPrivat ? () => switchProgram('privat') : undefined });
    if (selectedPrivat) crumbs.push({
      label: selectedPrivat.peserta?.akun?.nama || '—',
      onClick: selectedKelasPrivat ? () => { setSelectedKelasPrivat(null); setKomponen([]); setNilaiData(null); setJumlahPertemuan(null); setSearch(''); } : undefined,
    });
    if (selectedKelasPrivat) crumbs.push({ label: selectedKelasPrivat.kelas?.nama });
  }

  function GridCard({ title, subtitle, active, onClick, badge, accent }: {
    title: string; subtitle?: string; active?: boolean; onClick: () => void;
    badge?: { color: BadgeColor; label: string } | null; accent?: BadgeColor;
  }) {
    const accentHex = accent ? ACCENT_HEX[accent] : 'transparent';
    return (
      <div
        onClick={onClick}
        style={{
          display: 'flex', alignItems: 'center', gap: '12px',
          padding: '13px 14px', borderRadius: '10px',
          border: `1px solid ${active ? 'var(--blue)' : 'var(--border)'}`,
          borderLeft: `4px solid ${accentHex}`,
          cursor: 'pointer',
          background: active ? 'var(--blue-lt)' : '#fff',
          boxShadow: active ? '0 0 0 1px var(--blue)' : '0 1px 2px rgba(0,0,0,.03)',
          transition: 'box-shadow .15s, border-color .15s',
        }}
        onMouseEnter={e => { if (!active) e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,.08)'; }}
        onMouseLeave={e => { if (!active) e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,.03)'; }}
      >
        <div style={{
          width: '38px', height: '38px', borderRadius: '50%', flexShrink: 0,
          background: active ? 'var(--blue)' : 'var(--border)',
          color: active ? '#fff' : 'var(--text3)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '.74rem', fontWeight: 600,
        }}>
          {initials(title)}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontWeight: 500, fontSize: '.86rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {title || '—'}
          </div>
          {subtitle && (
            <div style={{ fontSize: '.74rem', color: 'var(--text3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {subtitle}
            </div>
          )}
          {badge && <div style={{ marginTop: '5px' }}><Badge color={badge.color} label={badge.label} /></div>}
        </div>
        <span style={{ color: 'var(--text3)', fontSize: '.9rem', flexShrink: 0 }}>›</span>
      </div>
    );
  }

  function EmptyState({ icon, text }: { icon: string; text: string }) {
    return (
      <div style={{ padding: '32px 16px', textAlign: 'center' }}>
        <div style={{ fontSize: '1.6rem', marginBottom: '8px' }}>{icon}</div>
        <div style={{ fontSize: '.82rem', color: 'var(--text3)' }}>{text}</div>
      </div>
    );
  }

  const gridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '12px',
    padding: '16px',
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Nilai</h1>
          <p className="page-sub">Input nilai dan kelola komponen penilaian</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button className={`tab ${program === 'ppkt' ? 'active' : ''}`} onClick={() => switchProgram('ppkt')}>
          PPKT ({kelasPPKT.length} kelas)
        </button>
        <button className={`tab ${program === 'privat' ? 'active' : ''}`} onClick={() => switchProgram('privat')}>
          Privat ({pesertaPrivat.length} peserta)
        </button>
      </div>

      {program === 'ppkt' && periodePPKTAktif === false && (
        <div className="alert alert-warning" style={{ marginBottom: '16px' }}>
          ⚠️ Periode penilaian PPKT sedang <strong>ditutup</strong> oleh admin. Nilai belum bisa diinput/diubah sampai admin membukanya kembali.
        </div>
      )}

      {/* Breadcrumb */}
      {crumbs.length > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px', marginBottom: '14px', fontSize: '.82rem' }}>
          {crumbs.map((c, i) => (
            <span key={i} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {i > 0 && <span style={{ color: 'var(--text3)' }}>/</span>}
              {c.onClick ? (
                <button
                  onClick={c.onClick}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--blue)', padding: 0, fontSize: '.82rem' }}>
                  {c.label}
                </button>
              ) : (
                <span style={{ color: 'var(--text)', fontWeight: 600 }}>{c.label}</span>
              )}
            </span>
          ))}
        </div>
      )}

      {/* ---- Step: pick kelas PPKT ---- */}
      {program === 'ppkt' && step === 'kelas' && (
        <div className="card">
          <div className="card-header"><span className="card-title">Pilih Mata Kuliah</span></div>
          <div style={{ padding: '14px 16px 0' }}>
            <input
              type="text" placeholder="Cari mata kuliah..."
              className="form-input" value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', maxWidth: '360px' }}
            />
          </div>
          {loadingList ? (
            <div className="loading"><div className="spinner" /></div>
          ) : filteredKelasPPKT.length === 0 ? (
            <EmptyState icon="📚" text={kelasPPKT.length === 0 ? 'Belum ada kelas PPKT yang diampu' : 'Tidak ditemukan'} />
          ) : (
            <div style={gridStyle}>
              {filteredKelasPPKT.map((im: any) => (
                <GridCard
                  key={im.kelas?.id_kelas}
                  title={im.kelas?.nama}
                  subtitle="PPKT"
                  onClick={() => handlePilihKelasPPKT(im)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---- Step: pick peserta PPKT ---- */}
      {program === 'ppkt' && step === 'peserta' && (
        <div className="card">
          <div className="card-header"><span className="card-title">Pilih Peserta — {selectedKelas?.kelas?.nama}</span></div>
          <div style={{ padding: '14px 16px 0' }}>
            <input
              type="text" placeholder="Cari peserta..."
              className="form-input" value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', maxWidth: '360px' }}
            />
          </div>
          {loadingPeserta ? (
            <div className="loading"><div className="spinner" /></div>
          ) : filteredPesertaPPKT.length === 0 ? (
            <EmptyState icon="🧑‍🎓" text={pesertaPPKT.length === 0 ? 'Belum ada peserta PPKT' : 'Tidak ditemukan'} />
          ) : (
            <div style={gridStyle}>
              {filteredPesertaPPKT.map((p: any) => {
                const st = statusPPKT[p.id_pendaftaran];
                const badge = loadingStatusPPKT && !st ? { color: 'gray' as BadgeColor, label: 'Memuat…' } : nilaiBadge(st);
                return (
                  <GridCard
                    key={p.id_pendaftaran}
                    title={p.peserta?.akun?.nama}
                    subtitle={p.nomor_identitas || '—'}
                    onClick={() => handlePilihPesertaPPKT(p)}
                    badge={badge}
                    accent={badge?.color}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ---- Step: pick peserta Privat ---- */}
      {program === 'privat' && step === 'peserta' && (
        <div className="card">
          <div className="card-header"><span className="card-title">Pilih Peserta</span></div>
          <div style={{ padding: '14px 16px 0' }}>
            <input
              type="text" placeholder="Cari peserta..."
              className="form-input" value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', maxWidth: '360px' }}
            />
          </div>
          {loadingList ? (
            <div className="loading"><div className="spinner" /></div>
          ) : filteredPesertaPrivat.length === 0 ? (
            <EmptyState icon="🧑‍🎓" text={pesertaPrivat.length === 0 ? 'Belum ada peserta privat' : 'Tidak ditemukan'} />
          ) : (
            <div style={gridStyle}>
              {filteredPesertaPrivat.map((p: any) => {
                const st = statusPrivatPeserta[p.id_pendaftaran];
                let badge: { color: BadgeColor; label: string } | null = null;
                if (loadingStatusPrivatPeserta && !st) badge = { color: 'gray', label: 'Memuat…' };
                else if (st?.anyApproved) badge = { color: 'green', label: '✓ Ada nilai disubmit' };
                else if (st?.any) badge = { color: 'blue', label: 'Sudah ada nilai' };
                return (
                  <GridCard
                    key={p.id_pendaftaran}
                    title={p.peserta?.akun?.nama}
                    subtitle={p.peserta?.akun?.no_hp}
                    onClick={() => handlePilihPesertaPrivat(p)}
                    badge={badge}
                    accent={badge?.color}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ---- Step: pick kelas Privat ---- */}
      {program === 'privat' && step === 'kelasPrivat' && (
        <div className="card">
          <div className="card-header"><span className="card-title">Pilih Mata Kuliah — {selectedPrivat?.peserta?.akun?.nama}</span></div>
          <div style={{ padding: '14px 16px 0' }}>
            <input
              type="text" placeholder="Cari mata kuliah..."
              className="form-input" value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', maxWidth: '360px' }}
            />
          </div>
          {filteredKelasPrivat.length === 0 ? (
            <EmptyState icon="📚" text={kelasPrivat.length === 0 ? 'Belum ada kelas privat' : 'Tidak ditemukan'} />
          ) : (
            <div style={gridStyle}>
              {filteredKelasPrivat.map((im: any) => {
                const kelas_id = im.kelas?.id_kelas;
                const st = statusPrivatKelas[kelas_id];
                const badge = loadingStatusPrivatKelas && !st ? { color: 'gray' as BadgeColor, label: 'Memuat…' } : nilaiBadge(st);
                return (
                  <GridCard
                    key={kelas_id}
                    title={im.kelas?.nama}
                    subtitle="Privat"
                    onClick={() => handlePilihKelasPrivat(im)}
                    badge={badge}
                    accent={badge?.color}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ---- Step: nilai panel ---- */}
      {step === 'nilai' && (
        <div className="card">
          {loadingPertemuan ? (
            <div className="loading"><div className="spinner" /></div>
          ) : program === 'privat' && jumlahPertemuan !== null && !privatSudahCukupPertemuan ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', gap: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem' }}>🔒</div>
              <div style={{ fontWeight: 600, fontSize: '.95rem' }}>Nilai belum bisa diinput</div>
              <div style={{ fontSize: '.84rem', color: 'var(--text3)', lineHeight: 1.6 }}>
                Peserta baru menyelesaikan{' '}
                <strong style={{ color: 'var(--text)' }}>{jumlahPertemuan} dari {BATAS_PERTEMUAN} pertemuan</strong>.
                <br />Input nilai dapat dilakukan setelah {BATAS_PERTEMUAN} pertemuan terpenuhi.
              </div>
              <div style={{ marginTop: '8px', width: '100%', maxWidth: '260px', background: 'var(--border)', borderRadius: '99px', height: '8px', overflow: 'hidden' }}>
                <div style={{ height: '100%', borderRadius: '99px', background: 'var(--blue)', width: `${Math.min((jumlahPertemuan / BATAS_PERTEMUAN) * 100, 100)}%`, transition: 'width .4s' }} />
              </div>
              <div style={{ fontSize: '.76rem', color: 'var(--text3)' }}>{jumlahPertemuan}/{BATAS_PERTEMUAN} pertemuan</div>
            </div>
          ) : loading ? (
            <div className="loading"><div className="spinner" /></div>
          ) : (
            <>
              <div className="card-header">
                <div style={{ flex: 1 }}>
                  <div className="card-title">
                    {program === 'ppkt' ? selectedPeserta?.peserta?.akun?.nama : selectedPrivat?.peserta?.akun?.nama}
                  </div>
                  <div style={{ fontSize: '.76rem', color: 'var(--text3)', marginTop: '2px' }}>
                    {program === 'ppkt' ? selectedKelas?.kelas?.nama : selectedKelasPrivat?.kelas?.nama}
                    {' · '}Status:{' '}
                    <span className={`badge ${
                      nilaiData?.status_nilai === 'approved' ? 'badge-green'
                      : nilaiData?.status_nilai === 'submitted' ? 'badge-amber'
                      : 'badge-gray'
                    }`} style={{ fontSize: '.7rem' }}>
                      {nilaiData?.status_nilai === 'approved' ? '🔒 sudah di-OK-kan admin'
                        : nilaiData?.status_nilai === 'submitted' ? 'menunggu di-OK-kan admin'
                        : 'draft'}
                    </span>
                    {komponen.length > 0 && (
                      <span style={{ marginLeft: '6px' }}>
                        <Badge
                          color={komponen.length === (nilaiData?.list?.filter((n: any) => n.nilai_angka !== null && n.nilai_angka !== undefined).length || 0) ? 'blue' : 'gray'}
                          label={`${nilaiData?.list?.filter((n: any) => n.nilai_angka !== null && n.nilai_angka !== undefined).length || 0}/${komponen.length} komponen terisi`}
                        />
                      </span>
                    )}
                    {program === 'privat' && jumlahPertemuan !== null && (
                      <span className="badge badge-green" style={{ fontSize: '.7rem', marginLeft: '6px' }}>
                        ✓ {jumlahPertemuan} pertemuan
                      </span>
                    )}
                  </div>
                </div>
                {nilaiData?.status_nilai === 'approved' ? (
                  <span style={{ fontSize: '.78rem', color: 'var(--text3)' }}>
                    🔒 Terkunci oleh admin. Hubungi admin kalau perlu revisi.
                  </span>
                ) : (
                  <button className="btn btn-primary btn-sm" onClick={handleSimpanSemua} disabled={saving}>
                    {saving ? '...' : '↑ Simpan & Submit Nilai'}
                  </button>
                )}
              </div>

              <div className="card-body">
                {komponen.length === 0 ? (
                  <div style={{ color: 'var(--text3)', fontSize: '.84rem', textAlign: 'center', padding: '16px 0' }}>
                    Belum ada komponen nilai untuk mata kuliah ini. Komponen nilai hanya bisa ditambahkan oleh admin — silakan hubungi admin.
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr><th>Komponen</th><th>Bobot</th><th>Nilai (0–100)</th></tr>
                      </thead>
                      <tbody>
                        {komponen.map((k: any) => {
                          const existing = nilaiData?.list?.find((n: any) => n.komponen?.id_komponen === k.id_komponen);
                          const sudahTerisi = existing?.nilai_angka !== undefined && existing?.nilai_angka !== null;
                          return (
                            <tr key={k.id_komponen} style={{ background: sudahTerisi ? 'rgba(34,197,94,.05)' : 'transparent' }}>
                              <td style={{ fontWeight: 500 }}>
                                {k.nama_komponen}{' '}
                                {sudahTerisi && <span style={{ color: '#16a34a' }}>✓</span>}
                              </td>
                              <td>{Number(k.bobot)}%</td>
                              <td>
                                <input
                                  type="number"
                                  className="form-input"
                                  style={{ width: '80px', padding: '4px 8px' }}
                                  min={0} max={100} step={1}
                                  value={nilaiInput[k.id_komponen] ?? ''}
                                  onKeyDown={e => ['e', 'E', '+', '-', '.'].includes(e.key) && e.preventDefault()}
                                  onChange={e => {
                                    const raw = e.target.value;
                                    if (raw === '') { setNilaiInput(prev => { const cp = { ...prev }; delete cp[k.id_komponen]; return cp; }); return; }
                                    let val = +raw;
                                    if (val > 100) val = 100;
                                    if (val < 0)   val = 0;
                                    setNilaiInput(prev => ({ ...prev, [k.id_komponen]: val }));
                                  }}
                                  disabled={nilaiData?.status_nilai === 'approved'}
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}