import { useCallback, useEffect, useState } from "react";
import { laporanApi, pesertaApi, instrukturApi, pendaftaranApi, akunApi } from "../../lib/api";
import { formatRupiah } from "../../lib/auth";
import { useToast } from "../../components/ui/Toast";
import { GenderDistribution, AgeDistribution, PrivatTrendChart, PPKTYearlyChart, AreaChart, HorizontalBarChart, num, formatBulanShort } from "../AnalyticsCharts";

function useCountUp(target: number, duration = 900) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!target) {
      setVal(0);
      return;
    }
    let start = 0;
    const step = Math.ceil(target / (duration / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= target) {
        setVal(target);
        clearInterval(timer);
      } else setVal(start);
    }, 16);
    return () => clearInterval(timer);
  }, [target]);
  return val;
}

function StatCard({ label, value, sub, color, icon }: any) {
  const animated = useCountUp(value);
  return (
    <div
      style={{
        background: `${color}14`,
        border: `1px solid ${color}33`,
        borderRadius: "16px",
        padding: "18px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
      }}
    >
      <div
        style={{
          width: "36px",
          height: "36px",
          borderRadius: "10px",
          background: color,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width="17" height="17" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d={icon} />
        </svg>
      </div>
      <div style={{ fontSize: ".72rem", color: "var(--text3)", fontWeight: 600, letterSpacing: ".03em", textTransform: "uppercase" }}>{label}</div>
      <div style={{ fontSize: "1.7rem", fontWeight: 900, color: "var(--text1)", lineHeight: 1 }}>{animated.toLocaleString("id-ID")}</div>
      <div style={{ fontSize: ".72rem", color: "var(--text3)" }}>{sub}</div>
    </div>
  );
}

function TTDManageModal({ profile, uploadingTTD, onUpload, onClose }: { profile: any; uploadingTTD: boolean; onUpload: (f: File) => void; onClose: () => void }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(0,0,0,0.7)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "var(--card)",
          borderRadius: "20px",
          padding: "32px",
          boxShadow: "0 24px 80px rgba(0,0,0,0.4)",
          maxWidth: "480px",
          width: "100%",
          position: "relative",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: "16px",
            right: "16px",
            background: "var(--border)",
            border: "none",
            borderRadius: "50%",
            width: "32px",
            height: "32px",
            cursor: "pointer",
            fontSize: "1rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--text1)",
          }}
        >
          ✕
        </button>
        <div style={{ fontSize: ".9rem", fontWeight: 700, color: "var(--text1)", marginBottom: "6px" }}>Tanda Tangan Digital Pimpinan</div>
        <p style={{ fontSize: ".78rem", color: "var(--text3)", marginBottom: "20px" }}>TTD ini otomatis dipakai pada sertifikat peserta yang lulus dan laporan PDF (halaman Laporan).</p>

        {profile?.ttd_url ? (
          <>
            <div
              style={{
                background: "#fff",
                borderRadius: "12px",
                padding: "24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid var(--border)",
                minHeight: "160px",
              }}
            >
              <img src={profile.ttd_url} alt="TTD Pimpinan" style={{ maxWidth: "100%", maxHeight: "200px", objectFit: "contain" }} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "16px", flexWrap: "wrap" }}>
              <div className="badge badge-green">✓ TTD sudah diupload</div>
              <label className="btn btn-secondary btn-sm" style={{ cursor: "pointer", marginLeft: "auto" }}>
                {uploadingTTD ? "⏳ Mengupload..." : "↺ Ganti TTD"}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  style={{ display: "none" }}
                  disabled={uploadingTTD}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUpload(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </>
        ) : (
          <div>
            <div className="badge badge-amber" style={{ marginBottom: "12px", width: "fit-content" }}>
              ⚠ TTD belum diupload
            </div>
            <label className="btn btn-primary" style={{ cursor: "pointer", display: "inline-block" }}>
              {uploadingTTD ? "⏳ Mengupload..." : "⬆ Upload TTD Pimpinan"}
              <input
                type="file"
                accept=".jpg,.jpeg,.png"
                style={{ display: "none" }}
                disabled={uploadingTTD}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUpload(f);
                  e.target.value = "";
                }}
              />
            </label>
            <p style={{ fontSize: ".74rem", color: "var(--text3)", marginTop: "8px" }}>Format: JPG, PNG · Maks 2MB</p>
          </div>
        )}
      </div>
    </div>
  );
}

