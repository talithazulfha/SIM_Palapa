import { useEffect, useState } from "react";
import { laporanApi, pendaftaranApi, pesertaApi, instrukturApi, akunApi } from "../../lib/api";
import { formatRupiah, formatDate, STATUS_LABEL, STATUS_COLOR } from "../../lib/auth";
import { exportLaporanPPKT, exportLaporanPrivat, exportLaporanKeuangan, previewLaporanPPKT, previewLaporanPrivat, previewLaporanKeuangan, type PesertaRow, type TransaksiRow } from "../../lib/pdfReportGenerator";
import { parseTanggal, num } from "../AnalyticsCharts";

declare const XLSX: any;

async function ensureXLSX(): Promise<any> {
  if (typeof XLSX !== "undefined") return XLSX;
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
    s.onload = () => resolve((window as any).XLSX);
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function downloadExcel(sheets: { name: string; data: any[] }[], filename: string) {
  const xl = await ensureXLSX();
  const wb = xl.utils.book_new();
  for (const { name, data } of sheets) {
    const ws = xl.utils.json_to_sheet(data);
    if (data.length > 0) {
      const cols = Object.keys(data[0]).map((k) => ({
        wch: Math.max(k.length, ...data.map((r: any) => String(r[k] ?? "").length)) + 2,
      }));
      ws["!cols"] = cols;
    }
    xl.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  }
  xl.writeFile(wb, filename);
}

function ExportBtn({ label, onClick, loading }: { label: string; onClick: () => void; loading: boolean }) {
  return (
    <button className="btn btn-secondary btn-sm" onClick={onClick} disabled={loading} style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: ".8rem" }}>
      {loading ? (
        <span style={{ width: "12px", height: "12px", border: "2px solid var(--border)", borderTopColor: "var(--blue)", borderRadius: "50%", display: "inline-block", animation: "spin 0.7s linear infinite" }} />
      ) : (
        <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a1 1 0 001 1h14a1 1 0 001-1v-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {label}
    </button>
  );
}

function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div style={{ position: "relative", width: "220px" }}>
      <svg width="14" height="14" fill="none" stroke="var(--text3)" strokeWidth="2" viewBox="0 0 24 24" style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
        <circle cx="11" cy="11" r="8" />
        <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
      </svg>
      <input type="text" className="form-input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} style={{ width: "100%", paddingLeft: "30px" }} />
    </div>
  );
}

function matchSearch(text: any, q: string): boolean {
  if (!q) return true;
  return String(text ?? "")
    .toLowerCase()
    .includes(q.trim().toLowerCase());
}

