import { useEffect, useState, useRef } from "react";
import { printKwitansi } from "../../lib/printKwitansi";
import { akunApi, pembayaranApi, pendaftaranApi } from "../../lib/api";
import { formatRupiah, formatDate, STATUS_LABEL, STATUS_COLOR } from "../../lib/auth";
import { MidtransQRDisplay } from "../../components/ui/QRCodeDisplay";

const JENIS_LABEL: Record<string, string> = {
  pendaftaran: "Pendaftaran",
  gedung: "Gedung",
  bulanan: "Bulanan",
  biaya_kursus: "Biaya Kursus",
};

export default function PesertaPembayaranPage() {
  const [riwayat, setRiwayat] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [pendaftaranAktif, setPendaftaranAktif] = useState<any>(null);
  const [statusBayar, setStatusBayar] = useState<any>(null);
  const [qrisData, setQrisData] = useState<any>(null);
  const [loadingQris, setLoadingQris] = useState<number | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [search, setSearch] = useState("");
  const [filterJenis, setFilterJenis] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function loadRiwayat() {
    try {
      const prof = await akunApi.profile();
      setProfile(prof);
      if (prof?.peserta?.id_peserta) {
        const pendList = await pendaftaranApi.findByPeserta(prof.peserta.id_peserta).catch(() => []);
        const aktif = Array.isArray(pendList) ? pendList.find((p: any) => p.status === "aktif") : null;
        setPendaftaranAktif(aktif || null);

        if (aktif?.id_pendaftaran) {
          if (aktif.program === "ppkt") {
            await pembayaranApi.buatTagihanBulananSaya(aktif.id_pendaftaran).catch(() => {});
          } else if (aktif.program === "privat") {
            await pembayaranApi.buatTagihanKursusPrivatSaya(aktif.id_pendaftaran).catch(() => {});
          }
        }

        const data = await pembayaranApi.riwayatPeserta(prof.peserta.id_peserta);
        setRiwayat(Array.isArray(data) ? data : []);

        if (aktif?.id_pendaftaran) {
          const status = await pembayaranApi.statusPembayaran(aktif.id_pendaftaran).catch(() => null);
          setStatusBayar(status);
        }
      }
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => {
    async function load() {
      await loadRiwayat();
      setLoading(false);
    }
    load();
  }, []);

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
          await loadRiwayat();
        }
      } catch (e) {
        console.error(e);
      }
    }, 5000);
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [qrisData]);

  async function handleBayar(tagihan: any) {
    setLoadingQris(tagihan.id_pembayaran);
    try {
      const res = await pembayaranApi.createQris(tagihan.id_pembayaran);
      setQrisData({
        qr_string: res.qr_string,
        expired_time: res.expired_time,
        nominal: tagihan.nominal,
        id: tagihan.id_pembayaran,
        id_pembayaran: tagihan.id_pembayaran,
      });
    } catch (e: any) {
      alert("Gagal memuat pembayaran QRIS: " + (e?.message ?? "Coba lagi"));
    } finally {
      setLoadingQris(null);
    }
  }

  const totalApproved = riwayat.filter((r) => r.status === "approved").reduce((acc, r) => acc + (r.nominal || 0), 0);
  const menunggu = riwayat.filter((r) => r.status === "menunggu");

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
          <h1 className="page-title">Pembayaran Lanjutan</h1>
          <p className="page-sub">Kelola pembayaran bulanan atau biaya kursus akademik Anda</p>
        </div>
      </div>

      {qrisData && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999 }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "32px", maxWidth: "360px", width: "90%", textAlign: "center", position: "relative" }}>
            <button onClick={() => setQrisData(null)} style={{ position: "absolute", top: "12px", right: "16px", background: "none", border: "none", fontSize: "1.2rem", cursor: "pointer" }}>
              ✕
            </button>
            <h3 style={{ marginTop: 0, marginBottom: "20px" }}>Scan QRIS Resmi</h3>
            <MidtransQRDisplay
              qr_string={qrisData.qr_string}
              expired_time={qrisData.expired_time}
              nominal={qrisData.nominal}
              id_pembayaran={qrisData.id_pembayaran}
              onSuccess={async () => {
                setQrisData(null);
                await loadRiwayat();
              }}
            />
          </div>
        </div>
      )}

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

      {pendaftaranAktif?.program === "ppkt" && (
        <div
          style={{
            background: statusBayar?.sudah_bayar_bulan_ini ? "#f0fdf4" : "#fff7ed",
            border: `1px solid ${statusBayar?.sudah_bayar_bulan_ini ? "#bbf7d0" : "#fed7aa"}`,
            borderRadius: "8px",
            padding: "12px 16px",
            marginBottom: "16px",
            fontSize: "14px",
            color: statusBayar?.sudah_bayar_bulan_ini ? "#166534" : "#9a3412",
          }}
        >
          {statusBayar?.sudah_bayar_bulan_ini ? (
            <>
              <strong>✓ SPP Bulan Ini Lunas.</strong> Terima kasih, pembayaran bulan {statusBayar?.bulan_ini} sudah kami terima.
            </>
          ) : (
            <>
              <strong>SPP Bulan Ini Belum Dibayar.</strong> Tagihan SPP dari bulan pertama pendaftaran hingga bulan {statusBayar?.bulan_ini || "berjalan"} otomatis muncul di "Tagihan Aktif Terkini" di bawah — silakan bayar langsung via QRIS.
            </>
          )}
        </div>
      )}

      {pendaftaranAktif?.program === "privat" && (
        <div
          style={{
            background: statusBayar?.sudah_bayar_kursus ? "#f0fdf4" : "#fff7ed",
            border: `1px solid ${statusBayar?.sudah_bayar_kursus ? "#bbf7d0" : "#fed7aa"}`,
            borderRadius: "8px",
            padding: "12px 16px",
            marginBottom: "16px",
            fontSize: "14px",
            color: statusBayar?.sudah_bayar_kursus ? "#166534" : "#9a3412",
          }}
        >
          {statusBayar?.sudah_bayar_kursus ? (
            <>
              <strong>✓ Biaya Kursus Privat Lunas.</strong> Kamu sudah bisa memilih jadwal instruktur dan melanjutkan ke pertemuan.
            </>
          ) : (
            <>
              <strong>Biaya Kursus Privat:</strong> Selesaikan pembayaran biaya kursus privat (dibayar sekaligus, tanpa cicilan) terlebih dahulu sebelum bisa memilih jadwal instruktur dan memulai pertemuan. Tagihan sudah otomatis muncul di "Tagihan Aktif Terkini" di bawah.
            </>
          )}
        </div>
      )}

      {menunggu.length > 0 && (
        <div className="card" style={{ marginBottom: "20px" }}>
          <div className="card-header">
            <span className="card-title">Tagihan Aktif Terkini ({menunggu.length})</span>
          </div>
          <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "10px" }}>
            {menunggu.map((r: any) => (
              <div key={r.id_pembayaran} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", border: "1px solid var(--border)", borderRadius: "8px", background: "var(--surface)" }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: ".9rem" }}>
                    {JENIS_LABEL[r.jenis] || r.jenis} {r.bulan_tagihan && <span>({r.bulan_tagihan})</span>}
                  </div>
                  <div style={{ fontSize: ".8rem", color: "var(--text3)" }}>{formatDate(r.tanggal_input)}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <span style={{ fontWeight: 700, color: "var(--blue)" }}>{formatRupiah(r.nominal)}</span>
                  {r.bukti_url ? (
                    <span style={{ fontSize: ".85rem", color: "var(--orange)", fontWeight: 600, padding: "4px 8px", background: "#fff7ed", borderRadius: "4px" }}>⏳ Menunggu Verifikasi Admin</span>
                  ) : (
                    <button className="btn btn-primary btn-sm" onClick={() => handleBayar(r)} disabled={loadingQris === r.id_pembayaran}>
                      {loadingQris === r.id_pembayaran ? "⏳ Loading..." : "💳 Bayar QRIS"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="stat-grid" style={{ marginBottom: "24px", display: "flex", gap: "16px" }}>
        <div className="stat-card" style={{ flex: 1, padding: "16px", border: "1px solid #eee", borderRadius: "8px" }}>
          <div className="stat-label">Total Dana Disetujui</div>
          <div className="stat-value" style={{ fontSize: "1.2rem", fontWeight: 700 }}>
            {formatRupiah(totalApproved)}
          </div>
        </div>
        <div className="stat-card" style={{ flex: 1, padding: "16px", border: "1px solid #eee", borderRadius: "8px" }}>
          <div className="stat-label">Tagihan Menunggu</div>
          <div className="stat-value" style={{ fontSize: "1.2rem", fontWeight: 700 }}>
            {menunggu.length}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Log Riwayat Seluruh Transaksi ({riwayat.length})</span>
        </div>
        <div style={{ padding: "16px 16px 0", display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <input
            type="text" placeholder="Cari no. kwitansi atau bulan..."
            className="form-input" value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: "260px" }}
          />
          <select className="form-select" style={{ maxWidth: "170px" }} value={filterJenis} onChange={(e) => setFilterJenis(e.target.value)}>
            <option value="">Semua Jenis</option>
            {Object.entries(JENIS_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
          </select>
          <select className="form-select" style={{ maxWidth: "160px" }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">Semua Status</option>
            <option value="approved">Disetujui</option>
            <option value="menunggu">Menunggu</option>
            <option value="ditolak">Ditolak</option>
          </select>
        </div>
        <div className="table-wrap" style={{ padding: "16px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: ".85rem" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "2px solid #eee" }}>
                <th style={{ padding: "8px" }}>No. Kwitansi</th>
                <th>Jenis</th>
                <th>Nominal</th>
                <th>Bulan</th>
                <th>Status</th>
                <th>Tanggal</th>
                <th style={{ textAlign: "right" }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {riwayat
                .filter((r: any) => {
                  const q = search.toLowerCase();
                  if (!q) return true;
                  return (r.nomor_kwitansi || "").toLowerCase().includes(q) || (r.bulan_tagihan || "").toLowerCase().includes(q);
                })
                .filter((r: any) => !filterJenis || r.jenis === filterJenis)
                .filter((r: any) => !filterStatus || r.status === filterStatus)
                .map((r: any) => (
                <tr key={r.id_pembayaran} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={{ padding: "8px", fontFamily: "monospace" }}>{r.nomor_kwitansi || "—"}</td>
                  <td>{JENIS_LABEL[r.jenis] || r.jenis}</td>
                  <td style={{ fontWeight: 600 }}>{formatRupiah(r.nominal)}</td>
                  <td>{r.bulan_tagihan || "—"}</td>
                  <td>{getStatusBadge(r)}</td>
                  <td>{formatDate(r.tanggal_input)}</td>
                  <td style={{ textAlign: "right" }}>
                    {r.status === "approved" && r.nomor_kwitansi && (
                      <button className="btn btn-secondary btn-sm" onClick={() => printKwitansi(r, profile?.nama || "—", pendaftaranAktif?.program)}>
                        🖨 Lihat Kwitansi
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}