function SectionTitle({ children, sub }: any) {
  return (
    <div style={{ marginBottom: "16px" }}>
      <div style={{ fontSize: ".95rem", fontWeight: 800, color: "var(--text1)", letterSpacing: "-.01em" }}>{children}</div>
      {sub && <div style={{ fontSize: ".75rem", color: "var(--text3)", marginTop: "2px" }}>{sub}</div>}
    </div>
  );
}

function extractTahun(bulanStr: any): string | null {
  if (!bulanStr) return null;
  const m = String(bulanStr).match(/(\d{4})/);
  return m ? m[1] : null;
}

function programOf(p: any): string | null {
  if (typeof p?.program === "string") return p.program;
  if (p?.jenis_program) return p.jenis_program;
  if (p?.program?.jenis) return p.program.jenis;
  return null;
}

function rangeLabel(data: any[], key: string): string {
  if (data.length === 0) return "Belum ada data";
  if (data.length === 1) return `Tahun ${data[0][key]}`;
  return `${data[0][key]}–${data[data.length - 1][key]}`;
}

const STATUS_LABELS: Record<string, string> = {
  menunggu_pembayaran: "Menunggu Pembayaran",
  aktif: "Aktif",
  selesai: "Selesai",
  batal: "Batal",
};
const STATUS_COLORS: Record<string, string> = {
  menunggu_pembayaran: "#f59e0b",
  aktif: "#3b82f6",
  selesai: "#10b981",
  batal: "#ef4444",
};

