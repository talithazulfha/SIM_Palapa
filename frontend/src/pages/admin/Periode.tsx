import { useEffect, useState } from "react";
import { periodeApi } from "../../lib/api";

export default function AdminPeriodePage() {
  const [periodes, setPeriodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [filterProgram, setFilterProgram] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const [formData, setFormData] = useState({
    nama_periode: "",
    program: "ppkt",
    tanggal_buka: "",
    tanggal_tutup: "",
    bulan_mulai_tagihan: "",
    aktif: false,
  });

  async function loadData() {
    try {
      setLoading(true);
      const data = await periodeApi.findAll();
      setPeriodes(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      alert("Gagal memuat data periode");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // lock scroll & allow ESC to close while modal terbuka
  useEffect(() => {
    if (!showForm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowForm(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [showForm]);

  function handleOpenForm(p?: any) {
    if (p) {
      setEditingId(p.id_periode);
      setFormData({
        nama_periode: p.nama_periode,
        program: p.program,
        tanggal_buka: p.tanggal_buka,
        tanggal_tutup: p.tanggal_tutup,
        bulan_mulai_tagihan: p.bulan_mulai_tagihan,
        aktif: p.aktif,
      });
    } else {
      setEditingId(null);
      setFormData({
        nama_periode: "",
        program: "ppkt",
        tanggal_buka: "",
        tanggal_tutup: "",
        bulan_mulai_tagihan: "",
        aktif: false,
      });
    }
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingId) {
        await periodeApi.update(editingId, formData);
        alert("Periode berhasil diupdate!");
      } else {
        await periodeApi.create(formData);
        alert("Periode berhasil ditambahkan!");
      }
      setShowForm(false);
      loadData();
    } catch (error: any) {
      alert("Gagal menyimpan: " + error.message);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Yakin ingin menghapus periode ini?")) return;
    try {
      await periodeApi.remove(id);
      loadData();
    } catch (error: any) {
      alert("Gagal menghapus: " + error.message);
    }
  }

  async function handleToggleAktif(id: number, currentStatus: boolean) {
    try {
      await periodeApi.update(id, { aktif: !currentStatus });
      loadData();
    } catch (error: any) {
      alert("Gagal update status: " + error.message);
    }
  }

  if (loading)
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );

  return (
    <>
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 className="page-title">Manajemen Periode Pendaftaran</h1>
          <p className="page-sub">Atur jadwal buka/tutup pendaftaran khusus program PPKT</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenForm()}>
          + Tambah Periode
        </button>
      </div>

      <div className="card">
        <div style={{ padding: "16px 16px 0", display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <input
            type="text" placeholder="Cari nama periode..."
            className="form-input" value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: "280px" }}
          />
          <select className="form-select" style={{ maxWidth: "180px" }} value={filterProgram} onChange={(e) => setFilterProgram(e.target.value)}>
            <option value="">Semua Program</option>
            <option value="ppkt">PPKT</option>
            <option value="privat">Privat</option>
          </select>
          <select className="form-select" style={{ maxWidth: "160px" }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">Semua Status</option>
            <option value="aktif">Aktif</option>
            <option value="tutup">Tutup</option>
          </select>
        </div>
        <div className="table-wrap" style={{ padding: "16px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid var(--border)" }}>
                <th style={{ padding: "12px 8px" }}>Nama Periode</th>
                <th>Jadwal Buka - Tutup</th>
                <th>Mulai Tagihan</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {periodes
                .filter((p) => p.nama_periode?.toLowerCase().includes(search.toLowerCase()))
                .filter((p) => !filterProgram || p.program === filterProgram)
                .filter((p) => !filterStatus || (filterStatus === "aktif" ? p.aktif : !p.aktif))
                .map((p) => (
                <tr key={p.id_periode} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "12px 8px", fontWeight: 500 }}>{p.nama_periode}</td>
                  <td style={{ fontSize: "0.9rem", color: "var(--text2)" }}>
                    {p.tanggal_buka} <br /> s/d {p.tanggal_tutup}
                  </td>
                  <td>{p.bulan_mulai_tagihan}</td>
                  <td>
                    <button onClick={() => handleToggleAktif(p.id_periode, p.aktif)} className={`badge ${p.aktif ? "badge-green" : "badge-gray"}`} style={{ border: "none", cursor: "pointer" }}>
                      {p.aktif ? "● Aktif" : "Tutup"}
                    </button>
                  </td>
                  <td style={{ textAlign: "right", display: "flex", gap: "8px", justifyContent: "flex-end", marginTop: "8px" }}>
                    <button className="btn btn-sm" onClick={() => handleOpenForm(p)}>
                      Edit
                    </button>
                    <button className="btn btn-sm" style={{ background: "#fee2e2", color: "#dc2626" }} onClick={() => handleDelete(p.id_periode)}>
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div
          onClick={() => setShowForm(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 35, 0.55)",
            backdropFilter: "blur(2px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 1000,
          }}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "560px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 50px rgba(0,0,0,.3)",
            }}
          >
            <div className="card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="card-title">{editingId ? "Edit Periode" : "Tambah Periode Baru"}</span>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Tutup"
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--text3)",
                  display: "flex",
                  alignItems: "center",
                  padding: "4px",
                }}
              >
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit} style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: 600 }}>Nama Periode</label>
                  <input className="form-input" required value={formData.nama_periode} onChange={(e) => setFormData({ ...formData, nama_periode: e.target.value })} placeholder="Cth: Gelombang 1 - 2024" />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: 600 }}>Tanggal Buka</label>
                  <input type="date" className="form-input" required value={formData.tanggal_buka} onChange={(e) => setFormData({ ...formData, tanggal_buka: e.target.value })} />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: 600 }}>Tanggal Tutup</label>
                  <input type="date" className="form-input" required value={formData.tanggal_tutup} onChange={(e) => setFormData({ ...formData, tanggal_tutup: e.target.value })} />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: 600 }}>Bulan Tagihan Pertama</label>
                  <input type="month" className="form-input" required value={formData.bulan_mulai_tagihan} onChange={(e) => setFormData({ ...formData, bulan_mulai_tagihan: e.target.value })} />
                  <span style={{ fontSize: "0.8rem", color: "var(--text3)" }}>Format: YYYY-MM (Kapan bayar bulanan dimulai)</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", marginTop: "30px" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontWeight: 600 }}>
                    <input type="checkbox" checked={formData.aktif} onChange={(e) => setFormData({ ...formData, aktif: e.target.checked })} style={{ width: "18px", height: "18px" }} />
                    Status Periode Aktif
                  </label>
                </div>
              </div>
              <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "8px" }}>
                <button type="button" className="btn" onClick={() => setShowForm(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}