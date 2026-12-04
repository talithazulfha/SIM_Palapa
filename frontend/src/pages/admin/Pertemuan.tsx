import { useEffect, useState } from "react";
import { pertemuanApi, kelasApi, instrukturApi, pendaftaranApi, absensiApi, jadwalApi, remedialApi } from "../../lib/api";
import { formatDateTime } from "../../lib/auth";
import { useToast } from "../../components/ui/Toast";

const STATUS_KEHADIRAN = ["hadir", "tidak_hadir", "izin", "sakit"] as const;
type StatusKehadiran = (typeof STATUS_KEHADIRAN)[number];

const STATUS_LABEL: Record<StatusKehadiran, string> = {
  hadir: "Hadir",
  tidak_hadir: "Tidak Hadir",
  izin: "Izin",
  sakit: "Sakit",
};

const STATUS_COLOR: Record<StatusKehadiran, string> = {
  hadir: "badge-green",
  tidak_hadir: "badge-red",
  izin: "badge-amber",
  sakit: "badge-blue",
};

const MAIN_TABS = [
  { v: "pertemuan", label: "Pertemuan", icon: "📅" },
  { v: "jadwal_ppkt", label: "Jadwal PPKT", icon: "📚" },
  { v: "jadwal_privat", label: "Jadwal Privat & Kuota", icon: "🗓️" },
  { v: "absensi_remedial", label: "Absensi & Remedial", icon: "📋" },
] as const;
type MainTab = (typeof MAIN_TABS)[number]["v"];