export default function PimpinanDashboard() {
  const [summary, setSummary] = useState<any>(null);
  const [pendapatanBulan, setPendapatanBulan] = useState<any[]>([]);
  const [pendapatanTahunRaw, setPendapatanTahunRaw] = useState<any[]>([]);
  const [pendTahun, setPendTahun] = useState<any[]>([]);
  const [stats, setStats] = useState({ peserta: 0, instruktur: 0, aktif: 0, selesai: 0, ppkt: 0, privat: 0 });
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [realtime, setRealtime] = useState<any>(null);
  const [uploadingTTD, setUploadingTTD] = useState(false);
  const [showTTD, setShowTTD] = useState(false);

  const [pesertaList, setPesertaList] = useState<any[]>([]);
  const [pendaftaranList, setPendaftaranList] = useState<any[]>([]);

  const { showToast } = useToast();

  const load = useCallback(async (silent = false) => {
    try {
      const [sum, dptBulan, rt, pTahun, dptTahun, mhs, ins, pend, prof] = await Promise.all([
        laporanApi.summary().catch(() => null),
        laporanApi.pendapatanPerBulan().catch(() => []),
        laporanApi.realtime().catch(() => null),
        laporanApi.pendaftaranPerTahun?.().catch(() => []) ?? Promise.resolve([]),
        laporanApi.pendapatanPerTahun?.().catch(() => []) ?? Promise.resolve([]),
        pesertaApi.findAll().catch(() => []),
        instrukturApi.findAll().catch(() => []),
        pendaftaranApi.findAll().catch(() => []),
        akunApi.profile().catch(() => null),
      ]);

      setSummary(sum);
      setPendapatanBulan(Array.isArray(dptBulan) ? dptBulan : []);
      setPendapatanTahunRaw(Array.isArray(dptTahun) ? dptTahun : []);
      setRealtime(rt);
      setPendTahun(Array.isArray(pTahun) ? pTahun : []);
      setProfile(prof);

      const pendList = pend || [];
      const mhsList = mhs || [];
      setPesertaList(mhsList);
      setPendaftaranList(pendList);

      setStats({
        peserta: mhsList.length,
        instruktur: (ins || []).length,
        aktif: pendList.filter((p: any) => p.status === "aktif").length,
        selesai: pendList.filter((p: any) => p.status === "selesai").length,
        ppkt: pendList.filter((p: any) => programOf(p) === "ppkt").length,
        privat: pendList.filter((p: any) => programOf(p) === "privat").length,
      });
      setLastUpdated(rt?.timestamp ? new Date(rt.timestamp) : new Date());
    } catch (e) {
      console.error(e);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(() => load(true), 30_000);
    return () => clearInterval(interval);
  }, [load]);

  async function handleUploadTTD(file: File) {
    setUploadingTTD(true);
    try {
      await akunApi.uploadTTDPimpinan(file);
      showToast("TTD berhasil diupload");
      const prof = await akunApi.profile();
      setProfile(prof);
    } catch (e: any) {
      showToast(e.message, "error");
    } finally {
      setUploadingTTD(false);
    }
  }

  if (loading)
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );

  const C_PPKT = "#6366f1";
  const C_PRIVAT = "#f59e0b";
  const C_GREEN = "#10b981";
  const C_BLUE = "#3b82f6";
  const C_PURPLE = "#a855f7";
  const C_RED = "#ef4444";

  const pendTahun5 = pendTahun.slice(-5);

  const pendapatanTrend12 = pendapatanBulan
    .filter((b: any) => b?.bulan)
    .map((b: any) => {
      const totalPpkt = num(b.total_ppkt);
      const totalPrivat = num(b.total_privat);
      const totalField = num(b.total);
      const total = totalField > 0 ? totalField : totalPpkt + totalPrivat;
      return { bulanRaw: String(b.bulan), bulan: formatBulanShort(b.bulan), total };
    })
    .sort((a, b) => a.bulanRaw.localeCompare(b.bulanRaw))
    .slice(-12);

  const pendapatanTahunMap = new Map<string, number>();
  for (const b of pendapatanTahunRaw) {
    const th = String(b.tahun ?? "").trim();
    if (!th) continue;
    pendapatanTahunMap.set(th, num(b.total));
  }
  const currentYear = new Date().getFullYear();
  const pendapatanTahun5 = Array.from({ length: 5 }, (_, i) => {
    const tahun = String(currentYear - 4 + i);
    return { label: tahun, value: pendapatanTahunMap.get(tahun) || 0, color: C_GREEN };
  });

  const statusCountsMap: Record<string, number> = {};
  for (const p of pendaftaranList) {
    const s = p?.status || "lainnya";
    statusCountsMap[s] = (statusCountsMap[s] || 0) + 1;
  }
  const statusCounts = Object.entries(statusCountsMap)
    .map(([status, value]) => ({ label: STATUS_LABELS[status] || status, value, color: STATUS_COLORS[status] || "#9ca3af" }))
    .sort((a, b) => b.value - a.value);

  const dokumenCounts = [0, 0, 0, 0, 0];
  for (const m of pesertaList) {
    const dok = [m.ktp_url, m.kk_url, m.ijazah_url, m.pas_foto_url].filter(Boolean).length;
    dokumenCounts[dok]++;
  }
  const dokumenBuckets = dokumenCounts.map((value, i) => ({
    label: `${i}/4 Dokumen`,
    value,
    color: i === 4 ? C_GREEN : i === 0 ? C_RED : "#f59e0b",
  }));

  return (
    <>
      {showTTD && <TTDManageModal profile={profile} uploadingTTD={uploadingTTD} onUpload={handleUploadTTD} onClose={() => setShowTTD(false)} />}

      <div className="page-header" style={{ marginBottom: "28px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}>
        <div>
          <h1 className="page-title" style={{ fontSize: "1.5rem", fontWeight: 900, letterSpacing: "-.02em" }}>
            Dashboard Pimpinan
          </h1>
          <p className="page-sub" style={{ marginTop: "2px" }}>
            Ringkasan kinerja LKP Palapa Computer
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {realtime && (
            <span style={{ fontSize: ".75rem", color: "var(--green, #10b981)", fontWeight: 600, display: "flex", alignItems: "center", gap: "4px" }}>
              🟢 Live: {realtime.aktif} aktif · {realtime.totalPendaftar} total pendaftar
            </span>
          )}
          {lastUpdated && <span style={{ fontSize: ".75rem", color: "var(--text3)" }}>↻ {lastUpdated.toLocaleTimeString("id-ID")}</span>}
          <button className="btn btn-secondary btn-sm" onClick={() => load(false)} style={{ cursor: "pointer" }}>
            Refresh
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowTTD(true)} style={{ cursor: "pointer" }}>
            {profile?.ttd_url ? "TTD Pimpinan" : "Upload TTD Pimpinan"}
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "14px", marginBottom: "24px" }}>
        <StatCard label="Total Peserta" value={stats.peserta} sub="Terdaftar" color={C_BLUE} icon="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2 M9 11a4 4 0 100-8 4 4 0 000 8z M23 21v-2a4 4 0 00-3-3.87 M16 3.13a4 4 0 010 7.75" />
        <StatCard label="Peserta PPKT" value={stats.ppkt} sub="Program PPKT" color={C_PPKT} icon="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
        <StatCard label="Peserta Privat" value={stats.privat} sub="Program Privat" color={C_PRIVAT} icon="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        <StatCard label="Total Instruktur" value={stats.instruktur} sub="Terdaftar" color={C_GREEN} icon="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2 M12 11a4 4 0 100-8 4 4 0 000 8z" />
        <StatCard
          label="Peserta Aktif"
          value={stats.aktif}
          sub="Sedang belajar"
          color={C_PURPLE}
          icon="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
        />
        <StatCard label="Program Selesai" value={stats.selesai} sub="Sudah lulus" color={C_RED} icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 12h6M9 16h4" />
      </div>

      {summary && (
        <div style={{ display: "grid", gridTemplateColumns: "260px 1fr 1fr", gap: "14px", marginBottom: "24px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="card" style={{ borderRadius: "16px", padding: "20px", background: `${C_GREEN}12`, border: `1px solid ${C_GREEN}30` }}>
              <div style={{ fontSize: ".72rem", color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".05em", fontWeight: 700, marginBottom: "8px" }}>
                Total Pendapatan
              </div>
              <div style={{ fontSize: "1.4rem", fontWeight: 900, color: C_GREEN, lineHeight: 1 }}>{formatRupiah(num(summary.total_pendapatan))}</div>
              <div style={{ fontSize: ".72rem", color: "var(--text3)", marginTop: "6px" }}>Pembayaran disetujui</div>
            </div>
            <div className="card" style={{ borderRadius: "16px", padding: "20px", background: `${C_BLUE}12`, border: `1px solid ${C_BLUE}30` }}>
              <div style={{ fontSize: ".72rem", color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".05em", fontWeight: 700, marginBottom: "8px" }}>
                Pendaftaran Bulan Ini
              </div>
              <div style={{ fontSize: "1.4rem", fontWeight: 900, color: C_BLUE, lineHeight: 1 }}>{num(summary.pendaftaran_bulan_ini)}</div>
              <div style={{ fontSize: ".72rem", color: "var(--text3)", marginTop: "6px" }}>Peserta baru</div>
            </div>
          </div>
          <div className="card" style={{ borderRadius: "16px", padding: "20px" }}>
            <SectionTitle sub="12 bulan terakhir">Pendapatan Bulanan</SectionTitle>
            <AreaChart data={pendapatanTrend12} valueKey="total" labelKey="bulan" color={C_GREEN} height={200} formatValue={(v: number) => formatRupiah(v)} />
          </div>
          <div className="card" style={{ borderRadius: "16px", padding: "20px" }}>
            <SectionTitle sub={rangeLabel(pendapatanTahun5, "label")}>Pendapatan per Tahun</SectionTitle>
            <HorizontalBarChart data={pendapatanTahun5} color={C_GREEN} formatValue={(v: number) => formatRupiah(v)} />
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "24px" }}>
        <div className="card" style={{ borderRadius: "16px" }}>
          <div className="card-header">
            <SectionTitle sub="Untuk menentukan target promosi & materi kursus">Distribusi Gender</SectionTitle>
          </div>
          <div className="card-body">
            <GenderDistribution pesertaList={pesertaList} />
          </div>
        </div>

        <div className="card" style={{ borderRadius: "16px" }}>
          <div className="card-header">
            <SectionTitle sub="Untuk menentukan kelompok usia target">Distribusi Usia</SectionTitle>
          </div>
          <div className="card-body">
            <AgeDistribution pesertaList={pesertaList} />
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "24px" }}>
        <div className="card" style={{ borderRadius: "16px" }}>
          <div className="card-header">
            <SectionTitle sub="Semua pendaftaran yang tercatat">Status Pendaftaran</SectionTitle>
          </div>
          <div className="card-body">
            <HorizontalBarChart data={statusCounts} />
          </div>
        </div>

        <div className="card" style={{ borderRadius: "16px" }}>
          <div className="card-header">
            <SectionTitle sub="KTP, KK, Ijazah, Pas Foto">Kelengkapan Dokumen Peserta</SectionTitle>
          </div>
          <div className="card-body">
            <HorizontalBarChart data={dokumenBuckets} />
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "24px" }}>
        <div className="card" style={{ borderRadius: "16px" }}>
          <div className="card-header">
            <SectionTitle sub="Per bulan/tahun — untuk Privat yang tidak berbasis periode">Pendaftaran Privat</SectionTitle>
          </div>
          <div className="card-body">
            <PrivatTrendChart pendaftaranList={pendaftaranList} color={C_PRIVAT} />
          </div>
        </div>

        <div className="card" style={{ borderRadius: "16px" }}>
          <div className="card-header">
            <SectionTitle sub="Per angkatan/tahun">Pendaftaran PPKT</SectionTitle>
          </div>
          <div className="card-body">
            <PPKTYearlyChart pendTahun={pendTahun5} color={C_PPKT} />
          </div>
        </div>
      </div>
    </>
  );
}