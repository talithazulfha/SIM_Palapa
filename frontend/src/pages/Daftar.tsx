import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { pendaftaranApi, tarifApi } from "../lib/api";
import { isLoggedIn, getRole, getNama } from "../lib/auth";

const formatRupiah = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n);

const BERKAS_LIST: { key: "ktp" | "kk" | "ijazah" | "pas_foto"; label: string; hint: string }[] = [
  { key: "ktp", label: "KTP / Kartu Identitas", hint: "Foto/scan KTP calon peserta" },
  { key: "kk", label: "Kartu Keluarga (KK)", hint: "Foto/scan Kartu Keluarga" },
  { key: "ijazah", label: "Ijazah Terakhir", hint: "Ijazah pendidikan terakhir" },
  { key: "pas_foto", label: "Pas Foto", hint: "Foto formal terbaru, latar bebas" },
];

export default function DaftarPage() {
  const navigate = useNavigate();
  // Peserta lama yang sedang login: cukup pilih program, data & berkas dipakai ulang
  const isPesertaLogin = isLoggedIn() && getRole() === "peserta";
  const [step, setStep] = useState<"form" | "sukses">("form");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ token_publik: string; pendaftaran_id: number } | null>(null);
  const [tarif, setTarif] = useState<any[]>([]);

  const [form, setForm] = useState({
    // Program
    program: "ppkt",
    // Data pokok
    nama: "",
    nik: "",
    no_hp: "",
    // Data diri lengkap
    tempat_lahir: "",
    tanggal_lahir: "",
    jenis_kelamin: "",
    asal_sekolah: "",
    alamat: "",
    nama_ayah: "",
    nama_ibu: "",
  });

  const [files, setFiles] = useState<Record<string, File | null>>({
    ktp: null,
    kk: null,
    ijazah: null,
    pas_foto: null,
  });
  const [fileErrors, setFileErrors] = useState<Record<string, string>>({});

  function set(field: string, val: string) {
    setForm((f) => ({ ...f, [field]: val }));
    setError("");
  }

  const ALLOWED_EXT = [".jpg", ".jpeg", ".png", ".pdf"];
  const MAX_SIZE = 5 * 1024 * 1024;

  function setFile(key: string, file: File | null) {
    setFileErrors((fe) => ({ ...fe, [key]: "" }));
    if (file) {
      const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
      if (!ALLOWED_EXT.includes(ext)) {
        setFileErrors((fe) => ({ ...fe, [key]: "Format harus jpg, jpeg, png, atau pdf" }));
        return;
      }
      if (file.size > MAX_SIZE) {
        setFileErrors((fe) => ({ ...fe, [key]: "Ukuran file maksimal 5MB" }));
        return;
      }
    }
    setFiles((f) => ({ ...f, [key]: file }));
  }

  function requiredFieldsOk() {
    return (
      form.nama.trim() &&
      form.nik.trim() &&
      form.no_hp.trim() &&
      form.tempat_lahir.trim() &&
      form.tanggal_lahir.trim() &&
      form.jenis_kelamin.trim() &&
      form.alamat.trim()
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nama.trim()) return setError("Nama wajib diisi");
    if (!form.nik.trim()) return setError("NIK wajib diisi");
    if (form.nik.trim().length !== 16) return setError("NIK harus 16 digit");
    if (!form.no_hp.trim()) return setError("No. HP wajib diisi");
    if (!form.tempat_lahir.trim()) return setError("Tempat lahir wajib diisi");
    if (!form.tanggal_lahir.trim()) return setError("Tanggal lahir wajib diisi");
    if (!form.jenis_kelamin.trim()) return setError("Jenis kelamin wajib dipilih");
    if (!form.alamat.trim()) return setError("Alamat wajib diisi");
    if (Object.values(fileErrors).some(Boolean)) return setError("Periksa kembali berkas yang diupload");

    setLoading(true);
    try {
      const res = await pendaftaranApi.daftarMandiri(form, files);
      const tarifList = await tarifApi.findAll().catch(() => []);
      setTarif(tarifList);
      setResult({ token_publik: res.token_publik, pendaftaran_id: res.pendaftaran_id });
      setStep("sukses");
    } catch (err: any) {
      setError(err.message || "Pendaftaran gagal, coba lagi");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitProgramBaru(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await pendaftaranApi.daftarProgramBaru(form.program);
      setResult({ token_publik: res.token_publik, pendaftaran_id: res.pendaftaran_id });
      setStep("sukses");
    } catch (err: any) {
      setError(err.message || "Pendaftaran gagal, coba lagi");
    } finally {
      setLoading(false);
    }
  }

  function salinToken() {
    if (!result) return;
    const url = `${window.location.origin}/cek-status?token=${result.token_publik}`;
    navigator.clipboard.writeText(url).catch(() => {});
  }

  const tarifProgram = tarif.filter((t) => t.program === form.program && t.aktif);

  const labelStyle: React.CSSProperties = { color: "rgba(255,255,255,.8)" };
  const sectionTitleStyle: React.CSSProperties = {
    fontSize: ".78rem",
    fontWeight: 700,
    letterSpacing: ".04em",
    textTransform: "uppercase",
    color: "#93C5FD",
    margin: "22px 0 12px",
    paddingTop: "18px",
    borderTop: "1px solid rgba(255,255,255,.1)",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #1C2B3A 0%, #162030 50%, #0F1923 100%)",
        display: "flex",
        flexDirection: "column",
        fontFamily: "'DM Sans', sans-serif",
        color: "#fff",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          opacity: 0.04,
          backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: "radial-gradient(ellipse 60% 50% at 50% 0%, rgba(37,99,235,.18) 0%, transparent 70%)",
        }}
      />

      <header
        style={{
          padding: "16px 5vw",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "relative",
          zIndex: 1,
        }}
      >
        <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: "1.1rem", cursor: "pointer" }} onClick={() => navigate("/")}>
          LKP Palapa Computer
        </div>
        {isPesertaLogin ? (
          <a href="/peserta/dashboard" style={{ fontSize: ".85rem", color: "rgba(255,255,255,.7)", textDecoration: "none" }}>
            ← Kembali ke dashboard
          </a>
        ) : (
          <a href="/login" style={{ fontSize: ".85rem", color: "rgba(255,255,255,.7)", textDecoration: "none" }}>
            Sudah punya akun?
          </a>
        )}
      </header>

      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "32px 16px",
        }}
      >
        <div style={{ width: "100%", maxWidth: "560px" }}>
          {step === "form" && isPesertaLogin && (
            <div
              style={{
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "16px",
                backdropFilter: "blur(16px)",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.2)",
              }}
            >
              <div style={{ padding: "32px" }}>
                <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: "1.6rem", fontWeight: 700, marginBottom: "8px", textAlign: "center" }}>Daftar Program Baru</h2>
                <p style={{ fontSize: ".9rem", color: "rgba(255,255,255,.6)", marginBottom: "28px", textAlign: "center", lineHeight: 1.6 }}>
                  Halo, {getNama()}! Data diri dan berkas kamu yang sebelumnya dipakai ulang, jadi tidak perlu mengisi form lagi. Tinggal pilih program.
                </p>

                {error && (
                  <div className="alert alert-error" style={{ marginBottom: "14px" }}>
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmitProgramBaru}>
                  <div className="form-group">
                    <label className="form-label" style={labelStyle}>Program</label>
                    <div style={{ display: "flex", gap: "10px" }}>
                      {(["ppkt", "privat"] as const).map((prog) => (
                        <label
                          key={prog}
                          style={{
                            flex: 1,
                            border: `1px solid ${form.program === prog ? "#2563EB" : "rgba(255,255,255,.2)"}`,
                            borderRadius: "8px",
                            padding: "12px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            background: form.program === prog ? "rgba(37, 99, 235, 0.2)" : "transparent",
                            transition: "all .15s",
                          }}
                        >
                          <input type="radio" name="program" value={prog} checked={form.program === prog} onChange={() => set("program", prog)} style={{ accentColor: "#2563EB" }} />
                          <span style={{ fontWeight: 500, textTransform: "uppercase", fontSize: ".85rem" }}>{prog}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "8px" }} disabled={loading}>
                    {loading ? "Memproses..." : "Daftar Program Ini"}
                  </button>
                </form>

                <p style={{ textAlign: "center", marginTop: "14px", fontSize: ".78rem", color: "rgba(255,255,255,.5)" }}>
                  Ada data yang berubah? Perbarui dulu di menu <a href="/peserta/profil" style={{ color: "#60A5FA", textDecoration: "none" }}>Profil</a>.
                </p>
              </div>
            </div>
          )}

          {step === "form" && !isPesertaLogin && (
            <div
              style={{
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "16px",
                backdropFilter: "blur(16px)",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.2)",
              }}
            >
              <div style={{ padding: "32px" }}>
                <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: "1.6rem", fontWeight: 700, marginBottom: "8px", textAlign: "center" }}>Formulir Pendaftaran</h2>
                <p style={{ fontSize: ".9rem", color: "rgba(255,255,255,.6)", marginBottom: "28px", textAlign: "center", lineHeight: 1.6 }}>
                  Lengkapi seluruh data diri dan unggah berkas yang diperlukan. Setelah submit, kamu akan mendapat link untuk melanjutkan pembayaran.
                </p>

                {error && (
                  <div className="alert alert-error" style={{ marginBottom: "14px" }}>
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="form-group">
                    <label className="form-label" style={labelStyle}>
                      Program
                    </label>
                    <div style={{ display: "flex", gap: "10px" }}>
                      {(["ppkt", "privat"] as const).map((prog) => (
                        <label
                          key={prog}
                          style={{
                            flex: 1,
                            border: `1px solid ${form.program === prog ? "#2563EB" : "rgba(255,255,255,.2)"}`,
                            borderRadius: "8px",
                            padding: "12px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            background: form.program === prog ? "rgba(37, 99, 235, 0.2)" : "transparent",
                            transition: "all .15s",
                          }}
                        >
                          <input type="radio" name="program" value={prog} checked={form.program === prog} onChange={() => set("program", prog)} style={{ accentColor: "#2563EB" }} />
                          <span style={{ fontWeight: 500, textTransform: "uppercase", fontSize: ".85rem" }}>{prog}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={labelStyle}>
                      Nama Lengkap <span style={{ color: "#F87171" }}>*</span>
                    </label>
                    <input className="form-input form-input-dark" type="text" placeholder="Sesuai KTP" value={form.nama} onChange={(e) => set("nama", e.target.value)} />
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={labelStyle}>
                      NIK <span style={{ color: "#F87171" }}>*</span>
                    </label>
                    <input className="form-input form-input-dark" type="text" placeholder="16 digit nomor KTP" maxLength={16} value={form.nik} onChange={(e) => set("nik", e.target.value.replace(/\D/g, ""))} />
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={labelStyle}>
                      No. HP / WhatsApp <span style={{ color: "#F87171" }}>*</span>
                    </label>
                    <input className="form-input form-input-dark" type="tel" placeholder="Contoh: 08123456789" value={form.no_hp} onChange={(e) => set("no_hp", e.target.value)} />
                  </div>

                  {/* --- Data Diri --- */}
                  <div style={sectionTitleStyle}>Data Diri</div>

                  <div style={{ display: "flex", gap: "10px" }}>
                    <div className="form-group" style={{ flex: 1 }}>
                      <label className="form-label" style={labelStyle}>
                        Tempat Lahir <span style={{ color: "#F87171" }}>*</span>
                      </label>
                      <input className="form-input form-input-dark" type="text" placeholder="Contoh: Bukittinggi" value={form.tempat_lahir} onChange={(e) => set("tempat_lahir", e.target.value)} />
                    </div>
                    <div className="form-group" style={{ flex: 1 }}>
                      <label className="form-label" style={labelStyle}>
                        Tanggal Lahir <span style={{ color: "#F87171" }}>*</span>
                      </label>
                      <input className="form-input form-input-dark" type="date" value={form.tanggal_lahir} onChange={(e) => set("tanggal_lahir", e.target.value)} />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={labelStyle}>
                      Jenis Kelamin <span style={{ color: "#F87171" }}>*</span>
                    </label>
                    <div style={{ display: "flex", gap: "10px" }}>
                      {([
                        { v: "L", label: "Laki-laki" },
                        { v: "P", label: "Perempuan" },
                      ] as const).map((jk) => (
                        <label
                          key={jk.v}
                          style={{
                            flex: 1,
                            border: `1px solid ${form.jenis_kelamin === jk.v ? "#2563EB" : "rgba(255,255,255,.2)"}`,
                            borderRadius: "8px",
                            padding: "10px 12px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            background: form.jenis_kelamin === jk.v ? "rgba(37, 99, 235, 0.2)" : "transparent",
                          }}
                        >
                          <input type="radio" name="jenis_kelamin" value={jk.v} checked={form.jenis_kelamin === jk.v} onChange={() => set("jenis_kelamin", jk.v)} style={{ accentColor: "#2563EB" }} />
                          <span style={{ fontSize: ".85rem" }}>{jk.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={labelStyle}>
                      Asal Sekolah / Instansi
                    </label>
                    <input className="form-input form-input-dark" type="text" placeholder="Opsional" value={form.asal_sekolah} onChange={(e) => set("asal_sekolah", e.target.value)} />
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={labelStyle}>
                      Alamat Lengkap <span style={{ color: "#F87171" }}>*</span>
                    </label>
                    <textarea
                      className="form-input form-input-dark"
                      placeholder="Sesuai domisili saat ini"
                      rows={2}
                      value={form.alamat}
                      onChange={(e) => set("alamat", e.target.value)}
                      style={{ resize: "vertical", fontFamily: "inherit" }}
                    />
                  </div>

                  <div style={{ display: "flex", gap: "10px" }}>
                    <div className="form-group" style={{ flex: 1 }}>
                      <label className="form-label" style={labelStyle}>
                        Nama Ayah
                      </label>
                      <input className="form-input form-input-dark" type="text" placeholder="Opsional" value={form.nama_ayah} onChange={(e) => set("nama_ayah", e.target.value)} />
                    </div>
                    <div className="form-group" style={{ flex: 1 }}>
                      <label className="form-label" style={labelStyle}>
                        Nama Ibu
                      </label>
                      <input className="form-input form-input-dark" type="text" placeholder="Opsional" value={form.nama_ibu} onChange={(e) => set("nama_ibu", e.target.value)} />
                    </div>
                  </div>

                  {/* --- Upload Berkas --- */}
                  <div style={sectionTitleStyle}>Upload Berkas</div>
                  <p style={{ fontSize: ".78rem", color: "rgba(255,255,255,.5)", marginTop: "-6px", marginBottom: "14px", lineHeight: 1.5 }}>
                    Format jpg, jpeg, png, atau pdf. Maksimal 5MB per berkas. Berkas boleh menyusul, namun disarankan untuk diunggah sekarang agar proses verifikasi lebih cepat.
                  </p>

                  {BERKAS_LIST.map((b) => (
                    <div className="form-group" key={b.key}>
                      <label className="form-label" style={labelStyle}>
                        {b.label}
                      </label>
                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "10px",
                          border: `1px dashed ${fileErrors[b.key] ? "#F87171" : files[b.key] ? "#2563EB" : "rgba(255,255,255,.25)"}`,
                          borderRadius: "8px",
                          padding: "10px 14px",
                          cursor: "pointer",
                          background: "rgba(0,0,0,.15)",
                        }}
                      >
                        <span style={{ fontSize: ".82rem", color: files[b.key] ? "#fff" : "rgba(255,255,255,.45)" }}>
                          {files[b.key] ? files[b.key]!.name : b.hint}
                        </span>
                        <span
                          style={{
                            fontSize: ".75rem",
                            fontWeight: 600,
                            color: "#93C5FD",
                            whiteSpace: "nowrap",
                            padding: "4px 10px",
                            border: "1px solid rgba(147,197,253,.4)",
                            borderRadius: "6px",
                          }}
                        >
                          {files[b.key] ? "Ganti" : "Pilih File"}
                        </span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.pdf"
                          style={{ display: "none" }}
                          onChange={(e) => setFile(b.key, e.target.files?.[0] || null)}
                        />
                      </label>
                      {fileErrors[b.key] && <div style={{ fontSize: ".75rem", color: "#F87171", marginTop: "4px" }}>{fileErrors[b.key]}</div>}
                    </div>
                  ))}

                  {tarifProgram.length > 0 && (
                    <div
                      style={{
                        background: "rgba(37, 99, 235, 0.15)",
                        border: "1px solid rgba(37, 99, 235, 0.3)",
                        borderRadius: "8px",
                        padding: "12px 14px",
                        marginTop: "10px",
                        marginBottom: "16px",
                      }}
                    >
                      <div style={{ fontSize: ".78rem", fontWeight: 600, color: "#93C5FD", marginBottom: "6px" }}>Rincian Biaya Program {form.program.toUpperCase()}</div>
                      {tarifProgram.map((t) => (
                        <div key={t.id_tarif} style={{ display: "flex", justifyContent: "space-between", fontSize: ".82rem", color: "rgba(255,255,255,.7)", padding: "2px 0" }}>
                          <span style={{ textTransform: "capitalize" }}>{t.jenis.replace("_", " ")}</span>
                          <span style={{ fontWeight: 500 }}>{formatRupiah(t.nominal)}</span>
                        </div>
                      ))}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: ".85rem",
                          color: "#fff",
                          paddingTop: "6px",
                          marginTop: "6px",
                          borderTop: "1px solid rgba(37, 99, 235, 0.3)",
                          fontWeight: 600,
                        }}
                      >
                        <span>Total</span>
                        <span>{formatRupiah(tarifProgram.reduce((sum, t) => sum + t.nominal, 0))}</span>
                      </div>
                    </div>
                  )}

                  <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "4px" }} disabled={loading || !requiredFieldsOk()}>
                    {loading ? "Mendaftarkan..." : "Daftar Sekarang"}
                  </button>
                </form>

                <p style={{ textAlign: "center", marginTop: "14px", fontSize: ".78rem", color: "var(--text3)" }}>
                  Sudah mendaftar?{" "}
                  <a href="/cek-status" style={{ color: "#60A5FA", textDecoration: "none" }}>
                    Cek status pendaftaran
                  </a>
                </p>
              </div>
            </div>
          )}

          {step === "sukses" && result && (
            <div
              style={{
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "16px",
                backdropFilter: "blur(16px)",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.2)",
              }}
            >
              <div style={{ padding: "32px", textAlign: "center" }}>
                <div
                  style={{
                    width: "52px",
                    height: "52px",
                    borderRadius: "50%",
                    background: "rgba(16, 185, 129, 0.15)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 16px",
                    border: "1px solid rgba(16, 185, 129, 0.3)",
                  }}
                >
                  <svg width="24" height="24" fill="none" stroke="#34D399" strokeWidth="2.5" strokeLinecap="round" viewBox="0 0 24 24">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </div>

                <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: "1.4rem", fontWeight: 700, marginBottom: "8px" }}>Pendaftaran Berhasil!</h2>
                <p style={{ fontSize: ".9rem", color: "rgba(255,255,255,.6)", marginBottom: "24px", lineHeight: 1.6 }}>Data kamu sudah kami terima. Simpan link di bawah untuk melanjutkan pembayaran dan memantau status pendaftaran.</p>

                <div
                  style={{
                    background: "rgba(0,0,0,.2)",
                    border: "1px solid rgba(255,255,255,.15)",
                    borderRadius: "8px",
                    padding: "12px 14px",
                    marginBottom: "20px",
                    textAlign: "left",
                  }}
                >
                  <div style={{ fontSize: ".75rem", color: "rgba(255,255,255,.4)", marginBottom: "4px" }}>Link Status Pendaftaran Kamu</div>
                  <div
                    style={{
                      fontSize: ".82rem",
                      fontFamily: "monospace",
                      color: "#fff",
                      wordBreak: "break-all",
                      lineHeight: 1.5,
                    }}
                  >
                    {window.location.origin}/cek-status?token={result.token_publik}
                  </div>
                </div>

                <div style={{ display: "flex", gap: "10px" }}>
                  <button className="btn btn-outline-white" style={{ flex: 1 }} onClick={salinToken}>
                    Salin Link
                  </button>
                  <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => navigate(`/cek-status?token=${result.token_publik}`)}>
                    Lanjut ke Pembayaran
                  </button>
                </div>

                <p style={{ marginTop: "16px", fontSize: ".78rem", color: "rgba(255,255,255,.4)", lineHeight: 1.5 }}>Simpan link ini baik-baik. Kamu butuh link ini untuk upload bukti pembayaran dan memantau status akun.</p>
              </div>
            </div>
          )}
        </div>
      </div>
      <style>{`
        .form-input-dark {
          background-color: rgba(0,0,0,.2);
          border: 1px solid rgba(255,255,255,.2);
          color: #fff;
        }
        .form-input-dark::placeholder {
          color: rgba(255,255,255,.4);
        }
        .form-input-dark:focus {
          border-color: #2563EB;
          background-color: rgba(0,0,0,.25);
        }
        .btn-outline-white {
          background: transparent;
          border: 1px solid rgba(255,255,255,.3);
          color: #fff;
        }
      `}</style>
    </div>
  );
}