export default function PimpinanLaporanPage() {
  const [activeTab, setActiveTab] = useState<"pendaftaran" | "keuangan" | "peserta" | "cetak">("pendaftaran");
  const [summary, setSummary] = useState<any>(null);
  const [pendaftaran, setPendaftaran] = useState<any[]>([]);
  const [pesertaList, setPesertaList] = useState<any[]>([]);
  const [instrukturList, setInstrukturList] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [instrukturPrivatMap, setInstrukturPrivatMap] = useState<Map<number, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [filterProg, setFilterProg] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterDokumen, setFilterDokumen] = useState("");
  const [bulanDari, setBulanDari] = useState("");
  const [bulanSampai, setBulanSampai] = useState("");
  const [exportProgramPDF, setExportProgramPDF] = useState<"ppkt" | "privat" | "semua">("semua");

  const [searchPend, setSearchPend] = useState("");
  const [searchPeserta, setSearchPeserta] = useState("");
  const [searchInstruktur, setSearchInstruktur] = useState("");

  // Data keuangan: diambil dari endpoint yang sama dengan Laporan Keuangan (exportKeuangan)
  // supaya angka & filter tab ini selalu konsisten dengan yang tampil di Cetak PDF / Export Excel.
  const [keuanganRows, setKeuanganRows] = useState<any[]>([]);
  const [loadingKeuangan, setLoadingKeuangan] = useState(false);

  const [exportingPend, setExportingPend] = useState(false);
  const [exportingKeu, setExportingKeu] = useState(false);
  const [exportingSDM, setExportingSDM] = useState(false);
  const [exportingPDF, setExportingPDF] = useState<string | null>(null);

  const [previewJenis, setPreviewJenis] = useState<"ppkt" | "privat" | "keuangan" | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [sum, pend, mhs, ins, prof, instrukturPrivat] = await Promise.all([
          laporanApi.summary().catch(() => null),
          pendaftaranApi.findAll().catch(() => []),
          pesertaApi.findAll().catch(() => []),
          instrukturApi.findAll().catch(() => []),
          akunApi.profile().catch(() => null),
          laporanApi.instrukturPrivatAktif().catch(() => []),
        ]);
        setSummary(sum);
        setPendaftaran(Array.isArray(pend) ? pend : []);
        setPesertaList(Array.isArray(mhs) ? mhs : []);
        setInstrukturList(Array.isArray(ins) ? ins : []);
        setProfile(prof);
        setInstrukturPrivatMap(new Map(instrukturPrivat.map((r: any) => [r.pendaftaran_id, r.nama_instruktur])));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // Muat ulang data keuangan setiap kali tab keuangan dibuka atau filter tanggal berubah,
  // langsung dari server (bukan filter manual di client) supaya filter benar-benar berfungsi.
  useEffect(() => {
    if (activeTab !== "keuangan") return;
    let cancelled = false;
    async function loadKeuangan() {
      setLoadingKeuangan(true);
      try {
        const rows = await laporanApi.exportKeuangan(bulanDari || undefined, bulanSampai || undefined);
        if (!cancelled) setKeuanganRows(Array.isArray(rows) ? rows : []);
      } catch (e) {
        console.error(e);
        if (!cancelled) setKeuanganRows([]);
      } finally {
        if (!cancelled) setLoadingKeuangan(false);
      }
    }
    loadKeuangan();
    return () => {
      cancelled = true;
    };
  }, [activeTab, bulanDari, bulanSampai]);

  function setPreview(jenis: typeof previewJenis, url: string) {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    setPreviewJenis(jenis);
  }

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, []);

  function closePreview() {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setPreviewJenis(null);
  }

  async function handleExportPendaftaran() {
    setExportingPend(true);
    try {
      const rows = await laporanApi.exportPendaftaran(filterProg || undefined, filterStatus || undefined);
      const tgl = new Date().toISOString().slice(0, 10);
      await downloadExcel([{ name: "Pendaftaran", data: Array.isArray(rows) ? rows : [] }], `laporan-pendaftaran-${tgl}.xlsx`);
    } catch (e: any) {
      alert("Gagal export: " + (e.message || "Coba lagi"));
    } finally {
      setExportingPend(false);
    }
  }

  async function handleExportKeuangan() {
    setExportingKeu(true);
    try {
      const rows = await laporanApi.exportKeuangan(bulanDari || undefined, bulanSampai || undefined);
      const tgl = new Date().toISOString().slice(0, 10);
      await downloadExcel([{ name: "Keuangan", data: Array.isArray(rows) ? rows : [] }], `laporan-keuangan-${tgl}.xlsx`);
    } catch (e: any) {
      alert("Gagal export: " + (e.message || "Coba lagi"));
    } finally {
      setExportingKeu(false);
    }
  }

  async function handleExportSDM() {
    setExportingSDM(true);
    try {
      const res = await laporanApi.exportSDM();
      const tgl = new Date().toISOString().slice(0, 10);
      await downloadExcel(
        [
          { name: "Peserta", data: res.peserta || [] },
          { name: "Instruktur", data: res.instruktur || [] },
        ],
        `laporan-sdm-${tgl}.xlsx`,
      );
    } catch (e: any) {
      alert("Gagal export: " + (e.message || "Coba lagi"));
    } finally {
      setExportingSDM(false);
    }
  }

  async function handleExportPPKT() {
    setExportingPDF("ppkt");
    try {
      const rows: PesertaRow[] = pendaftaran
        .filter((p: any) => p.program === "ppkt")
        .map((p: any, i: number) => ({
          no: i + 1,
          no_bp: p.nomor_identitas,
          nama: p.peserta?.akun?.nama,
          tempat_tanggal_lahir: p.peserta?.tempat_lahir && p.peserta?.tanggal_lahir ? `${p.peserta.tempat_lahir}, ${new Date(p.peserta.tanggal_lahir).toLocaleDateString("id-ID")}` : "-",
          asal_sekolah: p.peserta?.asal_sekolah,
          no_hp: p.peserta?.akun?.no_hp,
          alamat: p.peserta?.alamat,
          status: p.status,
        }));
      await exportLaporanPPKT(rows, { ttdUrl: profile?.ttd_url, namaPimpinan: profile?.nama });
    } catch (e: any) {
      alert("Gagal export laporan PPKT: " + e.message);
    } finally {
      setExportingPDF(null);
    }
  }

  async function handleExportPrivat() {
    setExportingPDF("privat");
    try {
      const rows: PesertaRow[] = pendaftaran
        .filter((p: any) => p.program === "privat")
        .map((p: any, i: number) => ({
          no: i + 1,
          nama: p.peserta?.akun?.nama,
          no_hp: p.peserta?.akun?.no_hp,
          alamat: p.peserta?.alamat,
          tanggal_mulai: p.tanggal_daftar ? new Date(p.tanggal_daftar).toLocaleDateString("id-ID") : "-",
          instruktur: instrukturPrivatMap.get(p.id_pendaftaran) || "-",
          status: p.status,
        }));
      await exportLaporanPrivat(rows, { ttdUrl: profile?.ttd_url, namaPimpinan: profile?.nama });
    } catch (e: any) {
      alert("Gagal export laporan Privat: " + e.message);
    } finally {
      setExportingPDF(null);
    }
  }

  function keuanganRowsToTransaksi(raw: any[]): TransaksiRow[] {
    return raw
      .filter((r) => (exportProgramPDF === "semua" ? true : r.Program?.toLowerCase() === exportProgramPDF))
      .map((r) => ({
        tanggal: r.Tanggal_Approved,
        nama_peserta: r.Nama,
        jenis_program: r.Program?.toLowerCase() as "ppkt" | "privat",
        keterangan: `${r.Jenis}${r.Bulan_Tagihan ? ` — ${r.Bulan_Tagihan}` : ""}`,
        jumlah: num(r.Nominal),
        status: "disetujui",
      }));
  }

  async function handleExportKeuanganPDF() {
    setExportingPDF("keuangan");
    try {
      const raw: any[] = await laporanApi.exportKeuangan(bulanDari || undefined, bulanSampai || undefined);
      const rows = keuanganRowsToTransaksi(raw);
      await exportLaporanKeuangan(rows, {
        program: exportProgramPDF,
        periodeAwal: bulanDari || undefined,
        periodeAkhir: bulanSampai || undefined,
        ttdUrl: profile?.ttd_url,
        namaPimpinan: profile?.nama,
      });
    } catch (e: any) {
      alert("Gagal export laporan keuangan: " + e.message);
    } finally {
      setExportingPDF(null);
    }
  }

  async function handlePreviewPPKT() {
    setLoadingPreview(true);
    try {
      const rows: PesertaRow[] = pendaftaran
        .filter((p: any) => p.program === "ppkt")
        .map((p: any, i: number) => ({
          no: i + 1,
          no_bp: p.nomor_identitas,
          nama: p.peserta?.akun?.nama,
          tempat_tanggal_lahir: p.peserta?.tempat_lahir && p.peserta?.tanggal_lahir ? `${p.peserta.tempat_lahir}, ${new Date(p.peserta.tanggal_lahir).toLocaleDateString("id-ID")}` : "-",
          asal_sekolah: p.peserta?.asal_sekolah,
          no_hp: p.peserta?.akun?.no_hp,
          alamat: p.peserta?.alamat,
          status: p.status,
        }));
      const url = await previewLaporanPPKT(rows, { ttdUrl: profile?.ttd_url, namaPimpinan: profile?.nama });
      setPreview("ppkt", url);
    } catch (e: any) {
      alert("Gagal membuat preview PPKT: " + e.message);
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handlePreviewPrivat() {
    setLoadingPreview(true);
    try {
      const rows: PesertaRow[] = pendaftaran
        .filter((p: any) => p.program === "privat")
        .map((p: any, i: number) => ({
          no: i + 1,
          nama: p.peserta?.akun?.nama,
          no_hp: p.peserta?.akun?.no_hp,
          alamat: p.peserta?.alamat,
          tanggal_mulai: p.tanggal_daftar ? new Date(p.tanggal_daftar).toLocaleDateString("id-ID") : "-",
          instruktur: instrukturPrivatMap.get(p.id_pendaftaran) || "-",
          status: p.status,
        }));
      const url = await previewLaporanPrivat(rows, { ttdUrl: profile?.ttd_url, namaPimpinan: profile?.nama });
      setPreview("privat", url);
    } catch (e: any) {
      alert("Gagal membuat preview Privat: " + e.message);
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handlePreviewKeuanganPDF() {
    setLoadingPreview(true);
    try {
      const raw: any[] = await laporanApi.exportKeuangan(bulanDari || undefined, bulanSampai || undefined);
      const rows = keuanganRowsToTransaksi(raw);
      const url = await previewLaporanKeuangan(rows, {
        program: exportProgramPDF,
        periodeAwal: bulanDari || undefined,
        periodeAkhir: bulanSampai || undefined,
        ttdUrl: profile?.ttd_url,
        namaPimpinan: profile?.nama,
      });
      setPreview("keuangan", url);
    } catch (e: any) {
      alert("Gagal membuat preview keuangan: " + e.message);
    } finally {
      setLoadingPreview(false);
    }
  }

  const filteredPend = pendaftaran.filter(
    (p) =>
      (!filterProg || p.program === filterProg) &&
      (!filterStatus || p.status === filterStatus) &&
      (matchSearch(p.peserta?.akun?.nama, searchPend) || matchSearch(p.nomor_identitas, searchPend) || matchSearch(p.peserta?.akun?.no_hp, searchPend)),
  );

  const filteredPeserta = pesertaList.filter((m) => {
    const dok = [m.ktp_url, m.kk_url, m.ijazah_url, m.pas_foto_url].filter(Boolean).length;
    if (filterDokumen === "lengkap" && dok !== 4) return false;
    if (filterDokumen === "belum" && dok === 4) return false;
    return matchSearch(m.akun?.nama, searchPeserta) || matchSearch(m.akun?.no_hp, searchPeserta);
  });

  const filteredInstruktur = instrukturList.filter((ins) => matchSearch(ins.akun?.nama, searchInstruktur) || matchSearch(ins.akun?.no_hp, searchInstruktur));

  // Ringkasan tabel keuangan (dikelompokkan per bulan) dari data transaksi yang sama
  // dengan yang dipakai untuk Cetak PDF / Export Excel Laporan Keuangan.
  //
  // PENTING: pengelompokan sekarang berdasarkan TANGGAL TRANSAKSI DISETUJUI
  // (`Tanggal_Approved`), bukan `Bulan_Tagihan`. Field `Bulan_Tagihan` bisa berisi
  // placeholder seperti "-" untuk transaksi yang tidak berbasis periode/tagihan bulanan
  // (mis. privat), sehingga sebelumnya muncul baris bulan "-" tersendiri di tabel.
  // Dengan mengelompokkan dari tanggal approve, setiap transaksi otomatis masuk ke
  // bulan yang benar sesuai kapan biaya itu tercatat.
  const keuanganPerBulan = (() => {
    const map = new Map<string, { total: number; count: number }>();
    for (const r of keuanganRows) {
      const tgl = parseTanggal(r.Tanggal_Approved);
      const bulanKey = tgl ? `${tgl.getFullYear()}-${String(tgl.getMonth() + 1).padStart(2, "0")}` : "Lainnya";
      const cur = map.get(bulanKey) || { total: 0, count: 0 };
      cur.total += num(r.Nominal);
      cur.count += 1;
      map.set(bulanKey, cur);
    }
    return Array.from(map.entries())
      .map(([bulan, v]) => ({ bulan, total: v.total, jumlah_transaksi: v.count }))
      .sort((a, b) => a.bulan.localeCompare(b.bulan));
  })();

  const totalKeuangan = keuanganRows.reduce((s, r) => s + num(r.Nominal), 0);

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
          <h1 className="page-title">Laporan</h1>
          <p className="page-sub">Data lengkap operasional LKP Palapa Computer</p>
        </div>
      </div>

      {summary && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "Total Pendapatan", value: formatRupiah(num(summary.total_pendapatan)), color: "var(--green)" },
            { label: "Peserta Aktif", value: num(summary.total_aktif), color: "var(--blue)" },
            { label: "Pendaftaran Bulan Ini", value: num(summary.pendaftaran_bulan_ini), color: "var(--purple)" },
            { label: "Peserta Selesai", value: num(summary.total_selesai), color: "var(--amber)" },
          ].map((s) => (
            <div key={s.label} className="card" style={{ padding: "16px 20px" }}>
              <div className="stat-label">{s.label}</div>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: "1.3rem", fontWeight: 700, color: s.color, marginTop: "6px" }}>{s.value}</div>
            </div>
          ))}
        </div>
      )}

      <div className="tabs">
        <button className={`tab ${activeTab === "pendaftaran" ? "active" : ""}`} onClick={() => setActiveTab("pendaftaran")}>
          Pendaftaran
        </button>
        <button className={`tab ${activeTab === "keuangan" ? "active" : ""}`} onClick={() => setActiveTab("keuangan")}>
          Keuangan
        </button>
        <button className={`tab ${activeTab === "peserta" ? "active" : ""}`} onClick={() => setActiveTab("peserta")}>
          SDM
        </button>
        <button className={`tab ${activeTab === "cetak" ? "active" : ""}`} onClick={() => setActiveTab("cetak")}>
          Cetak PDF
        </button>
      </div>

      {activeTab === "pendaftaran" && (
        <>
          <div style={{ display: "flex", gap: "10px", marginBottom: "16px", flexWrap: "wrap", alignItems: "center" }}>
            <select className="form-select" style={{ width: "auto" }} value={filterProg} onChange={(e) => setFilterProg(e.target.value)}>
              <option value="">Semua Program</option>
              <option value="ppkt">PPKT</option>
              <option value="privat">Privat</option>
            </select>
            <select className="form-select" style={{ width: "auto" }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="">Semua Status</option>
              <option value="menunggu_pembayaran">Menunggu Pembayaran</option>
              <option value="aktif">Aktif</option>
              <option value="selesai">Selesai</option>
              <option value="batal">Batal</option>
            </select>
            <SearchInput value={searchPend} onChange={setSearchPend} placeholder="Cari nama / no. identitas..." />
            <span style={{ fontSize: ".84rem", color: "var(--text3)", display: "flex", alignItems: "center" }}>{filteredPend.length} data</span>
            <div style={{ marginLeft: "auto" }}>
              <ExportBtn label="Export Excel" loading={exportingPend} onClick={handleExportPendaftaran} />
            </div>
          </div>

          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>No. Identitas</th>
                    <th>Peserta</th>
                    <th>Program</th>
                    <th>Status</th>
                    <th>Sertifikat</th>
                    <th>Tanggal Daftar</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPend.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", color: "var(--text3)", padding: "32px" }}>
                        Tidak ada data
                      </td>
                    </tr>
                  ) : (
                    filteredPend.map((p: any) => (
                      <tr key={p.id_pendaftaran}>
                        <td style={{ fontFamily: "monospace", fontSize: ".78rem", fontWeight: 600 }}>{p.nomor_identitas || "—"}</td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{p.peserta?.akun?.nama}</div>
                          <div style={{ fontSize: ".74rem", color: "var(--text3)" }}>{p.peserta?.akun?.no_hp}</div>
                        </td>
                        <td>
                          <span className={`badge ${p.program === "ppkt" ? "badge-blue" : "badge-purple"}`}>{p.program?.toUpperCase()}</span>
                        </td>
                        <td>
                          <span className={`badge ${STATUS_COLOR[p.status] || "badge-gray"}`}>{STATUS_LABEL[p.status] || p.status}</span>
                        </td>
                        <td>{p.sertifikat_generated ? <span className="badge badge-green">✓ Terbit</span> : <span className="badge badge-gray">Belum</span>}</td>
                        <td style={{ fontSize: ".78rem", color: "var(--text3)" }}>{formatDate(p.tanggal_daftar)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === "keuangan" && (
        <>
          <div style={{ display: "flex", gap: "10px", marginBottom: "16px", flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: ".84rem", color: "var(--text2)" }}>
              <span>Dari</span>
              <input type="month" className="form-input" style={{ width: "auto" }} value={bulanDari} onChange={(e) => setBulanDari(e.target.value)} />
              <span>s/d</span>
              <input type="month" className="form-input" style={{ width: "auto" }} value={bulanSampai} onChange={(e) => setBulanSampai(e.target.value)} />
            </div>
            <span style={{ fontSize: ".84rem", color: "var(--text3)" }}>{loadingKeuangan ? "Memuat..." : `${keuanganRows.length} transaksi`}</span>
            <div style={{ marginLeft: "auto" }}>
              <ExportBtn label="Export Excel" loading={exportingKeu} onClick={handleExportKeuangan} />
            </div>
          </div>

          <div className="card" style={{ marginBottom: "16px" }}>
            <div style={{ padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="stat-label">Total Pendapatan (sesuai filter)</span>
              <span style={{ fontFamily: "'Fraunces', serif", fontSize: "1.2rem", fontWeight: 700, color: "var(--green)" }}>{formatRupiah(totalKeuangan)}</span>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">Pendapatan per Bulan</span>
            </div>
            {loadingKeuangan ? (
              <div className="loading" style={{ padding: "40px" }}>
                <div className="spinner" />
              </div>
            ) : keuanganPerBulan.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">💰</div>
                <div className="empty-text">Tidak ada data keuangan</div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Bulan</th>
                      <th>Total Pendapatan</th>
                      <th>Jumlah Transaksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {keuanganPerBulan.map((b, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 500 }}>{b.bulan}</td>
                        <td style={{ fontWeight: 700, color: "var(--green)" }}>{formatRupiah(b.total || 0)}</td>
                        <td>{b.jumlah_transaksi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === "peserta" && (
        <>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "12px" }}>
            <ExportBtn label="Export Excel (Peserta + Instruktur)" loading={exportingSDM} onClick={handleExportSDM} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
            <div className="card">
              <div className="card-header" style={{ flexWrap: "wrap", gap: "8px" }}>
                <span className="card-title">
                  Peserta ({filteredPeserta.length}/{pesertaList.length})
                </span>
                <div style={{ display: "flex", gap: "8px", marginLeft: "auto", flexWrap: "wrap" }}>
                  <SearchInput value={searchPeserta} onChange={setSearchPeserta} placeholder="Cari nama peserta..." />
                  <select className="form-select" style={{ width: "auto" }} value={filterDokumen} onChange={(e) => setFilterDokumen(e.target.value)}>
                    <option value="">Semua</option>
                    <option value="lengkap">Dokumen Lengkap</option>
                    <option value="belum">Dokumen Belum Lengkap</option>
                  </select>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Nama</th>
                      <th>No. HP</th>
                      <th>Dokumen</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPeserta.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: "center", color: "var(--text3)" }}>
                          Tidak ada data
                        </td>
                      </tr>
                    ) : (
                      filteredPeserta.map((m: any) => {
                        const dok = [m.ktp_url, m.kk_url, m.ijazah_url, m.pas_foto_url].filter(Boolean).length;
                        return (
                          <tr key={m.id_peserta}>
                            <td style={{ fontWeight: 500 }}>{m.akun?.nama}</td>
                            <td style={{ fontSize: ".8rem" }}>{m.akun?.no_hp || "—"}</td>
                            <td>
                              <span className={`badge ${dok === 4 ? "badge-green" : dok > 0 ? "badge-amber" : "badge-gray"}`}>{dok}/4</span>
                            </td>
                            <td>
                              <span className={`badge ${m.akun?.status_aktif ? "badge-green" : "badge-red"}`}>{m.akun?.status_aktif ? "Aktif" : "Nonaktif"}</span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <div className="card-header" style={{ flexWrap: "wrap", gap: "8px" }}>
                <span className="card-title">
                  Instruktur ({filteredInstruktur.length}/{instrukturList.length})
                </span>
                <div style={{ marginLeft: "auto" }}>
                  <SearchInput value={searchInstruktur} onChange={setSearchInstruktur} placeholder="Cari nama instruktur..." />
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Nama</th>
                      <th>No. HP</th>
                      <th>TTD</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInstruktur.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: "center", color: "var(--text3)" }}>
                          Tidak ada data
                        </td>
                      </tr>
                    ) : (
                      filteredInstruktur.map((ins: any) => (
                        <tr key={ins.id_instruktur}>
                          <td style={{ fontWeight: 500 }}>{ins.akun?.nama}</td>
                          <td style={{ fontSize: ".8rem" }}>{ins.akun?.no_hp || "—"}</td>
                          <td>{ins.ttd_url ? <span className="badge badge-green">Ada</span> : <span className="badge badge-gray">Belum</span>}</td>
                          <td>
                            <span className={`badge ${ins.aktif ? "badge-green" : "badge-red"}`}>{ins.aktif ? "Aktif" : "Nonaktif"}</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === "cetak" && (
        <div className="card">
          <div className="card-header">
            <SectionTitleInline sub="Laporan resmi bertanda tangan pimpinan — untuk arsip / rapat">Cetak Laporan PDF</SectionTitleInline>
          </div>
          <div className="card-body">
            {!profile?.ttd_url && (
              <div className="alert alert-amber" style={{ marginBottom: "16px", fontSize: ".82rem" }}>
                ⚠ TTD pimpinan belum diupload. PDF tetap bisa dibuat, tapi tanpa tanda tangan. Upload TTD di halaman Dashboard.
              </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
              <div style={{ border: "1px solid var(--border)", borderRadius: "12px", padding: "16px" }}>
                <div style={{ fontWeight: 700, fontSize: ".85rem", color: "#6366f1", marginBottom: "4px" }}>Laporan Peserta PPKT</div>
                <p style={{ fontSize: ".74rem", color: "var(--text3)", marginBottom: "12px" }}>Data lengkap peserta program PPKT, siap cetak & tanda tangan pimpinan.</p>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} disabled={loadingPreview} onClick={handlePreviewPPKT}>
                    👁 Preview
                  </button>
                  <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} disabled={exportingPDF === "ppkt"} onClick={handleExportPPKT}>
                    {exportingPDF === "ppkt" ? "⏳..." : "⬇ Unduh"}
                  </button>
                </div>
              </div>

              <div style={{ border: "1px solid var(--border)", borderRadius: "12px", padding: "16px" }}>
                <div style={{ fontWeight: 700, fontSize: ".85rem", color: "#f59e0b", marginBottom: "4px" }}>Laporan Peserta Privat</div>
                <p style={{ fontSize: ".74rem", color: "var(--text3)", marginBottom: "12px" }}>Data lengkap peserta program Privat beserta instruktur & status.</p>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} disabled={loadingPreview} onClick={handlePreviewPrivat}>
                    👁 Preview
                  </button>
                  <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} disabled={exportingPDF === "privat"} onClick={handleExportPrivat}>
                    {exportingPDF === "privat" ? "⏳..." : "⬇ Unduh"}
                  </button>
                </div>
              </div>

              <div style={{ border: "1px solid var(--border)", borderRadius: "12px", padding: "16px" }}>
                <div style={{ fontWeight: 700, fontSize: ".85rem", color: "#10b981", marginBottom: "4px" }}>Laporan Keuangan</div>
                <p style={{ fontSize: ".74rem", color: "var(--text3)", marginBottom: "8px" }}>Rincian transaksi per tanggal, bisa difilter per program.</p>
                <select
                  value={exportProgramPDF}
                  onChange={(e) => setExportProgramPDF(e.target.value as any)}
                  style={{
                    width: "100%",
                    marginBottom: "10px",
                    padding: "6px 8px",
                    borderRadius: "8px",
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                    color: "var(--text1)",
                    fontSize: ".78rem",
                  }}
                >
                  <option value="semua">Semua Program</option>
                  <option value="ppkt">Hanya PPKT</option>
                  <option value="privat">Hanya Privat</option>
                </select>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} disabled={loadingPreview} onClick={handlePreviewKeuanganPDF}>
                    👁 Preview
                  </button>
                  <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} disabled={exportingPDF === "keuangan"} onClick={handleExportKeuanganPDF}>
                    {exportingPDF === "keuangan" ? "⏳..." : "⬇ Unduh"}
                  </button>
                </div>
              </div>
            </div>

            {previewUrl && (
              <div style={{ marginTop: "20px" }}>
                <div style={{ display: "flex", alignItems: "center", marginBottom: "10px" }}>
                  <span className="card-title" style={{ fontSize: ".85rem" }}>
                    Preview — {previewJenis === "ppkt" ? "Laporan PPKT" : previewJenis === "privat" ? "Laporan Privat" : "Laporan Keuangan"}
                  </span>
                  <button className="btn btn-secondary btn-sm" style={{ marginLeft: "auto" }} onClick={closePreview}>
                    ✕ Tutup Preview
                  </button>
                </div>
                <div style={{ border: "1px solid var(--border)", borderRadius: "10px", overflow: "hidden", height: "600px" }}>
                  <iframe src={previewUrl} title="Preview Laporan PDF" style={{ width: "100%", height: "100%", border: "none", display: "block" }} />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function SectionTitleInline({ children, sub }: any) {
  return (
    <div>
      <span className="card-title">{children}</span>
      {sub && <div style={{ fontSize: ".75rem", color: "var(--text3)", marginTop: "2px" }}>{sub}</div>}
    </div>
  );
}