function AbsensiPesertaPanel({ pendaftaran_id, nama, kelasKurang }: { pendaftaran_id: number; nama: string; kelasKurang: any[] }) {
  const { showToast } = useToast();
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterKelas, setFilterKelas] = useState<string>("semua");

  const [instrukturList, setInstrukturList] = useState<any[]>([]);
  const [showRemedial, setShowRemedial] = useState(false);
  const [savingRemedial, setSavingRemedial] = useState(false);
  const [remedialForm, setRemedialForm] = useState({ kelas_id: 0, instruktur_id: 0, catatan: "" });

  async function load() {
    setLoading(true);
    try {
      const data = await absensiApi.getAbsensiPeserta(pendaftaran_id);
      setList(Array.isArray(data) ? data : []);
    } catch {
      setList([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    instrukturApi.findAll().then((d) => setInstrukturList(Array.isArray(d) ? d : [])).catch(() => setInstrukturList([]));
  }, [pendaftaran_id]);

  const kelasList = Array.from(new Map(list.map((a) => [a.pertemuan?.kelas?.id_kelas, a.pertemuan?.kelas])).entries())
    .filter(([k]) => k)
    .map(([, v]) => v);

  function openRemedial() {
    setRemedialForm({ kelas_id: kelasKurang[0]?.id_kelas || 0, instruktur_id: 0, catatan: "" });
    setShowRemedial(true);
  }

  async function handleTugaskanRemedial(e: React.FormEvent) {
    e.preventDefault();
    if (!remedialForm.kelas_id) return showToast("Pilih kelas terlebih dahulu", "error");
    if (!remedialForm.instruktur_id) return showToast("Pilih instruktur terlebih dahulu", "error");
    setSavingRemedial(true);
    try {
      await remedialApi.tugaskan({
        pendaftaran_id,
        kelas_id: remedialForm.kelas_id,
        instruktur_id: remedialForm.instruktur_id,
        catatan: remedialForm.catatan || undefined,
      });
      showToast(`${nama} berhasil ditugaskan ke kelas tambahan`);
      setShowRemedial(false);
    } catch (e: any) {
      showToast(e.message || "Gagal menugaskan kelas tambahan", "error");
    } finally {
      setSavingRemedial(false);
    }
  }

  const filtered = filterKelas === "semua" ? list : list.filter((a) => String(a.pertemuan?.kelas?.id_kelas) === filterKelas);

  const hadir = list.filter((a) => a.status === "hadir").length;
  const total = list.length;
  const persentase = total > 0 ? Math.round((hadir / total) * 100) : 0;

  if (loading)
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );

  return (
    <div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        {(["hadir", "tidak_hadir", "izin", "sakit"] as StatusKehadiran[]).map((s) => {
          const jml = list.filter((a) => a.status === s).length;
          return (
            <div
              key={s}
              style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "var(--r)",
                padding: "10px 14px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "1.3rem", fontWeight: 700 }}>{jml}</div>
              <div style={{ fontSize: ".72rem", color: "var(--text2)", marginTop: "2px" }}>{STATUS_LABEL[s]}</div>
            </div>
          );
        })}
      </div>

      <div style={{ marginBottom: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".78rem", color: "var(--text2)", marginBottom: "4px" }}>
          <span>Tingkat Kehadiran</span>
          <span style={{ fontWeight: 600, color: persentase >= 80 ? "var(--green)" : persentase >= 60 ? "var(--amber)" : "var(--red)" }}>
            {persentase}% ({hadir}/{total})
          </span>
        </div>
        <div style={{ background: "var(--border)", borderRadius: "99px", height: "8px", overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              borderRadius: "99px",
              transition: "width .3s",
              background: persentase >= 80 ? "var(--green)" : persentase >= 60 ? "var(--amber)" : "var(--red)",
              width: `${persentase}%`,
            }}
          />
        </div>
        {kelasKurang.length > 0 && (
          <div style={{ marginTop: "8px", display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span style={{ fontSize: ".74rem", color: "var(--amber)" }}>
              ⚠ Ada kelas yang kekurangan pertemuan.
            </span>
            <button className="btn btn-primary btn-sm" onClick={openRemedial}>
              Tugaskan Kelas Tambahan (Remedial)
            </button>
          </div>
        )}
      </div>

      {kelasList.length > 1 && (
        <div style={{ marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: ".8rem", color: "var(--text2)" }}>Filter kelas:</span>
          <select className="form-select" style={{ width: "auto", fontSize: ".82rem", padding: "4px 10px" }} value={filterKelas} onChange={(e) => setFilterKelas(e.target.value)}>
            <option value="semua">Semua ({list.length})</option>
            {kelasList.map((m: any) => {
              const jml = list.filter((a) => a.pertemuan?.kelas?.id_kelas === m.id_kelas).length;
              return (
                <option key={m.id_kelas} value={String(m.id_kelas)}>
                  {m.nama} ({jml})
                </option>
              );
            })}
          </select>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">📋</div>
          <div className="empty-text">Belum ada data absensi</div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Pertemuan</th>
                <th>Mata Kuliah</th>
                <th>Tanggal</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a: any) => (
                <tr key={a.id_absensi}>
                  <td>
                    <span className="badge badge-blue" style={{ fontSize: ".7rem" }}>
                      Ke-{a.pertemuan?.pertemuan_ke}
                    </span>
                  </td>
                  <td style={{ fontSize: ".82rem", fontWeight: 500 }}>{a.pertemuan?.kelas?.nama || "—"}</td>
                  <td style={{ fontSize: ".78rem", color: "var(--text2)" }}>{a.pertemuan?.tanggal ? formatDateTime(a.pertemuan.tanggal) : "—"}</td>
                  <td>
                    <span className={`badge ${STATUS_COLOR[a.status as StatusKehadiran] || "badge-gray"}`}>{STATUS_LABEL[a.status as StatusKehadiran] || a.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p style={{ fontSize: ".74rem", color: "var(--text3)", marginTop: "10px" }}>
        Absensi kini bersifat riwayat (tidak diedit langsung oleh admin). Jika peserta kekurangan kehadiran, gunakan tombol "Tugaskan Kelas Tambahan" di atas — instruktur yang ditugaskan akan mencatat kehadiran susulan.
      </p>

      {showRemedial && (
        <div className="modal-backdrop" onClick={() => setShowRemedial(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Tugaskan Kelas Tambahan — {nama}</span>
              <button className="btn-icon" onClick={() => setShowRemedial(false)}>✕</button>
            </div>
            <form onSubmit={handleTugaskanRemedial}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Kelas *</label>
                  <select className="form-select" value={remedialForm.kelas_id} onChange={(e) => setRemedialForm((f) => ({ ...f, kelas_id: +e.target.value }))}>
                    <option value={0}>— Pilih Kelas —</option>
                    {kelasKurang.map((m: any) => (
                      <option key={m.id_kelas} value={m.id_kelas}>{m.nama} (kurang {m.kurang} pertemuan)</option>
                    ))}
                  </select>
                  {kelasKurang.length === 0 && (
                    <p style={{ fontSize: ".76rem", color: "var(--text3)", marginTop: "4px" }}>
                      Tidak ada kelas yang kekurangan pertemuan untuk peserta ini.
                    </p>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label">Instruktur Pengganti *</label>
                  <select className="form-select" value={remedialForm.instruktur_id} onChange={(e) => setRemedialForm((f) => ({ ...f, instruktur_id: +e.target.value }))}>
                    <option value={0}>— Pilih Instruktur —</option>
                    {instrukturList.map((ins: any) => (
                      <option key={ins.id_instruktur} value={ins.id_instruktur}>{ins.akun?.nama}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Catatan (opsional)</label>
                  <textarea className="form-textarea" rows={2} value={remedialForm.catatan} onChange={(e) => setRemedialForm((f) => ({ ...f, catatan: e.target.value }))} placeholder="Contoh: Kurang 3 pertemuan, jadwalkan kelas tambahan" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRemedial(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={savingRemedial}>{savingRemedial ? "Menyimpan..." : "Tugaskan"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function AbsensiPesertaSelector({ pesertaList }: { pesertaList: any[] }) {
  const [selectedPend, setSelectedPend] = useState<any>(null);
  const [kurangList, setKurangList] = useState<any[]>([]);
  const [loadingKurang, setLoadingKurang] = useState(true);

  useEffect(() => {
    remedialApi.kurangPertemuan()
      .then((d) => setKurangList(Array.isArray(d) ? d : []))
      .catch(() => setKurangList([]))
      .finally(() => setLoadingKurang(false));
  }, []);

  const idKurangSet = new Set(kurangList.map((k) => k.id_pendaftaran));
  const pesertaKurang = pesertaList.filter((p) => idKurangSet.has(p.id_pendaftaran));
  const kelasKurangSelected = selectedPend
    ? kurangList.find((k) => k.id_pendaftaran === selectedPend.id_pendaftaran)?.kelas_kurang || []
    : [];

  return (
    <div>
      <div className="form-group" style={{ marginBottom: "16px" }}>
        <label className="form-label">Pilih Peserta PPKT (kekurangan pertemuan)</label>
        {loadingKurang ? (
          <div style={{ fontSize: ".82rem", color: "var(--text3)", padding: "8px 0" }}>Memuat data...</div>
        ) : pesertaKurang.length === 0 ? (
          <div style={{ fontSize: ".82rem", color: "var(--text3)", padding: "8px 0" }}>
            Tidak ada peserta PPKT yang kekurangan pertemuan saat ini
          </div>
        ) : (
          <select
            className="form-select"
            value={selectedPend?.id_pendaftaran || ""}
            onChange={(e) => {
              const found = pesertaKurang.find((p) => String(p.id_pendaftaran) === e.target.value);
              setSelectedPend(found || null);
            }}
          >
            <option value="">-- Pilih peserta --</option>
            {pesertaKurang.map((p) => (
              <option key={p.id_pendaftaran} value={p.id_pendaftaran}>
                {p.peserta?.akun?.nama} ({p.nomor_identitas || `#${p.id_pendaftaran}`})
              </option>
            ))}
          </select>
        )}
      </div>

      {selectedPend ? (
        <AbsensiPesertaPanel
          key={selectedPend.id_pendaftaran}
          pendaftaran_id={selectedPend.id_pendaftaran}
          nama={selectedPend.peserta?.akun?.nama || "—"}
          kelasKurang={kelasKurangSelected}
        />
      ) : (
        <div className="empty">
          <div className="empty-icon">👤</div>
          <div className="empty-text">Pilih peserta untuk melihat dan mengedit absensinya</div>
        </div>
      )}
    </div>
  );
}

const HARI_OPTIONS = [
  { v: "senin", label: "Senin" },
  { v: "selasa", label: "Selasa" },
  { v: "rabu", label: "Rabu" },
  { v: "kamis", label: "Kamis" },
  { v: "jumat", label: "Jumat" },
  { v: "sabtu", label: "Sabtu" },
  { v: "minggu", label: "Minggu" },
];

function TabAbsensiRemedial({ ppktPeserta }: { ppktPeserta: any[] }) {
  const { showToast } = useToast();
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const data = await remedialApi.listSemua();
      setList(Array.isArray(data) ? data : []);
    } catch {
      setList([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleNonaktifkan(r: any) {
    if (!confirm(`Nonaktifkan penugasan remedial untuk ${r.pendaftaran?.peserta?.nama || "peserta ini"} di kelas ${r.kelas?.nama || "-"}?`)) return;
    try {
      await remedialApi.nonaktifkan(r.id_penugasan);
      showToast("Penugasan remedial berhasil dinonaktifkan");
      load();
    } catch (e: any) {
      showToast(e.message || "Gagal menonaktifkan remedial", "error");
    }
  }

  const aktifList = list.filter((r: any) => r.aktif !== false);

  return (
    <>
      <div className="card" style={{ marginBottom: "16px" }}>
        <div className="card-header">
          <span className="card-title">Penugasan Remedial Aktif (Semua Peserta)</span>
        </div>
        <div style={{ padding: "0 16px 16px" }}>
          {loading ? (
            <div className="loading"><div className="spinner" /></div>
          ) : aktifList.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">📋</div>
              <div className="empty-text">Belum ada penugasan remedial aktif</div>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Peserta</th>
                    <th>Kelas</th>
                    <th>Instruktur</th>
                    <th>Catatan</th>
                    <th style={{ textAlign: "right" }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {aktifList.map((r: any) => (
                    <tr key={r.id_penugasan}>
                      <td style={{ fontWeight: 500 }}>{r.pendaftaran?.peserta?.nama || "—"}</td>
                      <td>{r.kelas?.nama || "—"}</td>
                      <td>{r.instruktur?.akun?.nama || "—"}</td>
                      <td style={{ fontSize: ".82rem", color: "var(--text3)" }}>{r.catatan || "—"}</td>
                      <td style={{ textAlign: "right" }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleNonaktifkan(r)}>Nonaktifkan</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Edit Absensi Peserta PPKT</span>
        </div>
        <div style={{ padding: "16px" }}>
          <div className="alert alert-amber" style={{ fontSize: ".78rem", marginBottom: "16px" }}>
            ℹ <strong>Info Kelulusan:</strong> Syarat kehadiran PPKT adalah minimal <strong>90%</strong>. Jika peserta memiliki tingkat kehadiran yang rendah, Admin dapat membantu mengubah status absensi di sini atau membuatkan{" "}
            <strong>Jadwal Pertemuan Tambahan (Make-up Class)</strong>.
          </div>
          <AbsensiPesertaSelector pesertaList={ppktPeserta} />
        </div>
      </div>
    </>
  );
}

function TabJadwalPPKT({ kelas, instruktur }: { kelas: any[]; instruktur: any[] }) {
  const { showToast } = useToast();
  const [jadwalPPKT, setJadwalPPKT] = useState<any[]>([]);
  const [loadingPPKT, setLoadingPPKT] = useState(false);
  const [showFormPPKT, setShowFormPPKT] = useState(false);
  const [savingPPKT, setSavingPPKT] = useState(false);
  const [errorPPKT, setErrorPPKT] = useState("");
  const [formPPKTJadwal, setFormPPKTJadwal] = useState({ id_kelas: 0, instruktur_id: 0, hari: "senin", jam_mulai: "", jam_selesai: "" });
  const [editingPPKT, setEditingPPKT] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [filterHari, setFilterHari] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  async function loadPPKT() {
    setLoadingPPKT(true);
    try {
      setJadwalPPKT(await jadwalApi.listJadwalPPKT());
    } catch {
      setJadwalPPKT([]);
    } finally {
      setLoadingPPKT(false);
    }
  }

  useEffect(() => { loadPPKT(); }, []);

  const hariLabel = (v: string) => HARI_OPTIONS.find((h) => h.v === v)?.label || v;
  const kelasPPKT = kelas.filter((k: any) => k.jenis_program === "ppkt" || k.jenis_program === "both");

  async function handleSavePPKTJadwal(e: React.FormEvent) {
    e.preventDefault();
    if (!formPPKTJadwal.id_kelas || !formPPKTJadwal.instruktur_id || !formPPKTJadwal.jam_mulai || !formPPKTJadwal.jam_selesai) {
      return setErrorPPKT("Semua field wajib diisi");
    }
    setSavingPPKT(true);
    setErrorPPKT("");
    try {
      if (editingPPKT) {
        await jadwalApi.updateJadwalPPKT(editingPPKT.id_jadwal_ppkt, {
          instruktur_id: formPPKTJadwal.instruktur_id,
          hari: formPPKTJadwal.hari,
          jam_mulai: formPPKTJadwal.jam_mulai,
          jam_selesai: formPPKTJadwal.jam_selesai,
        });
        showToast("Jadwal PPKT berhasil diperbarui");
      } else {
        await jadwalApi.buatJadwalPPKT(formPPKTJadwal);
        showToast("Jadwal PPKT berhasil ditambahkan");
      }
      setShowFormPPKT(false);
      setEditingPPKT(null);
      setFormPPKTJadwal({ id_kelas: 0, instruktur_id: 0, hari: "senin", jam_mulai: "", jam_selesai: "" });
      loadPPKT();
    } catch (e: any) {
      setErrorPPKT(e.message || "Gagal menyimpan jadwal");
    } finally {
      setSavingPPKT(false);
    }
  }

  function handleEditPPKT(j: any) {
    setEditingPPKT(j);
    setFormPPKTJadwal({
      id_kelas: j.kelas?.id_kelas || 0,
      instruktur_id: j.instruktur?.id_instruktur || 0,
      hari: j.hari,
      jam_mulai: j.jam_mulai,
      jam_selesai: j.jam_selesai,
    });
    setErrorPPKT("");
    setShowFormPPKT(true);
  }

  async function handleToggleAktifPPKT(j: any) {
    if (!confirm(`${j.aktif ? "Nonaktifkan" : "Aktifkan"} jadwal ${hariLabel(j.hari)} ${j.jam_mulai}-${j.jam_selesai} (${j.kelas?.nama})?`)) return;
    try {
      await jadwalApi.updateJadwalPPKT(j.id_jadwal_ppkt, { aktif: !j.aktif });
      showToast(`Jadwal berhasil ${j.aktif ? "dinonaktifkan" : "diaktifkan"}`);
      loadPPKT();
    } catch (e: any) {
      showToast(e.message || "Gagal mengubah status jadwal", "error");
    }
  }

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Jadwal PPKT per Kelas</span>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => { setEditingPPKT(null); setFormPPKTJadwal({ id_kelas: 0, instruktur_id: 0, hari: "senin", jam_mulai: "", jam_selesai: "" }); setErrorPPKT(""); setShowFormPPKT(true); }}
        >
          + Tambah Jadwal PPKT
        </button>
      </div>
      <div style={{ padding: "0 16px 16px" }}>
        <p style={{ fontSize: ".78rem", color: "var(--text3)", margin: "10px 0" }}>
          Susun hari, jam, dan instruktur untuk kelas PPKT. Sistem otomatis menolak jadwal yang bentrok dengan jadwal privat maupun jadwal PPKT lain milik instruktur yang sama.
        </p>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "10px" }}>
          <input
            type="text" placeholder="Cari kelas atau instruktur..."
            className="form-input" value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: "280px" }}
          />
          <select className="form-select" style={{ maxWidth: "160px" }} value={filterHari} onChange={(e) => setFilterHari(e.target.value)}>
            <option value="">Semua Hari</option>
            {HARI_OPTIONS.map((h) => (<option key={h.v} value={h.v}>{h.label}</option>))}
          </select>
          <select className="form-select" style={{ maxWidth: "160px" }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">Semua Status</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
        </div>
        {loadingPPKT ? (
          <div className="loading"><div className="spinner" /></div>
        ) : jadwalPPKT.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">🗓️</div>
            <div className="empty-text">Belum ada jadwal PPKT</div>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kelas</th>
                  <th>Instruktur</th>
                  <th>Hari</th>
                  <th>Jam</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {jadwalPPKT
                  .filter((j: any) => {
                    const q = search.toLowerCase();
                    if (!q) return true;
                    return (j.kelas?.nama || "").toLowerCase().includes(q) || (j.instruktur?.akun?.nama || "").toLowerCase().includes(q);
                  })
                  .filter((j: any) => !filterHari || j.hari === filterHari)
                  .filter((j: any) => !filterStatus || (filterStatus === "aktif" ? j.aktif : !j.aktif))
                  .map((j: any) => (
                  <tr key={j.id_jadwal_ppkt} style={{ opacity: j.aktif ? 1 : 0.5 }}>
                    <td style={{ fontWeight: 500 }}>{j.kelas?.nama}</td>
                    <td>{j.instruktur?.akun?.nama}</td>
                    <td>{hariLabel(j.hari)}</td>
                    <td>{j.jam_mulai} – {j.jam_selesai}</td>
                    <td><span className={`badge ${j.aktif ? "badge-green" : "badge-gray"}`}>{j.aktif ? "Aktif" : "Nonaktif"}</span></td>
                    <td style={{ textAlign: "right", display: "flex", gap: "6px", justifyContent: "flex-end" }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleEditPPKT(j)}>✏️ Edit</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleToggleAktifPPKT(j)}>
                        {j.aktif ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showFormPPKT && (
        <div className="modal-backdrop" onClick={() => { setShowFormPPKT(false); setEditingPPKT(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editingPPKT ? "Edit Jadwal PPKT" : "Tambah Jadwal PPKT"}</span>
              <button className="btn-icon" onClick={() => { setShowFormPPKT(false); setEditingPPKT(null); }}>✕</button>
            </div>
            <form onSubmit={handleSavePPKTJadwal}>
              <div className="modal-body">
                {errorPPKT && <div className="alert alert-error" style={{ marginBottom: "12px" }}>{errorPPKT}</div>}
                <div className="form-group">
                  <label className="form-label">Kelas *</label>
                  <select className="form-select" value={formPPKTJadwal.id_kelas} disabled={!!editingPPKT} onChange={(e) => setFormPPKTJadwal((f) => ({ ...f, id_kelas: +e.target.value }))}>
                    <option value={0}>— Pilih Kelas —</option>
                    {kelasPPKT.map((k: any) => (
                      <option key={k.id_kelas} value={k.id_kelas}>{k.nama}</option>
                    ))}
                  </select>
                  {editingPPKT && <div style={{ fontSize: ".75rem", color: "var(--text3)", marginTop: "4px" }}>Kelas tidak bisa diubah setelah jadwal dibuat. Hapus/nonaktifkan lalu buat baru jika perlu ganti kelas.</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">Instruktur *</label>
                  <select className="form-select" value={formPPKTJadwal.instruktur_id} onChange={(e) => setFormPPKTJadwal((f) => ({ ...f, instruktur_id: +e.target.value }))}>
                    <option value={0}>— Pilih Instruktur —</option>
                    {instruktur.map((ins: any) => (
                      <option key={ins.id_instruktur} value={ins.id_instruktur}>{ins.akun?.nama}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Hari *</label>
                  <select className="form-select" value={formPPKTJadwal.hari} onChange={(e) => setFormPPKTJadwal((f) => ({ ...f, hari: e.target.value }))}>
                    {HARI_OPTIONS.map((h) => (
                      <option key={h.v} value={h.v}>{h.label}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: "flex", gap: "10px" }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">Jam Mulai *</label>
                    <input className="form-control" type="time" value={formPPKTJadwal.jam_mulai} onChange={(e) => setFormPPKTJadwal((f) => ({ ...f, jam_mulai: e.target.value }))} />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">Jam Selesai *</label>
                    <input className="form-control" type="time" value={formPPKTJadwal.jam_selesai} onChange={(e) => setFormPPKTJadwal((f) => ({ ...f, jam_selesai: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowFormPPKT(false); setEditingPPKT(null); }}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={savingPPKT}>{savingPPKT ? "Menyimpan..." : "Simpan"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function TabJadwalPrivat() {
  const { showToast } = useToast();
  const [jadwalPrivat, setJadwalPrivat] = useState<any[]>([]);
  const [loadingPrivat, setLoadingPrivat] = useState(false);
  const [search, setSearch] = useState("");
  const [filterHari, setFilterHari] = useState("");

  async function loadPrivat() {
    setLoadingPrivat(true);
    try {
      setJadwalPrivat(await jadwalApi.jadwalTersedia());
    } catch {
      setJadwalPrivat([]);
    } finally {
      setLoadingPrivat(false);
    }
  }

  useEffect(() => { loadPrivat(); }, []);

  const hariLabel = (v: string) => HARI_OPTIONS.find((h) => h.v === v)?.label || v;

  async function handleTambahKuota(j: any) {
    const tambahan = prompt(`Tambah berapa kuota untuk jadwal ${hariLabel(j.hari)} ${j.jam_mulai}-${j.jam_selesai} (${j.instruktur?.akun?.nama})?`, "2");
    if (!tambahan) return;
    const n = parseInt(tambahan, 10);
    if (isNaN(n) || n <= 0) return showToast("Jumlah tidak valid", "error");
    try {
      await jadwalApi.tambahKuota(j.id_jadwal, n);
      showToast("Kuota berhasil ditambahkan");
      loadPrivat();
    } catch (e: any) {
      showToast(e.message || "Gagal menambah kuota", "error");
    }
  }

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Jadwal Ketersediaan Instruktur (Privat)</span>
      </div>
      <div style={{ padding: "0 16px 16px" }}>
        <p style={{ fontSize: ".78rem", color: "var(--text3)", margin: "10px 0" }}>
          Jadwal ketersediaan yang dibuat instruktur untuk Privat (maks 6 peserta per jadwal secara default). Tambah kuota di sini bila peserta minta jadwal tertentu yang sudah penuh.
        </p>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "10px" }}>
          <input
            type="text" placeholder="Cari instruktur..."
            className="form-input" value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: "260px" }}
          />
          <select className="form-select" style={{ maxWidth: "160px" }} value={filterHari} onChange={(e) => setFilterHari(e.target.value)}>
            <option value="">Semua Hari</option>
            {HARI_OPTIONS.map((h) => (<option key={h.v} value={h.v}>{h.label}</option>))}
          </select>
        </div>
        {loadingPrivat ? (
          <div className="loading"><div className="spinner" /></div>
        ) : jadwalPrivat.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">🗓️</div>
            <div className="empty-text">Belum ada jadwal ketersediaan instruktur</div>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Instruktur</th>
                  <th>Hari</th>
                  <th>Jam</th>
                  <th>Kuota</th>
                  <th>Sisa</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {jadwalPrivat
                  .filter((j: any) => !search || (j.instruktur?.akun?.nama || "").toLowerCase().includes(search.toLowerCase()))
                  .filter((j: any) => !filterHari || j.hari === filterHari)
                  .map((j: any) => (
                  <tr key={j.id_jadwal}>
                    <td style={{ fontWeight: 500 }}>{j.instruktur?.akun?.nama}</td>
                    <td>{hariLabel(j.hari)}</td>
                    <td>{j.jam_mulai} – {j.jam_selesai}</td>
                    <td>{j.kuota}</td>
                    <td>
                      <span className={`badge ${j.sisa_kuota > 0 ? "badge-green" : "badge-red"}`}>{j.sisa_kuota} tersisa</span>
                    </td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleTambahKuota(j)}>+ Tambah Kuota</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function TabPertemuan({ kelas, instruktur, pendaftaran }: { kelas: any[]; instruktur: any[]; pendaftaran: any[] }) {
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState<"ppkt" | "privat">("ppkt");
  const [selectedId, setSelectedId] = useState<number>(0);
  const [selectedInfo, setSelectedInfo] = useState<any>(null);
  const [pertemuanList, setPertemuanList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [formPPKT, setFormPPKT] = useState({ kelas_id: 0, instruktur_id: 0, pertemuan_ke: 1, tanggal: "", catatan: "" });
  const [formPrivat, setFormPrivat] = useState({ pendaftaran_id: 0, kelas_id: 0, instruktur_id: 0, pertemuan_ke: 1, tanggal: "", catatan: "", status_kehadiran: "hadir" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [ppktMode, setPpktMode] = useState<"generate" | "manual">("generate");
  const [genHari, setGenHari] = useState<number[]>([1, 3, 5]);
  const [genWaktu, setGenWaktu] = useState("08:00");
  const [genTglMulai, setGenTglMulai] = useState(new Date().toISOString().slice(0, 10));
  const [genPreview, setGenPreview] = useState<any[]>([]);
  const [genLoading, setGenLoading] = useState(false);

  async function loadPPKT(id: number, info: any) {
    setSelectedId(id);
    setSelectedInfo(info);
    setLoading(true);
    try {
      setPertemuanList(await pertemuanApi.getPertemuanPPKT(id));
    } finally {
      setLoading(false);
    }
  }

  async function loadPrivat(id: number, info: any) {
    setSelectedId(id);
    setSelectedInfo(info);
    setLoading(true);
    try {
      setPertemuanList(await pertemuanApi.getPertemuanPrivat(id));
    } finally {
      setLoading(false);
    }
  }

  async function handleSavePPKT(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await pertemuanApi.buatPPKT(formPPKT);
      showToast("Pertemuan PPKT berhasil dibuat");
      setShowModal(false);
      if (selectedId) loadPPKT(selectedId, selectedInfo);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function handlePreviewGen() {
    if (genHari.length === 0) { setError("Pilih minimal 1 hari"); return; }
    if (!genTglMulai) { setError("Pilih tanggal mulai"); return; }
    if (!genWaktu) { setError("Pilih waktu (Jam)"); return; }

    setGenLoading(true);
    setError("");
    setGenPreview([]);
    try {
      const kelass = kelas.filter((m) => m.jenis_program === "ppkt" || m.jenis_program === "both");
      if (kelass.length === 0) throw new Error("Belum ada kelas PPKT aktif.");

      let temp: any[] = [];
      let cur = new Date(`${genTglMulai}T${genWaktu}`);

      for (const m of kelass) {
        if (!m.jumlah_pertemuan) {
          throw new Error(`Kelas ${m.nama} belum diset jumlah pertemuannya. Atur di menu Mata Kuliah.`);
        }
        let insId = 0, insNama = "";
        try {
          const aktif = await instrukturApi.getAktif(m.id_kelas);
          if (!aktif || !aktif.instruktur) throw new Error();
          insId = aktif.instruktur.id_instruktur;
          insNama = aktif.instruktur.akun?.nama || "Instruktur";
        } catch {
          throw new Error(`Kelas ${m.nama} belum memiliki instruktur aktif! Assign instruktur terlebih dahulu di tab Jadwal PPKT.`);
        }

        for (let i = 1; i <= m.jumlah_pertemuan; i++) {
          while (!genHari.includes(cur.getDay())) {
            cur.setDate(cur.getDate() + 1);
          }
          temp.push({
            kelas_id: m.id_kelas,
            kelas_nama: m.nama,
            instruktur_id: insId,
            instruktur_nama: insNama,
            pertemuan_ke: i,
            tanggal: new Date(cur),
            catatan: `Pertemuan KRS Reguler - ${m.nama} Ke-${i}`,
          });
          cur.setDate(cur.getDate() + 1);
        }
      }
      setGenPreview(temp);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setGenLoading(false);
    }
  }

  async function handleSaveGen() {
    setSaving(true);
    setError("");
    try {
      for (const p of genPreview) {
        await pertemuanApi.buatPPKT({ kelas_id: p.kelas_id, instruktur_id: p.instruktur_id, pertemuan_ke: p.pertemuan_ke, tanggal: p.tanggal.toISOString(), catatan: p.catatan });
      }
      showToast("Jadwal PPKT berhasil di-generate secara massal!");
      setShowModal(false);
      setGenPreview([]);
      if (selectedId && subTab === "ppkt") loadPPKT(selectedId, selectedInfo);
    } catch (e: any) {
      setError(e.message || "Gagal menyimpan jadwal");
    } finally {
      setSaving(false);
    }
  }

  async function handleSavePrivat(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const existing = await pertemuanApi.getPertemuanPrivat(formPrivat.pendaftaran_id);
      const jumlahHadir = Array.isArray(existing) ? existing.filter((p: any) => (p.status_kehadiran ?? "hadir") === "hadir").length : 0;
      if (jumlahHadir >= 24) {
        throw new Error("Peserta ini sudah mencapai batas maksimal 24 pertemuan Privat (hadir).");
      }
      await pertemuanApi.buatPrivat(formPrivat);
      showToast("Pertemuan privat berhasil dibuat");
      setShowModal(false);
      if (selectedId) loadPrivat(selectedId, selectedInfo);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const ppktKelas = kelas.filter((m) => m.jenis_program === "ppkt" || m.jenis_program === "both");
  const privatKelas = kelas.filter((m) => m.jenis_program === "privat" || m.jenis_program === "both");
  const privatList = pendaftaran.filter((p) => p.program === "privat");

  const sourceList = subTab === "ppkt" ? ppktKelas : privatList;
  const filteredSourceList = sourceList.filter((item: any) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const nama = subTab === "ppkt" ? item.nama : item.peserta?.akun?.nama;
    const idText = subTab === "ppkt" ? "" : String(item.id_pendaftaran);
    return nama?.toLowerCase().includes(q) || idText.includes(q);
  });

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", flexWrap: "wrap", gap: "10px" }}>
        <div className="tabs">
          <button
            className={`tab ${subTab === "ppkt" ? "active" : ""}`}
            onClick={() => { setSubTab("ppkt"); setPertemuanList([]); setSelectedId(0); setSelectedInfo(null); setSearch(""); }}
          >
            PPKT (Kelas)
          </button>
          <button
            className={`tab ${subTab === "privat" ? "active" : ""}`}
            onClick={() => { setSubTab("privat"); setPertemuanList([]); setSelectedId(0); setSelectedInfo(null); setSearch(""); }}
          >
            Privat
          </button>
        </div>
        <button className="btn btn-primary" onClick={() => { setError(""); setShowModal(true); }}>+ Buat Jadwal</button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
        <div style={{ position: "relative", maxWidth: "320px", flex: 1 }}>
          <input
            className="form-input"
            style={{ width: "100%", paddingLeft: "16px", paddingRight: search ? "30px" : "12px", fontSize: ".84rem" }}
            placeholder={subTab === "ppkt" ? "Cari mata kuliah..." : "Cari nama peserta..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Hapus pencarian"
              style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", border: "none", background: "transparent", cursor: "pointer", color: "var(--text3)", fontSize: ".9rem", lineHeight: 1, padding: "2px 4px" }}
            >
              ✕
            </button>
          )}
        </div>
        <span style={{ fontSize: ".78rem", color: "var(--text3)", whiteSpace: "nowrap" }}>
          {filteredSourceList.length} {subTab === "ppkt" ? "mata kuliah" : "peserta"}
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: "20px" }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">{subTab === "ppkt" ? "Mata Kuliah" : "Peserta Privat"}</span>
          </div>
          {filteredSourceList.length === 0 ? (
            <div style={{ padding: "24px 16px", fontSize: ".78rem", color: "var(--text3)", textAlign: "center" }}>
              {sourceList.length === 0 ? "Belum ada data" : `Tidak ditemukan untuk "${search}"`}
            </div>
          ) : (
            filteredSourceList.map((item: any) => {
              const id = subTab === "ppkt" ? item.id_kelas : item.id_pendaftaran;
              return (
                <div
                  key={id}
                  onClick={() => (subTab === "ppkt" ? loadPPKT(id, item) : loadPrivat(id, item))}
                  style={{ padding: "10px 16px", borderBottom: "1px solid var(--border)", cursor: "pointer", fontSize: ".84rem", background: selectedId === id ? "var(--blue-lt)" : "" }}
                >
                  <div style={{ fontWeight: 500 }}>{subTab === "ppkt" ? item.nama : item.peserta?.akun?.nama}</div>
                  {subTab === "privat" && <div style={{ fontSize: ".72rem", color: "var(--text3)" }}>#{item.id_pendaftaran}</div>}
                </div>
              );
            })
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Jadwal Pertemuan</span>
            {selectedId > 0 && <span style={{ fontSize: ".78rem", color: "var(--text2)" }}>{pertemuanList.length} pertemuan</span>}
          </div>
          {!selectedId ? (
            <div className="empty">
              <div className="empty-icon">📅</div>
              <div className="empty-text">Pilih {subTab === "ppkt" ? "mata kuliah" : "peserta"}</div>
            </div>
          ) : loading ? (
            <div className="loading"><div className="spinner" /></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Ke-</th><th>Tanggal</th><th>Instruktur</th><th>Catatan</th></tr>
                </thead>
                <tbody>
                  {pertemuanList.length === 0 ? (
                    <tr><td colSpan={4} style={{ textAlign: "center", color: "var(--text3)" }}>Belum ada pertemuan</td></tr>
                  ) : (
                    pertemuanList.map((p: any) => (
                      <tr key={p.id_pertemuan}>
                        <td><span className={`badge ${subTab === "ppkt" ? "badge-blue" : "badge-purple"}`}>Ke-{p.pertemuan_ke}</span></td>
                        <td style={{ fontSize: ".82rem" }}>{formatDateTime(p.tanggal)}</td>
                        <td style={{ fontSize: ".82rem" }}>{p.instruktur?.akun?.nama || "—"}</td>
                        <td style={{ fontSize: ".8rem", color: "var(--text3)" }}>{p.catatan || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Buat Jadwal Baru</span>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="tabs" style={{ marginBottom: "16px" }}>
                <button className={`tab ${subTab === "ppkt" ? "active" : ""}`} onClick={() => setSubTab("ppkt")}>PPKT</button>
                <button className={`tab ${subTab === "privat" ? "active" : ""}`} onClick={() => setSubTab("privat")}>Privat</button>
              </div>

              {subTab === "ppkt" ? (
                <div>
                  <div className="tabs" style={{ marginBottom: "16px", borderBottom: "1px solid var(--border)" }}>
                    <button type="button" className={`tab ${ppktMode === "generate" ? "active" : ""}`} onClick={() => setPpktMode("generate")}>✨ Auto Generate Jadwal</button>
                    <button type="button" className={`tab ${ppktMode === "manual" ? "active" : ""}`} onClick={() => setPpktMode("manual")}>➕ Manual / Makeup Class</button>
                  </div>

                  {ppktMode === "generate" ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <div className="alert alert-blue" style={{ fontSize: ".75rem", marginBottom: 0 }}>
                        Generator otomatis menyusun KRS secara berurutan sesuai alokasi pertemuan per kelas. Membaca instruktur secara otomatis.
                      </div>
                      <div className="form-group" style={{ marginBottom: "8px" }}>
                        <label className="form-label">Hari Pembelajaran *</label>
                        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", fontSize: ".85rem" }}>
                          {["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"].map((hari, i) => (
                            <label key={hari} style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer" }}>
                              <input
                                type="checkbox"
                                checked={genHari.includes(i)}
                                onChange={(e) => {
                                  if (e.target.checked) setGenHari([...genHari, i].sort());
                                  else setGenHari(genHari.filter((d) => d !== i));
                                }}
                              />{" "}
                              {hari}
                            </label>
                          ))}
                        </div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                        <div className="form-group">
                          <label className="form-label">Tgl Mulai *</label>
                          <input type="date" className="form-input" value={genTglMulai} onChange={(e) => setGenTglMulai(e.target.value)} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Jam (WIB) *</label>
                          <input type="time" className="form-input" value={genWaktu} onChange={(e) => setGenWaktu(e.target.value)} />
                        </div>
                      </div>
                      <button type="button" className="btn btn-secondary" onClick={handlePreviewGen} disabled={genLoading} style={{ justifyContent: "center" }}>
                        {genLoading ? "Memproses..." : "👁️ Preview Jadwal"}
                      </button>

                      {genPreview.length > 0 && (
                        <div style={{ marginTop: "16px" }}>
                          <div style={{ fontWeight: 600, fontSize: ".85rem", marginBottom: "8px" }}>Preview ({genPreview.length} pertemuan ter-generate):</div>
                          <div style={{ maxHeight: "240px", overflowY: "auto", border: "1px solid var(--border)", borderRadius: "6px", fontSize: ".75rem" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                              <thead style={{ position: "sticky", top: 0, background: "var(--bg)", boxShadow: "0 1px 2px rgba(0,0,0,0.1)" }}>
                                <tr>
                                  <th style={{ padding: "6px 8px" }}>Tanggal</th>
                                  <th style={{ padding: "6px 8px" }}>Mata Kuliah</th>
                                  <th style={{ padding: "6px 8px" }}>Instruktur</th>
                                </tr>
                              </thead>
                              <tbody>
                                {genPreview.map((p, idx) => (
                                  <tr key={idx} style={{ borderTop: "1px solid var(--border)" }}>
                                    <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{formatDateTime(p.tanggal.toISOString())}</td>
                                    <td style={{ padding: "6px 8px" }}>
                                      {p.kelas_nama}{" "}
                                      <span className="badge badge-blue" style={{ fontSize: ".6rem" }}>Ke-{p.pertemuan_ke}</span>
                                    </td>
                                    <td style={{ padding: "6px 8px" }}>{p.instruktur_nama}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <button type="button" className="btn btn-primary" onClick={handleSaveGen} disabled={saving} style={{ width: "100%", justifyContent: "center", padding: "10px", marginTop: "16px" }}>
                            {saving ? "Menyimpan ke Database..." : "💾 Simpan & Terapkan Jadwal"}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleSavePPKT}>
                      <div className="alert alert-amber" style={{ fontSize: ".75rem", marginBottom: "12px" }}>
                        Gunakan form ini hanya untuk menambah jadwal manual atau <strong>Makeup Class (kelas pengganti)</strong>.
                      </div>
                      <div className="form-group">
                        <label className="form-label">Mata Kuliah *</label>
                        <select className="form-select" required value={formPPKT.kelas_id} onChange={(e) => setFormPPKT((f) => ({ ...f, kelas_id: +e.target.value }))}>
                          <option value={0}>Pilih...</option>
                          {ppktKelas.map((m) => (
                            <option key={m.id_kelas} value={m.id_kelas}>{m.nama}</option>
                          ))}
                        </select>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                        <div className="form-group">
                          <label className="form-label">Instruktur *</label>
                          <select className="form-select" required value={formPPKT.instruktur_id} onChange={(e) => setFormPPKT((f) => ({ ...f, instruktur_id: +e.target.value }))}>
                            <option value={0}>Pilih...</option>
                            {instruktur.filter((i) => i.aktif).map((i) => (
                              <option key={i.id_instruktur} value={i.id_instruktur}>{i.akun?.nama}</option>
                            ))}
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Pertemuan Ke-</label>
                          <input type="number" className="form-input" min={1} value={formPPKT.pertemuan_ke} onChange={(e) => setFormPPKT((f) => ({ ...f, pertemuan_ke: +e.target.value }))} />
                        </div>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Tanggal & Waktu *</label>
                        <input type="datetime-local" className="form-input" required value={formPPKT.tanggal} onChange={(e) => setFormPPKT((f) => ({ ...f, tanggal: e.target.value }))} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Catatan</label>
                        <textarea className="form-textarea" value={formPPKT.catatan} onChange={(e) => setFormPPKT((f) => ({ ...f, catatan: e.target.value }))} />
                      </div>
                      <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Batal</button>
                        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Menyimpan..." : "Simpan Kelas Manual"}</button>
                      </div>
                    </form>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSavePrivat}>
                  <div className="alert alert-blue" style={{ fontSize: ".75rem", marginBottom: "12px" }}>
                    💡 Jadwal Privat ditentukan secara fleksibel berdasarkan kesepakatan waktu luang (ketersediaan) antara Instruktur dan Peserta.
                  </div>
                  <div className="form-group">
                    <label className="form-label">Peserta *</label>
                    <select className="form-select" required value={formPrivat.pendaftaran_id} onChange={(e) => setFormPrivat((f) => ({ ...f, pendaftaran_id: +e.target.value }))}>
                      <option value={0}>Pilih...</option>
                      {privatList.map((p) => (
                        <option key={p.id_pendaftaran} value={p.id_pendaftaran}>{p.peserta?.akun?.nama}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Mata Kuliah *</label>
                    <select className="form-select" required value={formPrivat.kelas_id} onChange={(e) => setFormPrivat((f) => ({ ...f, kelas_id: +e.target.value }))}>
                      <option value={0}>Pilih...</option>
                      {privatKelas.map((m) => (
                        <option key={m.id_kelas} value={m.id_kelas}>{m.nama}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div className="form-group">
                      <label className="form-label">Instruktur *</label>
                      <select className="form-select" required value={formPrivat.instruktur_id} onChange={(e) => setFormPrivat((f) => ({ ...f, instruktur_id: +e.target.value }))}>
                        <option value={0}>Pilih...</option>
                        {instruktur.filter((i) => i.aktif).map((i) => (
                          <option key={i.id_instruktur} value={i.id_instruktur}>{i.akun?.nama}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Pertemuan Ke-</label>
                      <input type="number" className="form-input" min={1} value={formPrivat.pertemuan_ke} onChange={(e) => setFormPrivat((f) => ({ ...f, pertemuan_ke: +e.target.value }))} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tanggal & Waktu *</label>
                    <input type="datetime-local" className="form-input" required value={formPrivat.tanggal} onChange={(e) => setFormPrivat((f) => ({ ...f, tanggal: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Catatan</label>
                    <textarea className="form-textarea" value={formPrivat.catatan} onChange={(e) => setFormPrivat((f) => ({ ...f, catatan: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status Kehadiran</label>
                    <select className="form-select" value={formPrivat.status_kehadiran} onChange={(e) => setFormPrivat((f) => ({ ...f, status_kehadiran: e.target.value }))}>
                      <option value="hadir">Hadir</option>
                      <option value="izin">Izin</option>
                      <option value="sakit">Sakit</option>
                      <option value="batal">Batal / Reschedule</option>
                    </select>
                    {formPrivat.status_kehadiran !== "hadir" && (
                      <div style={{ fontSize: ".76rem", color: "var(--text3)", marginTop: "3px" }}>
                        Status ini tidak mengurangi kuota 24x pertemuan peserta.
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Batal</button>
                    <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function AdminPertemuanPage() {
  const [mainTab, setMainTab] = useState<MainTab>("pertemuan");
  const [kelas, setKelas] = useState<any[]>([]);
  const [instruktur, setInstruktur] = useState<any[]>([]);
  const [pendaftaran, setPendaftaran] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([kelasApi.findAll(), instrukturApi.findAll(), pendaftaranApi.findAll()]).then(([m, i, p]) => {
      setKelas(m);
      setInstruktur(i);
      setPendaftaran(p);
    });
  }, []);

  const ppktPeserta = pendaftaran.filter((p) => p.program === "ppkt");

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Jadwal & Pertemuan</h1>
          <p className="page-sub">Atur jadwal kelas PPKT, jadwal Privat, dan absensi peserta</p>
        </div>
      </div>

      <div className="tabs" style={{ marginBottom: "16px" }}>
        {MAIN_TABS.map((t) => (
          <button key={t.v} className={`tab ${mainTab === t.v ? "active" : ""}`} onClick={() => setMainTab(t.v)}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {mainTab === "pertemuan" && <TabPertemuan kelas={kelas} instruktur={instruktur} pendaftaran={pendaftaran} />}
      {mainTab === "jadwal_ppkt" && <TabJadwalPPKT kelas={kelas} instruktur={instruktur} />}
      {mainTab === "jadwal_privat" && <TabJadwalPrivat />}
      {mainTab === "absensi_remedial" && <TabAbsensiRemedial ppktPeserta={ppktPeserta} />}
    </>
  );
}