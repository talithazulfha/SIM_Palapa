import { useEffect, useState } from "react";
import { kelasApi } from "../../lib/api";
import { useToast } from "../../components/ui/Toast";

export default function AdminKelasPage() {
  const { showToast } = useToast();
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingKelas, setEditingKelas] = useState<any>(null);
  const [form, setForm] = useState({ nama: "", jenis_program: "ppkt", jumlah_pertemuan: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterProgram, setFilterProgram] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  async function load() {
    try {
      setList(await kelasApi.findAll());
    } catch (e: any) {
      showToast(e.message, "error");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditingKelas(null);
    setForm({ nama: "", jenis_program: "ppkt", jumlah_pertemuan: "" });
    setError("");
    setShowModal(true);
  }

  function openEdit(m: any) {
    setEditingKelas(m);
    setForm({ nama: m.nama, jenis_program: m.jenis_program, jumlah_pertemuan: m.jumlah_pertemuan || "" });
    setError("");
    setShowModal(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const dataToSave: any = {
        nama: form.nama,
        jenis_program: form.jenis_program,
        jumlah_pertemuan: form.jenis_program === "ppkt" ? (form.jumlah_pertemuan ? Number(form.jumlah_pertemuan) : null) : null,
      };

      if (editingKelas) {
        await kelasApi.update(editingKelas.id_kelas, dataToSave);
        showToast("Kelas berhasil diperbarui");
      } else {
        await kelasApi.create(dataToSave);
        showToast("Kelas berhasil ditambahkan");
      }
      setShowModal(false);
      load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleHapus(m: any) {
    if (!confirm(`Hapus kelas "${m.nama}"? Aksi ini tidak bisa dibatalkan.`)) return;
    try {
      await kelasApi.delete(m.id_kelas);
      showToast("Kelas berhasil dihapus");
      load();
    } catch (e: any) {
      showToast(e.message, "error");
    }
  }

  const PROG_BADGE: Record<string, string> = { ppkt: "badge-blue", privat: "badge-purple" };

  const ppktKelass = list.filter((m) => m.jenis_program === "ppkt");
  const totalPertemuan = ppktKelass.reduce((sum, m) => sum + (Number(m.jumlah_pertemuan) || 0), 0);

  const filtered = list.filter((m) => {
    const cocokSearch = m.nama?.toLowerCase().includes(search.toLowerCase());
    const cocokProgram = filterProgram ? m.jenis_program === filterProgram : true;
    const cocokStatus = filterStatus ? (filterStatus === "aktif" ? m.aktif : !m.aktif) : true;
    return cocokSearch && cocokProgram && cocokStatus;
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Kelas</h1>
          <p className="page-sub">Kelola kelas dan komponen nilai</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          + Tambah Kelas
        </button>
      </div>

      <div style={{ display: "flex", gap: "10px", marginBottom: "16px", flexWrap: "wrap", alignItems: "center" }}>
        <input
          className="form-input"
          style={{ maxWidth: "220px" }}
          placeholder="Cari nama kelas..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="form-select" style={{ width: "auto" }} value={filterProgram} onChange={(e) => setFilterProgram(e.target.value)}>
          <option value="">Semua Program</option>
          <option value="ppkt">PPKT</option>
          <option value="privat">Privat</option>
        </select>
        <select className="form-select" style={{ width: "auto" }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">Semua Status</option>
          <option value="aktif">Aktif</option>
          <option value="nonaktif">Nonaktif</option>
        </select>
        <span style={{ fontSize: ".8rem", color: "var(--text3)" }}>{filtered.length} data</span>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Daftar Kelas ({list.length})</span>
        </div>
        {loading ? (
          <div className="loading">
            <div className="spinner" />
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nama Kelas</th>
                  <th>Program</th>
                  <th>Jml. Pertemuan</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", color: "var(--text3)", padding: "32px" }}>
                      {list.length === 0 ? "Belum ada kelas" : "Tidak ada kelas yang cocok dengan filter"}
                    </td>
                  </tr>
                ) : (
                  filtered.map((m: any, i) => (
                    <tr key={m.id_kelas}>
                      <td style={{ color: "var(--text3)" }}>{i + 1}</td>
                      <td style={{ fontWeight: 500 }}>{m.nama}</td>
                      <td>
                        <span className={`badge ${PROG_BADGE[m.jenis_program] || "badge-gray"}`}>{m.jenis_program?.toUpperCase()}</span>
                      </td>
                      <td style={{ textAlign: "center", fontWeight: 600 }}>{m.jenis_program === "ppkt" ? m.jumlah_pertemuan || "—" : <span style={{ color: "var(--text3)" }}>N/A</span>}</td>
                      <td>
                        <span className={`badge ${m.aktif ? "badge-green" : "badge-red"}`}>{m.aktif ? "Aktif" : "Nonaktif"}</span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => openEdit(m)}>
                            Edit
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleHapus(m)}>
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editingKelas ? "Edit Kelas" : "Tambah Kelas"}</span>
              <button className="btn-icon" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                {error && <div className="alert alert-error">{error}</div>}
                <div className="form-group">
                  <label className="form-label">Nama Kelas *</label>
                  <input className="form-input" required value={form.nama} onChange={(e) => setForm((f) => ({ ...f, nama: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Jenis Program *</label>
                  <select className="form-select" value={form.jenis_program} onChange={(e) => setForm((f) => ({ ...f, jenis_program: e.target.value }))}>
                    <option value="ppkt">PPKT</option>
                    <option value="privat">Privat</option>
                  </select>
                </div>
                <div className="form-group" style={{ display: form.jenis_program === "ppkt" ? "block" : "none" }}>
                  <label className="form-label">Jumlah Pertemuan</label>
                  <input type="number" className="form-input" value={form.jumlah_pertemuan} onChange={(e) => setForm((f) => ({ ...f, jumlah_pertemuan: e.target.value }))} placeholder="Contoh: 24" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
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
    </>
  );
}