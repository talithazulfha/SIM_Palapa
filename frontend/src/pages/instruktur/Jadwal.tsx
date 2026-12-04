import { useEffect, useState } from "react";
import { akunApi, instrukturApi, pertemuanApi, jadwalApi } from "../../lib/api";
import { formatDateTime } from "../../lib/auth";
import { useToast } from "../../components/ui/Toast";

const HARI_LIST = [
  { v: "senin", label: "Senin" },
  { v: "selasa", label: "Selasa" },
  { v: "rabu", label: "Rabu" },
  { v: "kamis", label: "Kamis" },
  { v: "jumat", label: "Jumat" },
  { v: "sabtu", label: "Sabtu" },
  { v: "minggu", label: "Minggu" },
];

function tambah90Menit(jam: string): string {
  if (!jam) return "";
  const [h, m] = jam.split(":").map(Number);
  const total = h * 60 + m + 90;
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function KetersediaanPanel() {
  const { showToast } = useToast();
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ hari: "senin", jam_mulai: "", jam_selesai: "", kuota: "6" });
  const [formError, setFormError] = useState("");

  async function load() {
    setLoading(true);
    try {
      setList(await jadwalApi.jadwalSaya());
    } catch {
      setList([]);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.jam_mulai || !form.jam_selesai) return setFormError("Jam mulai & selesai wajib diisi");
    if (form.jam_mulai >= form.jam_selesai) return setFormError("Jam mulai harus lebih awal dari jam selesai");
    const [h1, m1] = form.jam_mulai.split(":").map(Number);
    const [h2, m2] = form.jam_selesai.split(":").map(Number);
    const durasiMenit = h2 * 60 + m2 - (h1 * 60 + m1);
    if (durasiMenit !== 90) {
      return setFormError(`Durasi 1 sesi privat harus tepat 1.5 jam (90 menit). Jam yang kamu masukkan berdurasi ${(durasiMenit / 60).toFixed(1)} jam.`);
    }

    setSaving(true);
    setFormError("");
    try {
      await jadwalApi.tambahJadwal({
        hari: form.hari,
        jam_mulai: form.jam_mulai,
        jam_selesai: form.jam_selesai,
        kuota: form.kuota ? +form.kuota : undefined,
      });
      showToast("Jadwal ketersediaan ditambahkan");
      setShowForm(false);
      setForm({ hari: "senin", jam_mulai: "", jam_selesai: "", kuota: "6" });
      load();
    } catch (e: any) {
      setFormError(e.message || "Gagal menyimpan jadwal");
    } finally {
      setSaving(false);
    }
  }

  async function toggleAktif(j: any) {
    try {
      await jadwalApi.updateJadwal(j.id_jadwal, { aktif: !j.aktif });
      showToast(j.aktif ? "Jadwal dinonaktifkan" : "Jadwal diaktifkan kembali");
      load();
    } catch (e: any) {
      showToast(e.message || "Gagal mengubah jadwal", "error");
    }
  }

  const hariLabel = (v: string) => HARI_LIST.find((h) => h.v === v)?.label || v;

  return (
    <div className="card" style={{ marginBottom: "16px" }}>
      <div className="card-header">
        <span className="card-title">Ketersediaan Mengajar (Privat)</span>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>
          + Tambah Jadwal
        </button>
      </div>
      <p style={{ fontSize: ".78rem", color: "var(--text3)", margin: "0 16px 12px" }}>
        Tambahkan hari & jam kamu tersedia mengajar privat. Peserta privat akan memilih dari jadwal yang kamu buat di sini. Maksimal 6 peserta per jadwal (bisa ditambah oleh admin bila diperlukan).
      </p>

      {loading ? (
        <div className="loading">
          <div className="spinner" />
        </div>
      ) : list.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🗓️</div>
          <div className="empty-text">Belum ada jadwal ketersediaan</div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Hari</th>
                <th>Jam</th>
                <th>Kuota</th>
                <th>Peserta Terdaftar</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.map((j: any) => (
                <tr key={j.id_jadwal} style={{ opacity: j.aktif ? 1 : 0.5 }}>
                  <td style={{ fontWeight: 500 }}>{hariLabel(j.hari)}</td>
                  <td>
                    {j.jam_mulai} – {j.jam_selesai}
                  </td>
                  <td>
                    {j.peserta_terdaftar?.length ?? 0}/{j.kuota}
                  </td>
                  <td style={{ fontSize: ".8rem" }}>{j.peserta_terdaftar?.length ? j.peserta_terdaftar.map((p: any) => p.nama).join(", ") : <span style={{ color: "var(--text3)" }}>— belum ada peserta —</span>}</td>
                  <td>
                    <span className={`badge ${j.aktif ? "badge-green" : "badge-gray"}`}>{j.aktif ? "Aktif" : "Nonaktif"}</span>
                  </td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => toggleAktif(j)}>
                      {j.aktif ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="modal-backdrop" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Tambah Jadwal Ketersediaan</span>
              <button className="btn-icon" onClick={() => setShowForm(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                {formError && (
                  <div className="alert alert-error" style={{ marginBottom: "12px" }}>
                    {formError}
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Hari</label>
                  <select className="form-control" value={form.hari} onChange={(e) => setForm((f) => ({ ...f, hari: e.target.value }))}>
                    {HARI_LIST.map((h) => (
                      <option key={h.v} value={h.v}>
                        {h.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: "flex", gap: "10px" }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">Jam Mulai</label>
                    <input className="form-control" type="time" value={form.jam_mulai} onChange={(e) => setForm((f) => ({ ...f, jam_mulai: e.target.value, jam_selesai: tambah90Menit(e.target.value) }))} />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">Jam Selesai (otomatis)</label>
                    <input className="form-control" type="time" value={form.jam_selesai} readOnly disabled />
                  </div>
                </div>
                <div style={{ fontSize: ".74rem", color: "var(--text3)", marginTop: "-8px", marginBottom: "10px" }}>Setiap sesi privat berdurasi tetap 1.5 jam (90 menit), jadi jam selesai otomatis mengikuti jam mulai.</div>
                <div className="form-group">
                  <label className="form-label">Kuota Peserta</label>
                  <input className="form-control" type="number" min={1} value={form.kuota} onChange={(e) => setForm((f) => ({ ...f, kuota: e.target.value }))} />
                  <div style={{ fontSize: ".74rem", color: "var(--text3)", marginTop: "4px" }}>Default 6 peserta per jadwal</div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function InstrukturJadwalPage() {
  const [jadwal, setJadwal] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadJadwal() {
      try {
        // const prof = await akunApi.profile();
        // const myInstrukturId = prof.instruktur?.id_instruktur;
        // if (!myInstrukturId) return;

        // 1. Get PPKT schedules
        const kelasDiampu = await instrukturApi.getKelasSaya();
        const ppktKelasIds = kelasDiampu.filter((m: any) => m.kelas?.jenis_program === "ppkt" && m.is_aktif).map((m: any) => m.kelas.id_kelas);

        const ppktPertemuanPromises = ppktKelasIds.map((id: number) => pertemuanApi.getPertemuanPPKT(id).catch(() => []));
        const ppktPertemuanArrays = await Promise.all(ppktPertemuanPromises);
        const myPpktPertemuan = ppktPertemuanArrays.flat().filter(Boolean);

        // 2. Get Privat schedules
        const pesertaPrivatRaw = await instrukturApi.getPesertaPrivatSaya();
        const pendaftaranPrivatIds = pesertaPrivatRaw.map((p: any) => p.pendaftaran?.id_pendaftaran).filter(Boolean);

        const privatPertemuanPromises = pendaftaranPrivatIds.map((id: number) => pertemuanApi.getPertemuanPrivat(id).catch(() => []));
        const privatPertemuanArrays = await Promise.all(privatPertemuanPromises);
        const myPrivatPertemuan = privatPertemuanArrays.flat().filter(Boolean);

        // 3. Combine and sort
        const allMyPertemuan = [...myPpktPertemuan, ...myPrivatPertemuan];
        allMyPertemuan.sort((a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime());

        setJadwal(allMyPertemuan);
      } catch (e) {
        console.error("Gagal memuat jadwal:", e);
        setJadwal([]);
      } finally {
        setLoading(false);
      }
    }
    loadJadwal();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  const now = new Date().getTime();

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Jadwal Saya</h1>
          <p className="page-sub">Daftar jadwal mengajar Anda untuk program PPKT dan Privat.</p>
        </div>
      </div>

      <KetersediaanPanel />

      <div className="card">
        <div className="card-header">
          <span className="card-title">Semua Jadwal ({jadwal.length})</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Program</th>
                <th>Kelas / Peserta</th>
                <th>Pertemuan Ke-</th>
                <th>Tanggal & Waktu</th>
              </tr>
            </thead>
            <tbody>
              {jadwal.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", color: "var(--text3)" }}>
                    Anda belum memiliki jadwal mengajar.
                  </td>
                </tr>
              ) : (
                jadwal.map((pt: any) => {
                  const isPast = new Date(pt.tanggal).getTime() < now;
                  return (
                    <tr key={pt.id_pertemuan} style={{ opacity: isPast ? 0.6 : 1 }}>
                      <td>
                        <span className={`badge ${pt.pendaftaran ? "badge-purple" : "badge-blue"}`}>{pt.pendaftaran ? "PRIVAT" : "PPKT (Kelas)"}</span>
                      </td>
                      <td style={{ fontWeight: 500 }}>{pt.pendaftaran ? pt.pendaftaran.peserta.akun.nama : pt.kelas?.nama}</td>
                      <td>
                        <span className="badge badge-gray">
                          {isPast ? "✓ " : ""}Ke-{pt.pertemuan_ke}
                        </span>
                      </td>
                      <td style={{ fontSize: ".82rem", fontWeight: isPast ? 400 : 700, color: isPast ? "inherit" : "var(--blue)" }}>{formatDateTime(pt.tanggal)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
