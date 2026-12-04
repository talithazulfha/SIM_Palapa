import { useEffect, useState, useCallback } from "react";
import { printKwitansi } from "../../lib/printKwitansi";
import { pembayaranApi, pendaftaranApi, tarifApi } from "../../lib/api";
import { formatRupiah, formatDate, STATUS_LABEL, STATUS_COLOR } from "../../lib/auth";
import { useToast } from "../../components/ui/Toast";

const JENIS_LABEL: Record<string, string> = {
  pendaftaran: "Biaya Pendaftaran",
  gedung: "Uang Gedung",
  bulanan: "Biaya Bulanan",
  biaya_kursus: "Biaya Kursus",
};

export default function AdminPembayaranPage() {
  const { showToast } = useToast();
  const [pendaftaran, setPendaftaran]           = useState<any[]>([]);
  const [selectedPend, setSelectedPend]         = useState<number>(0);
  const [riwayat, setRiwayat]                   = useState<any[]>([]);
  const [statusPembayaran, setStatusPembayaran] = useState<any>(null);
  const [loading, setLoading]                   = useState(false);
  const [showModal, setShowModal]               = useState(false);
  const [form, setForm]   = useState({ jenis: "pendaftaran", nominal: 0, bulan_tagihan: "", catatan: "" });
  const [lupaToken, setLupaToken] = useState(false);
  const [buktiUrl, setBuktiUrl]   = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState("");
  const [tarifList, setTarifList] = useState<any[]>([]);

  const [search, setSearch]               = useState("");
  const [filterProgram, setFilterProgram] = useState("");
  const [filterStatus, setFilterStatus]   = useState("");

  useEffect(() => {
    pendaftaranApi.findAll().then(setPendaftaran).catch(console.error);
    tarifApi.findAll().then(setTarifList).catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedPend) return;
    const prog = pendaftaran.find(p => p.id_pendaftaran === selectedPend)?.program;
    if (!prog || !form.jenis) return;
    const tarif = tarifList.find(
      t => t.program === prog && t.jenis === form.jenis && t.aktif !== false
    );
    if (tarif) {
      setForm(f => ({ ...f, nominal: tarif.nominal }));
    }
  }, [form.jenis, selectedPend, tarifList, pendaftaran]);

  const reloadRiwayat = useCallback(async (id: number) => {
    try {
      const [r, s] = await Promise.all([
        pembayaranApi.riwayat(id),
        pembayaranApi.statusPembayaran(id),
      ]);
      setRiwayat(r);
      setStatusPembayaran(s);
    } catch {
      setRiwayat([]);
      setStatusPembayaran(null);
    }
  }, []);

  async function loadRiwayat(id: number) {
    if (selectedPend === id) {
      setSelectedPend(0); setRiwayat([]); setStatusPembayaran(null); return;
    }
    setSelectedPend(id); setLoading(true);
    try { await reloadRiwayat(id); }
    finally { setLoading(false); }
  }

  async function handleInput(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setError("");
    try {
      const payload: any = { ...form, pendaftaran_id: selectedPend };
      if (form.jenis === "pendaftaran" && lupaToken && buktiUrl.trim()) {
        payload.bukti_url = buktiUrl.trim();
      }
      await pembayaranApi.input(payload);
      showToast("Pembayaran berhasil diinput");
      setShowModal(false);
      setForm({ jenis: "pendaftaran", nominal: 0, bulan_tagihan: "", catatan: "" });
      setLupaToken(false);
      setBuktiUrl("");
      await reloadRiwayat(selectedPend);
    } catch (e: any) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function handleApprove(id: number) {
    try {
      const result = await pembayaranApi.approve(id);
      const msg = result.aktivasi
        ? `Pembayaran disetujui! Akun: ${result.aktivasi.username} / ${result.aktivasi.password_default}`
        : "Pembayaran disetujui";
      showToast(msg);
      await reloadRiwayat(selectedPend);
    } catch (e: any) { showToast(e.message, "error"); }
  }

  async function handleTolak(id: number) {
    const catatan = prompt("Masukkan alasan penolakan:");
    if (catatan === null) return;
    try {
      await pembayaranApi.tolak(id, catatan);
      showToast("Pembayaran ditolak");
      await reloadRiwayat(selectedPend);
    } catch (e: any) { showToast(e.message, "error"); }
  }

  const selectedInfo = pendaftaran.find(p => p.id_pendaftaran === selectedPend);

  function getJenisOptions() {
    const prog = selectedInfo?.program;
    if (prog === "ppkt")   return [{ value: "pendaftaran", label: "Biaya Pendaftaran" }, { value: "gedung", label: "Uang Gedung" }];
    if (prog === "privat") return [{ value: "pendaftaran", label: "Biaya Pendaftaran" }];
    return [{ value: "pendaftaran", label: "Biaya Pendaftaran" }, { value: "gedung", label: "Uang Gedung" }];
  }

  function getTarifHint(jenis: string) {
    const prog = selectedInfo?.program;
    if (!prog) return null;
    const tarif = tarifList.find(t => t.program === prog && t.jenis === jenis && t.aktif !== false);
    return tarif ? tarif.nominal : null;
  }

  const filteredPendaftaran = pendaftaran
    .filter((p: any) => {
      const q = search.toLowerCase();
      const cocokSearch   = !q || p.peserta?.akun?.nama?.toLowerCase().includes(q) || p.peserta?.akun?.no_hp?.includes(q) || p.nomor_identitas?.toLowerCase().includes(q);
      const cocokProgram  = filterProgram ? p.program === filterProgram : true;
      const cocokStatus   = filterStatus  ? p.status  === filterStatus  : true;
      return cocokSearch && cocokProgram && cocokStatus;
    })
    .sort((a: any, b: any) => (a.peserta?.akun?.nama || "").localeCompare(b.peserta?.akun?.nama || "", "id", { sensitivity: "base" }));

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pembayaran</h1>
          <p className="page-sub">Kelola pembayaran peserta</p>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", marginBottom: "16px", flexWrap: "wrap", alignItems: "center" }}>
        <input className="form-input" style={{ maxWidth: "220px" }} placeholder="Cari nama / No. Identitas..." value={search} onChange={e => setSearch(e.target.value)} />
        <select className="form-select" style={{ width: "auto" }} value={filterProgram} onChange={e => setFilterProgram(e.target.value)}>
          <option value="">Semua Program</option>
          <option value="ppkt">PPKT</option>
          <option value="privat">Privat</option>
        </select>
        <select className="form-select" style={{ width: "auto" }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">Semua Status</option>
          <option value="menunggu_pembayaran">Menunggu Pembayaran</option>
          <option value="aktif">Aktif</option>
          <option value="selesai">Selesai</option>
          <option value="batal">Batal</option>
        </select>
        <span style={{ fontSize: ".8rem", color: "var(--text3)" }}>{filteredPendaftaran.length} data</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: "20px", alignItems: "start" }}>

        <div className="card">
          <div className="card-header"><span className="card-title">Pilih Peserta</span></div>
          <div style={{ maxHeight: "600px", overflowY: "auto" }}>
            {filteredPendaftaran.length === 0 ? (
              <div className="empty" style={{ padding: "24px" }}>
                <div className="empty-text">{pendaftaran.length === 0 ? "Belum ada data" : "Tidak ada yang cocok"}</div>
              </div>
            ) : filteredPendaftaran.map((p: any) => (
              <div key={p.id_pendaftaran} onClick={() => loadRiwayat(p.id_pendaftaran)}
                style={{
                  padding: "10px 14px", borderBottom: "1px solid var(--border)", cursor: "pointer",
                  background: selectedPend === p.id_pendaftaran ? "var(--blue-lt)" : "",
                  transition: "background .1s",
                }}>
                <div style={{ fontWeight: 500, fontSize: ".84rem", display: "flex", alignItems: "center", gap: "6px" }}>
                  {p.peserta?.akun?.nama}
                  {selectedPend === p.id_pendaftaran && (
                    <span style={{ fontSize: ".65rem", color: "var(--blue)", fontWeight: 700 }}>● aktif</span>
                  )}
                </div>
                <div style={{ fontSize: ".72rem", color: "var(--text3)", marginTop: "2px" }}>{p.peserta?.akun?.no_hp || "—"}</div>
                <div style={{ display: "flex", gap: "4px", marginTop: "4px" }}>
                  <span className={`badge ${p.program === "ppkt" ? "badge-blue" : "badge-purple"}`} style={{ fontSize: ".62rem" }}>{p.program?.toUpperCase()}</span>
                  <span className={`badge ${STATUS_COLOR[p.status] || "badge-gray"}`} style={{ fontSize: ".62rem" }}>{STATUS_LABEL[p.status] || p.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header" style={{ justifyContent: "space-between" }}>
            <span className="card-title">
              Riwayat Pembayaran{selectedInfo ? ` — ${selectedInfo.peserta?.akun?.nama}` : ""}
            </span>
            {selectedPend > 0 && (
              <button className="btn btn-primary btn-sm" onClick={() => {
                setError("");
                const defaultJenis = getJenisOptions()[0].value;
                const tarifHint = getTarifHint(defaultJenis);
                setForm({ jenis: defaultJenis, nominal: tarifHint ?? 0, bulan_tagihan: "", catatan: "" });
                setShowModal(true);
              }}>+ Input Pembayaran</button>
            )}
          </div>

          {selectedPend > 0 && statusPembayaran && (
            <div style={{ padding: "10px 16px", borderBottom: "1px solid var(--border)", display: "flex", gap: "6px", flexWrap: "wrap" }}>
              <span className={`badge ${statusPembayaran.sudah_bayar_pendaftaran ? "badge-green" : "badge-red"}`}>
                {statusPembayaran.sudah_bayar_pendaftaran ? "✓ Pendaftaran Lunas" : "⚠ Belum Bayar Pendaftaran"}
              </span>
              {selectedInfo?.program === "privat" && (
                <span className={`badge ${statusPembayaran.sudah_bayar_kursus ? "badge-green" : "badge-amber"}`}>
                  {statusPembayaran.sudah_bayar_kursus ? "✓ Kursus Lunas" : "⚠ Belum Bayar Uang Kursus"}
                </span>
              )}
              {selectedInfo?.program === "ppkt" && (
                <span className={`badge ${statusPembayaran.sudah_bayar_bulan_ini ? "badge-green" : "badge-amber"}`}>
                  {statusPembayaran.sudah_bayar_bulan_ini
                    ? `✓ Bulan Ini (${statusPembayaran.bulan_ini}) Lunas`
                    : `⚠ Belum Bayar Bulan Ini (${statusPembayaran.bulan_ini})`}
                </span>
              )}
            </div>
          )}

          {!selectedPend ? (
            <div className="empty"><div className="empty-icon">💳</div><div className="empty-text">Klik nama peserta di kiri untuk melihat riwayat</div></div>
          ) : loading ? (
            <div className="loading"><div className="spinner" /></div>
          ) : riwayat.length === 0 ? (
            <div className="empty"><div className="empty-icon">📭</div><div className="empty-text">Belum ada riwayat pembayaran</div></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>No. Kwitansi</th><th>Jenis</th><th>Nominal</th><th>Bulan</th><th>Status</th><th>Tanggal</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {riwayat.map((r: any) => (
                    <tr key={r.id_pembayaran}>
                      <td style={{ fontSize: ".76rem", fontWeight: 600, fontFamily: "monospace" }}>{r.nomor_kwitansi || "—"}</td>
                      <td>{JENIS_LABEL[r.jenis] || r.jenis}</td>
                      <td style={{ fontWeight: 600 }}>{formatRupiah(r.nominal)}</td>
                      <td style={{ fontSize: ".78rem", color: "var(--text3)" }}>{r.bulan_tagihan || "—"}</td>
                      <td><span className={`badge ${STATUS_COLOR[r.status] || "badge-gray"}`}>{STATUS_LABEL[r.status] || r.status}</span></td>
                      <td style={{ fontSize: ".76rem", color: "var(--text3)" }}>{formatDate(r.tanggal_input)}</td>
                      <td>
                        <div style={{ display: "flex", gap: "4px" }}>
                          {r.status === "menunggu" && (r.jenis === "pendaftaran" || r.jenis === "gedung") && (
                            <>
                              <button className="btn btn-success btn-sm" onClick={() => handleApprove(r.id_pembayaran)} title="Setujui">✓</button>
                              <button className="btn btn-danger btn-sm"  onClick={() => handleTolak(r.id_pembayaran)}   title="Tolak">✗</button>
                            </>
                          )}
                          {r.status === "menunggu" && r.jenis !== "pendaftaran" && r.jenis !== "gedung" && (
                            <span style={{ fontSize: ".7rem", color: "var(--text3)" }}>Menunggu QRIS</span>
                          )}
                          {r.status === "approved" && r.nomor_kwitansi && (
                            <button className="btn btn-secondary btn-sm" onClick={() => printKwitansi(r, selectedInfo?.peserta?.akun?.nama || "—", selectedInfo?.program)} title="Cetak Kwitansi">🖨</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">
                Input Pembayaran — {selectedInfo?.peserta?.akun?.nama}
              </span>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleInput}>
              <div className="modal-body">
                {error && <div className="alert alert-error">{error}</div>}
                {statusPembayaran && !statusPembayaran.sudah_bayar_pendaftaran && (
                  <div className="alert alert-amber" style={{ fontSize: ".78rem" }}>
                    ⚠ Pembayaran pendaftaran harus dilakukan terlebih dahulu.
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Jenis Pembayaran *</label>
                  <select className="form-select" required value={form.jenis}
                    onChange={e => setForm(f => ({ ...f, jenis: e.target.value }))}>
                    {getJenisOptions().map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Nominal (Rp) *</span>
                    {getTarifHint(form.jenis) && (
                      <span style={{ fontSize: ".75rem", color: "var(--text3)", fontWeight: 400 }}>
                        Tarif: {formatRupiah(getTarifHint(form.jenis)!)}
                      </span>
                    )}
                  </label>
                  <input type="number" className="form-input" required min={0} value={form.nominal}
                    onChange={e => setForm(f => ({ ...f, nominal: +e.target.value }))} />
                  {getTarifHint(form.jenis) && form.nominal !== getTarifHint(form.jenis) && (
                    <div style={{ fontSize: ".74rem", color: "var(--orange, #d97706)", marginTop: "4px" }}>
                      ⚠ Nominal berbeda dari tarif yang ditetapkan ({formatRupiah(getTarifHint(form.jenis)!)})
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Catatan</label>
                  <textarea className="form-textarea" value={form.catatan}
                    onChange={e => setForm(f => ({ ...f, catatan: e.target.value }))} />
                </div>

                {form.jenis === "pendaftaran" && (
                  <div className="form-group" style={{ border: "1px dashed var(--border)", borderRadius: "8px", padding: "10px 12px" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: ".84rem", cursor: "pointer" }}>
                      <input type="checkbox" checked={lupaToken} onChange={e => { setLupaToken(e.target.checked); if (!e.target.checked) setBuktiUrl(""); }} />
                      Peserta lupa/kehilangan token pembayaran
                    </label>
                    {lupaToken && (
                      <div style={{ marginTop: "8px" }}>
                        <label className="form-label" style={{ fontSize: ".78rem" }}>Link Bukti Transfer (opsional, buat arsip)</label>
                        <input type="url" className="form-input" placeholder="https://..." value={buktiUrl} onChange={e => setBuktiUrl(e.target.value)} />
                        <div style={{ fontSize: ".74rem", color: "var(--text3)", marginTop: "3px" }}>
                          Hanya berlaku untuk pembayaran pendaftaran. Pembayaran tetap harus di-approve manual seperti biasa.
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); setLupaToken(false); setBuktiUrl(""); }}>Batal</button>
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