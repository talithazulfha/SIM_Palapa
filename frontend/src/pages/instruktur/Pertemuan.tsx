import { useEffect, useState } from "react";
import { pertemuanApi, instrukturApi, akunApi, kelasApi, remedialApi } from "../../lib/api";
import { todayStr } from "../../lib/auth";
import { useToast } from "../../components/ui/Toast";

function fmtDate(d: string | Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(d));
}

function fmtDateOnly(d: string | Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(d));
}

function RemedialPanel() {
  const { showToast } = useToast();
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputting, setInputting] = useState<number | null>(null);

  async function load() {
    setLoading(true);
    try {
      setList(await remedialApi.listSaya());
    } catch {
      setList([]);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function handleInput(penugasan: any) {
    if (!confirm(`Catat kehadiran susulan hari ini untuk ${penugasan.pendaftaran?.peserta?.akun?.nama}?`)) return;
    setInputting(penugasan.id_penugasan);
    try {
      await remedialApi.inputAbsensi(penugasan.pendaftaran.id_pendaftaran, {});
      showToast("Kehadiran susulan berhasil dicatat");
    } catch (e: any) {
      showToast(e.message || "Gagal mencatat kehadiran", "error");
    } finally {
      setInputting(null);
    }
  }

  if (loading) return null;
  if (list.length === 0) return null;

  return (
    <div className="card" style={{ marginBottom: "16px" }}>
      <div className="card-header">
        <span className="card-title">Kehadiran Susulan (Kelas Tambahan) — Ditugaskan Admin</span>
      </div>
      <p style={{ fontSize: ".78rem", color: "var(--text3)", margin: "0 16px 12px" }}>
        Peserta PPKT berikut kekurangan kehadiran dan ditugaskan admin untuk mengikuti kelas tambahan bersama Anda. Catat kehadiran mereka setiap kali selesai mengajar kelas tambahan.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Peserta</th>
              <th>Kelas</th>
              <th>Catatan Admin</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {list.map((r: any) => (
              <tr key={r.id_penugasan}>
                <td style={{ fontWeight: 500 }}>{r.pendaftaran?.peserta?.akun?.nama}</td>
                <td>{r.kelas?.nama}</td>
                <td style={{ fontSize: ".8rem", color: "var(--text3)" }}>{r.catatan || "—"}</td>
                <td>
                  <button className="btn btn-primary btn-sm" disabled={inputting === r.id_penugasan} onClick={() => handleInput(r)}>
                    {inputting === r.id_penugasan ? "..." : "Catat Hadir Hari Ini"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function InstrukturPertemuanPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<"ppkt" | "privat">("ppkt");
  const [instrukturId, setInstrukturId] = useState<number>(0);

  const [kelasPPKT, setKelasPPKT] = useState<any[]>([]);
  const [privatPeserta, setPrivatPeserta] = useState<any[]>([]);
  const [kelasPrivat, setKelasPrivat] = useState<any[]>([]);

  const [selectedId, setSelectedId] = useState<number>(0);
  const [selectedPrivatKelas, setSelectedPrivatKelas] = useState<number>(0);
  const [pertemuanList, setPertemuanList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPT, setLoadingPT] = useState(false);

  const [showAbsensi, setShowAbsensi] = useState<any>(null);
  const [absensiData, setAbsensiData] = useState<any[]>([]);
  const [showBuat, setShowBuat] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formPertemuan, setFormPertemuan] = useState({
    tanggal: todayStr(),
    catatan: "",
    status_kehadiran: "hadir",
  });

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [mk, pesertaPrivatRaw, semuaKelas] = await Promise.all([instrukturApi.getKelasSaya(), instrukturApi.getPesertaPrivatSaya(), kelasApi.findAll()]);

        const mkArr = Array.isArray(mk) ? mk : [];
        const privArr = Array.isArray(pesertaPrivatRaw) ? pesertaPrivatRaw : [];

        const insId: number = mkArr[0]?.id_instruktur || mkArr[0]?.instruktur?.id_instruktur || mkArr[0]?.instruktur?.id || privArr[0]?.instruktur?.id_instruktur || privArr[0]?.id_instruktur || 0;

        console.log("insId:", insId);
        console.log("mkArr[0]:", JSON.stringify(mkArr[0], null, 2));
        console.log("privArr[0]:", JSON.stringify(privArr[0], null, 2));

        setInstrukturId(insId);
        setKelasPPKT(mkArr.filter((im: any) => im.kelas?.jenis_program === "ppkt"));

        const privList = Array.isArray(semuaKelas) ? semuaKelas.filter((m: any) => m.jenis_program === "privat" && m.aktif !== false) : [];
        setKelasPrivat(privList);

        const pesertaList = privArr.map((ip: any) => ip.pendaftaran).filter(Boolean);
        setPrivatPeserta(pesertaList);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function loadPPKT(kelasId: number) {
    setSelectedId(kelasId);
    setLoadingPT(true);
    try {
      setPertemuanList(await pertemuanApi.getPertemuanPPKT(kelasId));
    } catch {
      setPertemuanList([]);
    } finally {
      setLoadingPT(false);
    }
  }

  async function loadPrivat(pendId: number) {
    setSelectedId(pendId);
    setLoadingPT(true);
    try {
      setPertemuanList(await pertemuanApi.getPertemuanPrivat(pendId));
    } catch {
      setPertemuanList([]);
    } finally {
      setLoadingPT(false);
    }
  }

  async function openAbsensi(p: any) {
    setShowAbsensi(p);
    try {
      const data = await pertemuanApi.getAbsensi(p.id_pertemuan);
      setAbsensiData(Array.isArray(data) ? data : []);
    } catch {
      setAbsensiData([]);
    }
  }

  async function handleSaveAbsensi() {
    if (!showAbsensi) return;
    setSaving(true);
    try {
      const updates = absensiData.map((a: any) => ({
        pendaftaran_id: a.pendaftaran?.id_pendaftaran,
        status: a.status,
      }));
      await pertemuanApi.updateAbsensi(showAbsensi.id_pertemuan, updates);
      showToast("Absensi berhasil disimpan");
      setShowAbsensi(null);
    } catch (e: any) {
      showToast(e.message, "error");
    } finally {
      setSaving(false);
    }
  }

  function openBuatPertemuan() {
    setFormPertemuan({ tanggal: todayStr(), catatan: "", status_kehadiran: "hadir" });
    setShowBuat(true);
  }

  async function handleBuatPertemuan() {
    if (!selectedId) {
      showToast("Pilih kelas/peserta terlebih dahulu", "error");
      return;
    }
    if (!instrukturId) {
      showToast("Data instruktur belum termuat, coba refresh halaman", "error");
      return;
    }
    if (!formPertemuan.tanggal) {
      showToast("Tanggal pertemuan wajib diisi", "error");
      return;
    }

    setSaving(true);
    try {
      if (activeTab === "ppkt") {
        await pertemuanApi.buatPPKT({
          kelas_id: selectedId,
          instruktur_id: instrukturId,
          tanggal: formPertemuan.tanggal,
          catatan: formPertemuan.catatan,
        });
        showToast("Pertemuan PPKT berhasil dibuat");
        loadPPKT(selectedId);
      } else {
        const klId = selectedPrivatKelas || (kelasPrivat.length > 0 ? kelasPrivat[0].id_kelas : 0);
        if (!klId) {
          showToast("Tidak ada kelas privat", "error");
          setSaving(false);
          return;
        }
        await pertemuanApi.buatPrivat({
          pendaftaran_id: selectedId,
          instruktur_id: instrukturId,
          kelas_id: klId,
          tanggal: formPertemuan.tanggal,
          catatan: formPertemuan.catatan,
          status_kehadiran: formPertemuan.status_kehadiran,
        });
        showToast("Pertemuan Privat berhasil dibuat");
        loadPrivat(selectedId);
      }
      setShowBuat(false);
    } catch (e: any) {
      showToast(e.message, "error");
    } finally {
      setSaving(false);
    }
  }

  const selectedPPKTItem = kelasPPKT.find((im: any) => im.kelas?.id_kelas === selectedId);
  const selectedPrivatItem = privatPeserta.find((p: any) => p.id_pendaftaran === selectedId);
  const pertemuanBerikutnya = pertemuanList.length + 1;
  const jumlahHadir = pertemuanList.filter((p: any) => (p.status_kehadiran ?? "hadir") === "hadir").length;

  if (loading)
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pertemuan</h1>
          <p className="page-sub">Kelola absensi dan catatan pertemuan</p>
        </div>
        <button className="btn btn-primary" onClick={openBuatPertemuan}>
          + Buat Pertemuan
        </button>
      </div>

      <RemedialPanel />

      <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
        <button
          className={`tab ${activeTab === "ppkt" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("ppkt");
            setPertemuanList([]);
            setSelectedId(0);
          }}
        >
          PPKT ({kelasPPKT.length} kelas)
        </button>
        <button
          className={`tab ${activeTab === "privat" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("privat");
            setPertemuanList([]);
            setSelectedId(0);
          }}
        >
          Privat ({privatPeserta.length} peserta)
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: "20px" }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">{activeTab === "ppkt" ? "Kelas Diampu" : "Peserta Privat Saya"}</span>
          </div>

          {activeTab === "ppkt" && kelasPPKT.length === 0 && <div style={{ padding: "16px", fontSize: ".82rem", color: "var(--text3)", textAlign: "center" }}>Belum ada kelas PPKT yang Anda ampu</div>}
          {activeTab === "privat" && privatPeserta.length === 0 && (
            <div style={{ padding: "16px", fontSize: ".82rem", color: "var(--text3)", textAlign: "center" }}>
              Belum ada peserta Privat.
              <br />
              <span style={{ fontSize: ".74rem" }}>Peserta akan muncul di sini setelah memilih jadwal Anda.</span>
            </div>
          )}

          {activeTab === "ppkt" &&
            kelasPPKT.map((im: any) => {
              const id = im.kelas?.id_kelas;
              return (
                <div
                  key={id}
                  onClick={() => loadPPKT(id)}
                  style={{
                    padding: "10px 16px",
                    borderBottom: "1px solid var(--border)",
                    cursor: "pointer",
                    fontSize: ".84rem",
                    background: selectedId === id ? "var(--blue-lt)" : "",
                  }}
                >
                  <div style={{ fontWeight: 500 }}>{im.kelas?.nama}</div>
                  <div style={{ fontSize: ".72rem", color: "var(--text3)", marginTop: "2px" }}>PPKT</div>
                </div>
              );
            })}

          {activeTab === "privat" &&
            privatPeserta.map((p: any) => (
              <div
                key={p.id_pendaftaran}
                onClick={() => loadPrivat(p.id_pendaftaran)}
                style={{
                  padding: "10px 16px",
                  borderBottom: "1px solid var(--border)",
                  cursor: "pointer",
                  fontSize: ".84rem",
                  background: selectedId === p.id_pendaftaran ? "var(--blue-lt)" : "",
                }}
              >
                <div style={{ fontWeight: 500 }}>{p.peserta?.akun?.nama || "—"}</div>
                <div style={{ fontSize: ".72rem", color: "var(--text3)", marginTop: "2px" }}>
                  {p.peserta?.akun?.no_hp} · {p.nomor_identitas || "ID: " + p.id_pendaftaran}
                </div>
              </div>
            ))}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">
              Daftar Pertemuan
              {activeTab === "ppkt" && selectedPPKTItem && <span style={{ fontWeight: 400, color: "var(--text3)", marginLeft: "8px", fontSize: ".82rem" }}>— {selectedPPKTItem.kelas?.nama}</span>}
              {activeTab === "privat" && selectedPrivatItem && <span style={{ fontWeight: 400, color: "var(--text3)", marginLeft: "8px", fontSize: ".82rem" }}>— {selectedPrivatItem.peserta?.akun?.nama}</span>}
            </span>
            {activeTab === "privat" && selectedId > 0 && <span style={{ fontSize: ".76rem", color: "var(--text3)", marginLeft: "auto" }}>{jumlahHadir}/24 pertemuan (hadir)</span>}
          </div>

          {!selectedId ? (
            <div className="empty">
              <div className="empty-icon">📅</div>
              <div className="empty-text">Pilih {activeTab === "ppkt" ? "Kelas" : "peserta"} di kiri</div>
            </div>
          ) : loadingPT ? (
            <div className="loading">
              <div className="spinner" />
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ke-</th>
                    <th>Tanggal Pertemuan</th>
                    {activeTab === "privat" && <th>Kelas</th>}
                    {activeTab === "privat" && <th>Status</th>}
                    <th>Catatan / Topik</th>
                    {activeTab === "ppkt" && <th>Absensi</th>}
                  </tr>
                </thead>

                <tbody>
                  {pertemuanList.map((p: any) => (
                    <tr key={p.id_pertemuan}>
                      <td>
                        <span className={`badge ${activeTab === "ppkt" ? "badge-blue" : "badge-purple"}`}>Ke-{p.pertemuan_ke}</span>
                      </td>
                      <td style={{ fontSize: ".82rem" }}>{fmtDate(p.tanggal)}</td>
                      {activeTab === "privat" && <td style={{ fontSize: ".8rem" }}>{p.kelas?.nama || "—"}</td>}
                      {activeTab === "privat" && (
                        <td>
                          {(() => {
                            const st = p.status_kehadiran ?? "hadir";
                            const map: Record<string, string> = { hadir: "badge-green", izin: "badge-amber", sakit: "badge-amber", batal: "badge-red" };
                            const label: Record<string, string> = { hadir: "Hadir", izin: "Izin", sakit: "Sakit", batal: "Batal" };
                            return <span className={`badge ${map[st] || "badge-purple"}`}>{label[st] || st}</span>;
                          })()}
                        </td>
                      )}
                      <td style={{ fontSize: ".8rem", color: "var(--text3)" }}>{p.catatan || "—"}</td>
                      {activeTab === "ppkt" && (
                        <td>
                          <button className="btn btn-secondary btn-sm" onClick={() => openAbsensi(p)}>
                            Isi Absensi
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showBuat && (
        <div className="modal-backdrop" onClick={() => setShowBuat(false)}>
          <div className="modal" style={{ maxWidth: "480px" }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Buat Pertemuan Baru</span>
              <button className="btn-icon" onClick={() => setShowBuat(false)}>
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                {activeTab === "ppkt" ? (
                  <>
                    <label className="form-label">Kelas *</label>
                    <select className="form-select" value={selectedId} onChange={(e) => setSelectedId(+e.target.value)}>
                      <option value={0}>— Pilih Kelas —</option>
                      {kelasPPKT.map((im: any) => (
                        <option key={im.kelas?.id_kelas} value={im.kelas?.id_kelas}>
                          {im.kelas?.nama}
                        </option>
                      ))}
                    </select>
                  </>
                ) : (
                  <>
                    <label className="form-label">Peserta *</label>
                    <select className="form-select" value={selectedId} onChange={(e) => setSelectedId(+e.target.value)}>
                      <option value={0}>— Pilih Peserta —</option>
                      {privatPeserta.map((p: any) => (
                        <option key={p.id_pendaftaran} value={p.id_pendaftaran}>
                          {p.peserta?.akun?.nama}
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>

              {selectedId > 0 && (
                <div style={{ padding: "10px 12px", background: "var(--bg2)", borderRadius: "8px", marginBottom: "16px", fontSize: ".82rem" }}>
                  {activeTab === "ppkt" ? (
                    <>
                      <div>
                        <span style={{ color: "var(--text3)" }}>Kelas:</span> <strong>{selectedPPKTItem?.kelas?.nama || "—"}</strong>
                      </div>
                      <div style={{ marginTop: "4px" }}>
                        <span style={{ color: "var(--text3)" }}>Program:</span>{" "}
                        <span className="badge badge-blue" style={{ fontSize: ".7rem" }}>
                          PPKT
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <span style={{ color: "var(--text3)" }}>Peserta:</span> <strong>{selectedPrivatItem?.peserta?.akun?.nama || "—"}</strong>
                      </div>
                      <div style={{ marginTop: "4px" }}>
                        <span style={{ color: "var(--text3)" }}>Program:</span>{" "}
                        <span className="badge badge-purple" style={{ fontSize: ".7rem" }}>
                          Privat
                        </span>
                      </div>
                      {kelasPrivat.length > 1 && (
                        <div className="form-group" style={{ marginTop: "10px", marginBottom: 0 }}>
                          <label className="form-label">Kelas *</label>
                          <select className="form-select" value={selectedPrivatKelas} onChange={(e) => setSelectedPrivatKelas(+e.target.value)}>
                            <option value={0}>— Pilih Kelas —</option>
                            {kelasPrivat.map((m: any) => (
                              <option key={m.id_kelas} value={m.id_kelas}>
                                {m.nama}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </>
                  )}
                  <div style={{ marginTop: "6px", color: "var(--text3)" }}>
                    Pertemuan ke: <strong style={{ color: "var(--text1)" }}>{pertemuanBerikutnya}</strong>
                    {activeTab === "privat" && <span style={{ fontSize: ".76rem" }}> (sisa: {24 - jumlahHadir} dari 24)</span>}
                  </div>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Tanggal Pertemuan *</label>
                <input type="date" className="form-input" required value={formPertemuan.tanggal} onChange={(e) => setFormPertemuan((f) => ({ ...f, tanggal: e.target.value }))} />
                {formPertemuan.tanggal && <div style={{ fontSize: ".76rem", color: "var(--text3)", marginTop: "3px" }}>{fmtDateOnly(formPertemuan.tanggal + "T00:00:00")}</div>}
              </div>

              <div className="form-group">
                <label className="form-label">
                  Topik / Catatan Pertemuan <span style={{ color: "var(--text3)", fontWeight: 400 }}>(opsional)</span>
                </label>
                <textarea className="form-textarea" rows={3} value={formPertemuan.catatan} onChange={(e) => setFormPertemuan((f) => ({ ...f, catatan: e.target.value }))} placeholder="Contoh: Pengenalan variabel dan tipe data, dll." />
              </div>

              {activeTab === "privat" && (
                <div className="form-group">
                  <label className="form-label">Status Kehadiran</label>
                  <select
                    className="form-input"
                    value={formPertemuan.status_kehadiran}
                    onChange={(e) => setFormPertemuan((f) => ({ ...f, status_kehadiran: e.target.value }))}
                  >
                    <option value="hadir">Hadir</option>
                    <option value="izin">Izin</option>
                    <option value="sakit">Sakit</option>
                    <option value="batal">Batal / Reschedule</option>
                  </select>
                  {formPertemuan.status_kehadiran !== "hadir" && (
                    <div style={{ fontSize: ".76rem", color: "var(--text3)", marginTop: "3px" }}>
                      Status ini tidak akan mengurangi kuota 24x pertemuan peserta.
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBuat(false)}>
                Batal
              </button>
              <button className="btn btn-primary" onClick={handleBuatPertemuan} disabled={saving}>
                {saving ? "Menyimpan..." : `Buat Pertemuan Ke-${pertemuanBerikutnya}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAbsensi && (
        <div className="modal-backdrop" onClick={() => setShowAbsensi(null)}>
          <div className="modal" style={{ maxWidth: "560px" }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">
                Absensi — Pertemuan ke-{showAbsensi.pertemuan_ke}
                <span style={{ fontSize: ".78rem", fontWeight: 400, color: "var(--text3)", marginLeft: "8px" }}>({fmtDateOnly(showAbsensi.tanggal)})</span>
              </span>
              <button className="btn-icon" onClick={() => setShowAbsensi(null)}>
                ✕
              </button>
            </div>
            <div className="modal-body">
              {showAbsensi.catatan && <div style={{ fontSize: ".8rem", color: "var(--text3)", marginBottom: "12px", padding: "8px 10px", background: "var(--bg2)", borderRadius: "6px" }}>Topik: {showAbsensi.catatan}</div>}
              {absensiData.length === 0 ? (
                <div className="empty">
                  <div className="empty-icon">👥</div>
                  <div className="empty-text">Tidak ada data absensi</div>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Nama</th>
                        <th>No. Identitas</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {absensiData.map((a: any, i) => (
                        <tr key={a.id_absensi || i}>
                          <td style={{ color: "var(--text3)", fontSize: ".8rem" }}>{i + 1}</td>
                          <td style={{ fontWeight: 500 }}>{a.pendaftaran?.peserta?.akun?.nama || "—"}</td>
                          <td style={{ fontSize: ".78rem", fontFamily: "monospace", color: "var(--text3)" }}>{a.pendaftaran?.nomor_identitas || "—"}</td>
                          <td>
                            <select
                              className="form-select"
                              style={{ width: "auto", padding: "4px 8px", fontSize: ".8rem" }}
                              value={a.status}
                              onChange={(e) => {
                                const updated = [...absensiData];
                                updated[i] = { ...a, status: e.target.value };
                                setAbsensiData(updated);
                              }}
                            >
                              <option value="hadir">✅ Hadir</option>
                              <option value="izin">📋 Izin</option>
                              <option value="sakit">🤒 Sakit</option>
                              <option value="tidak_hadir">❌ Tidak Hadir</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <div style={{ fontSize: ".76rem", color: "var(--text3)", marginRight: "auto" }}>{absensiData.length} peserta</div>
              <button className="btn btn-secondary" onClick={() => setShowAbsensi(null)}>
                Batal
              </button>
              <button className="btn btn-primary" onClick={handleSaveAbsensi} disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Absensi"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
