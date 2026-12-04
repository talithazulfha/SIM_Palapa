import { useEffect, useState, useRef } from "react";
import { printKwitansi } from "../lib/printKwitansi";
import { useSearchParams } from "react-router-dom";
import { pendaftaranApi, pembayaranApi } from "../lib/api";
import { formatRupiah, formatDate } from "../lib/auth";
import { MidtransQRDisplay } from "../components/ui/QRCodeDisplay";

const JENIS_LABEL: Record<string, string> = {
  pendaftaran: "Biaya Pendaftaran",
  gedung: "Uang Gedung",
  biaya_kursus: "Biaya Kursus",
  bulanan: "Biaya Bulanan",
};




export default function CekStatusPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [pendaftaran, setPendaftaran] = useState<any>(null);
  const [riwayat, setRiwayat] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [qrisData, setQrisData] = useState<any>(null);
  const [loadingQris, setLoadingQris] = useState<number | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function loadData() {
    if (!token) {
      setError("Token pendaftaran tidak ditemukan pada URL");
      setLoading(false);
      return;
    }
    try {
      const dataPend = await pendaftaranApi.cekStatus(token);
      setPendaftaran(dataPend);

      const dataRiwayat = await pembayaranApi.riwayatPublik(token);
      setRiwayat(Array.isArray(dataRiwayat) ? dataRiwayat : []);
    } catch (e: any) {
      setError(e.message || "Gagal memuat data pendaftaran");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [token]);

  // Polling cek status pembayaran otomatis setiap 5 detik
  useEffect(() => {
    if (!qrisData) {
      if (pollingRef.current) clearInterval(pollingRef.current);
      return;
    }
    pollingRef.current = setInterval(async () => {
      try {
        const res = await pembayaranApi.statusQris(qrisData.id);
        if (res?.status === "approved" || (res as any)?.bukti_url === "Sistem Midtrans") {
          clearInterval(pollingRef.current!);
          setQrisData(null);
          setPaymentSuccess(true);
          await loadData();
        }
      } catch (e) {
        console.error(e);
      }
    }, 5000);
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [qrisData]);

  async function handleBayarQRIS(tagihan: any) {
    setLoadingQris(tagihan.id_pembayaran);
    try {
      // Endpoint publik (tidak butuh login) - sudah tersedia di api.ts,
      // otomatis pakai VITE_API_URL sehingga jalan di production.
      const res = await pembayaranApi.createQrisPublik(tagihan.id_pembayaran, token as string);

      console.log("==================================================");
      console.log("KODE UNTUK SIMULATOR MIDTRANS:", res.qr_string);
      console.log("==================================================");

      setQrisData({
        qr_string: res.qr_string,
        expired_time: res.expired_time,
        nominal: tagihan.nominal,
        id: tagihan.id_pembayaran,
      });
    } catch (e: any) {
      alert("Gagal membuat QRIS: " + (e?.message || "Coba lagi"));
    } finally {
      setLoadingQris(null);
    }
  }

  if (loading)
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  if (error)
    return (
      <div className="container" style={{ padding: "40px 20px", color: "var(--red)" }}>
        {error}
      </div>
    );

  const sudahBayarPendaftaran = riwayat.some((r) => r.jenis === "pendaftaran" && r.status === "approved");
  const sudahBayarGedung = riwayat.some((r) => r.jenis === "gedung" && r.status === "approved");

  // Menentukan apakah pendaftaran awal sudah lunas sepenuhnya
  const isAwalLunas = pendaftaran?.program === "ppkt" ? sudahBayarPendaftaran && sudahBayarGedung : sudahBayarPendaftaran;

  const tagihanMenunggu = riwayat.filter((r) => r.status === "menunggu");

  function getStatusBadge(r: any) {
    if (r.status === "menunggu") {
      if (r.bukti_url) return <span className="badge badge-amber">Menunggu Verifikasi Admin</span>;
      return <span className="badge badge-red">Belum Bayar</span>;
    }
    if (r.status === "approved") return <span className="badge badge-green">✓ Lunas</span>;
    if (r.status === "ditolak") return <span className="badge badge-red">✗ Ditolak</span>;
    return (
      <span className="badge badge-gray" style={{ textTransform: "capitalize" }}>
        {r.status}
      </span>
    );
  }

  return (
    <div style={{ maxWidth: "600px", margin: "40px auto", padding: "0 16px" }}>
      <h2 style={{ fontFamily: "'Fraunces', serif", marginBottom: "4px" }}>Status Pendaftaran</h2>
      <p style={{ fontSize: ".85rem", color: "var(--text2)", marginBottom: "24px" }}>Nama Calon: {pendaftaran?.peserta?.akun?.nama}</p>

      {/* Modal Tampilan Sukses */}
      {paymentSuccess && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "40px", maxWidth: "360px", width: "90%", textAlign: "center" }}>
            <div
              style={{
                width: "80px",
                height: "80px",
                margin: "0 auto 20px",
                background: "#10b981",
                borderRadius: "50%",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "3.5rem",
                animation: "spin-check 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) both",
              }}
            >
              ✓
            </div>
            <h3 style={{ margin: "0 0 12px 0", color: "#10b981", animation: "popIn 0.3s ease-out 0.3s both" }}>Pembayaran Berhasil!</h3>
            <p style={{ color: "var(--text2)", fontSize: ".9rem", marginBottom: "24px", lineHeight: 1.5, animation: "popIn 0.3s ease-out 0.4s both" }}>
              Sistem telah menerima pembayaran Anda via Midtrans. Silakan tunggu Admin untuk melakukan verifikasi.
            </p>
            <button className="btn btn-primary" onClick={() => setPaymentSuccess(false)} style={{ width: "100%", animation: "popIn 0.3s ease-out 0.5s both" }}>
              Tutup
            </button>
          </div>
          <style>{`
            @keyframes spin-check { 0% { transform: rotate(-270deg) scale(0); opacity: 0; } 100% { transform: rotate(0deg) scale(1); opacity: 1; } }
            @keyframes popIn { 0% { transform: translateY(10px); opacity: 0; } 100% { transform: translateY(0); opacity: 1; } }
          `}</style>
        </div>
      )}

      {/* Modal Tampilan QRIS */}
      {qrisData && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999 }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "32px", maxWidth: "360px", width: "90%", textAlign: "center", position: "relative" }}>
            <button onClick={() => setQrisData(null)} style={{ position: "absolute", top: "12px", right: "16px", background: "none", border: "none", fontSize: "1.2rem", cursor: "pointer" }}>
              ✕
            </button>
            <h3 style={{ marginTop: 0, marginBottom: "20px" }}>Scan QRIS untuk Bayar</h3>
            <MidtransQRDisplay
              id_pembayaran={qrisData.id}
              qr_string={qrisData.qr_string}
              expired_time={qrisData.expired_time}
              nominal={qrisData.nominal}
              onSuccess={async () => {
                setQrisData(null);
                await loadData();
              }}
            />
          </div>
        </div>
      )}

      {/* 🌟 TAMPILAN JIKA AKUN SUDAH DI-ACC ATAU MENUNGGU ACC */}
      {pendaftaran?.status === "aktif" ? (
        <div style={{ background: "#ecfdf5", border: "1px solid #10b981", borderRadius: "12px", padding: "18px", marginBottom: "24px" }}>
          <h4 style={{ color: "#065f46", margin: "0 0 12px 0", display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "1.2rem" }}>🎉</span> Pendaftaran Berhasil Di-ACC!
          </h4>
          <p style={{ fontSize: ".84rem", color: "#047857", margin: "0 0 16px 0", lineHeight: 1.5 }}>Selamat! Akun resmi Anda telah aktif. Anda dapat langsung masuk ke dalam sistem menggunakan informasi akun berikut:</p>
          <div style={{ background: "#fff", border: "1px solid #6ee7b7", borderRadius: "8px", padding: "12px", marginBottom: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: ".85rem" }}>
              <span style={{ color: "var(--text2)" }}>Username:</span>
              <strong style={{ fontFamily: "monospace", fontSize: ".9rem" }}>{pendaftaran.peserta?.akun?.username}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".85rem" }}>
              <span style={{ color: "var(--text2)" }}>Password:</span>
              <strong style={{ fontFamily: "monospace", fontSize: ".9rem" }}>123456</strong>
            </div>
          </div>
          <a href="/login" className="btn btn-primary" style={{ width: "100%", textAlign: "center", display: "inline-block", textDecoration: "none", boxSizing: "border-box" }}>
            Masuk ke Dashboard Peserta →
          </a>
        </div>
      ) : (
        isAwalLunas && (
          <div style={{ background: "#fff7ed", border: "1px solid #fdba74", borderRadius: "12px", padding: "18px", marginBottom: "24px" }}>
            <h4 style={{ color: "#c2410c", margin: "0 0 6px 0" }}>⏳ Menunggu Persetujuan Admin</h4>
            <p style={{ fontSize: ".84rem", color: "#9a3412", margin: 0, lineHeight: 1.5 }}>
              Pembayaran Anda telah sukses dicatat sistem. Silakan tunggu admin memverifikasi data pendaftaran Anda (paling lambat 1x24 jam kerja) untuk mendapatkan akses masuk ke aplikasi.
            </p>
          </div>
        )
      )}

      {/* Rincian Tagihan Menunggu */}
      {tagihanMenunggu.length > 0 ? (
        <div className="card" style={{ marginBottom: "24px" }}>
          <div className="card-header">
            <span className="card-title">Selesaikan Pembayaran Awal</span>
          </div>
          <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
            {tagihanMenunggu.map((t: any) => (
              <div key={t.id_pembayaran} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px", border: "1px solid var(--border)", borderRadius: "8px" }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: ".88rem" }}>Biaya {JENIS_LABEL[t.jenis] || t.jenis}</div>
                  <div style={{ fontSize: ".8rem", color: "var(--text3)" }}>{formatRupiah(t.nominal)}</div>
                </div>
                {t.bukti_url ? (
                  <span style={{ fontSize: ".85rem", color: "var(--orange)", fontWeight: 600 }}>⏳ Menunggu Verifikasi Admin</span>
                ) : (
                  <button className="btn btn-primary btn-sm" onClick={() => handleBayarQRIS(t)} disabled={loadingQris === t.id_pembayaran}>
                    {loadingQris === t.id_pembayaran ? "⌛ Loading..." : "💳 Bayar Sekarang"}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        !isAwalLunas && <p>Menunggu proses konfigurasi tagihan oleh sistem...</p>
      )}

      {/* Tabel Log Riwayat Seluruh Transaksi */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Riwayat Log Transaksi</span>
        </div>
        <div style={{ padding: "16px" }}>
          {riwayat.length === 0 ? (
            <p style={{ fontSize: ".8rem", color: "var(--text3)" }}>Belum ada log transaksi.</p>
          ) : (
            <table style={{ width: "100%", fontSize: ".82rem", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  <th style={{ padding: "6px 0" }}>Jenis</th>
                  <th>Nominal</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {riwayat.map((r: any) => (
                  <tr key={r.id_pembayaran} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "8px 0", textTransform: "capitalize" }}>{r.jenis}</td>
                    <td>{formatRupiah(r.nominal)}</td>
                    <td>{getStatusBadge(r)}</td>
                    <td style={{ textAlign: "right" }}>
                      {r.status === "approved" && r.nomor_kwitansi && (
                        <button className="btn btn-secondary btn-sm" onClick={() => printKwitansi(r, pendaftaran?.peserta?.akun?.nama || "—", pendaftaran?.program)}>
                          🖨 Kwitansi
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
