import { useEffect, useState, useCallback } from 'react';
import { sertifikatApi, pendaftaranApi } from '../../lib/api';
import { useToast } from '../../components/ui/Toast';

function resolveFileUrl(rawUrl: string | null | undefined, apiUrl: string): string | null {
  if (!rawUrl) return null;
  const base = apiUrl.replace(/\/api\/?$/, '');
  if (rawUrl.startsWith('http')) {
    try { const parsed = new URL(rawUrl); return `${base}${parsed.pathname}`; }
    catch { return rawUrl; }
  }
  return `${base}/${rawUrl.replace(/^\//, '')}`;
}

const BG_FILE              = 'sertifikat-bg.png';     // background bertekstur + bingkai + ornamen hijau-emas
const LOGO_LEFT_FILE       = 'logo-p.png';            // logo kotak "P" — pojok kiri atas
const LOGO_RIGHT_FILE      = 'logo-badge.png';        // logo perisai hijau — pojok kanan atas (ganti nama sesuai file kamu, mis. 'kop-surat.png')
const BADGE_AKREDITASI_FILE = 'badge-akreditasi.png'; // pita merah "B" — opsional, kolom kiri sertifikat
const BADGE_BAN_FILE        = 'badge-ban.png';        // logo centang BAN PNF — opsional, di bawah badge akreditasi

/** Gabungkan nama file di folder uploads backend menjadi URL absolut. */
function buildAssetUrl(filename: string, apiUrl: string): string {
  const base = apiUrl.replace(/\/api\/?$/, '');
  return `${base}/uploads/${filename}`;
}

function buildCertStyles(bgUrl: string): string {
  return `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; color-adjust: exact; }

  body {
    font-family: 'EB Garamond', 'Times New Roman', serif;
    background: #ddd;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 40px 20px;
    gap: 40px;
  }

  .page {
    position: relative;
    width: 1122px;
    height: 794px;
    background-color: #fdfcf8;
    background-image: url('${bgUrl}');
    background-size: 100% 100%;
    background-repeat: no-repeat;
    box-shadow: 0 8px 32px rgba(0,0,0,.2);
    page-break-after: always;
    overflow: hidden;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    color-adjust: exact;
  }
  .page:last-child { page-break-after: auto; }

  /* ---------------------------------------------------------------
     HALAMAN 1 — SERTIFIKAT
  --------------------------------------------------------------- */
  .cert-inner {
    position: relative;
    height: 100%;
    padding: 40px 64px 30px;
    display: flex;
    flex-direction: column;
  }

  .cert-header {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 24px;
  }
  .cert-header img.logo { width: 72px; height: 72px; object-fit: contain; flex-shrink: 0; }

  .cert-header-text { text-align: center; }
  .cert-header-text .label {
    font-family: Arial, sans-serif;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 3px;
    color: #1a1a1a;
  }
  .cert-header-text .brand {
    font-family: 'Playfair Display', Georgia, serif;
    font-weight: 900;
    font-style: italic;
    font-size: 38px;
    letter-spacing: 1px;
    line-height: 1.15;
    color: #1f5c3b;
    -webkit-text-stroke: .4px #16432b;
  }
  .cert-header-text .address {
    font-family: Arial, sans-serif;
    font-size: 11px;
    color: #333;
    margin-top: 3px;
  }

  .cert-divider {
    border: none;
    border-top: 2px solid #1a1a1a;
    margin: 8px 0 22px;
  }

  .cert-title { text-align: center; margin-bottom: 22px; }
  .cert-title h1 {
    font-family: 'Playfair Display', Georgia, serif;
    font-weight: 900;
    font-style: italic;
    font-size: 42px;
    letter-spacing: 6px;
    color: #111;
  }
  .cert-title .nomor {
    font-family: Arial, sans-serif;
    font-size: 13px;
    color: #222;
    margin-top: 4px;
  }

  .cert-badges {
    position: absolute;
    left: 44px;
    top: 230px;
    width: 90px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }
  .cert-badges img { width: 84px; height: auto; object-fit: contain; }

  .cert-body { flex: 1; padding-left: 190px; padding-right: 50px; }
  .cert-name {
    font-family: Georgia, serif;
    font-size: 22px;
    font-weight: 700;
    text-decoration: underline;
    margin-bottom: 16px;
  }

  table.cert-fields { width: 100%; border-collapse: collapse; font-family: Arial, sans-serif; font-size: 14px; }
  table.cert-fields td { padding: 5px 0; vertical-align: top; }
  table.cert-fields td.label { width: 210px; color: #222; }
  table.cert-fields td.colon { width: 16px; color: #222; }
  table.cert-fields td.value { font-weight: 700; color: #111; }

  .cert-desc { font-family: Arial, sans-serif; font-size: 13px; color: #222; margin-top: 12px; }

  .cert-footer {
    position: absolute;
    right: 64px;
    bottom: 36px;
    min-width: 270px;
    text-align: left;
    font-family: Arial, sans-serif;
    font-size: 13px;
    line-height: 1.65;
  }
  .cert-footer .lembaga { font-weight: 700; margin-top: 4px; }
  .cert-footer .ttd-img { display: block; max-height: 60px; max-width: 160px; object-fit: contain; margin: 4px 0; }
  .cert-footer .ttd-space { height: 56px; }
  .cert-footer .pimpinan-nama { font-family: Georgia, serif; font-size: 14px; font-weight: 700; text-decoration: underline; }
  .cert-footer .jabatan { font-size: 11px; color: #333; margin-top: 1px; }

  .eval-inner {
    position: relative;
    height: 100%;
    padding: 56px 70px 30px;
  }

  .eval-title {
    text-align: center;
    font-family: 'Playfair Display', Georgia, serif;
    font-weight: 900;
    font-style: italic;
    font-size: 38px;
    letter-spacing: 6px;
    color: #111;
    margin-bottom: 30px;
  }

  table.eval-idbox {
    width: 480px;
    margin: 0 auto 30px;
    border: 1px solid #999;
    border-collapse: collapse;
    font-family: Arial, sans-serif;
    font-size: 14px;
  }
  table.eval-idbox td { padding: 8px 14px; border-bottom: 1px solid #ccc; }
  table.eval-idbox tr:last-child td { border-bottom: none; }
  table.eval-idbox td.label { width: 110px; font-weight: 700; }
  table.eval-idbox td.colon { width: 14px; }
  table.eval-idbox td.value { font-weight: 700; }

  .eval-tables { display: flex; gap: 50px; align-items: flex-start; padding: 0 10px; }

  table.nilai { flex: 1.6; border-collapse: collapse; font-family: Georgia, serif; font-size: 13.5px; }
  table.nilai th, table.nilai td { border: 1px solid #333; padding: 7px 12px; }
  table.nilai th { font-family: Arial, sans-serif; font-size: 12.5px; font-weight: 700; text-align: left; }
  table.nilai td.no { text-align: center; width: 36px; }
  table.nilai td.mapel { font-style: italic; }
  table.nilai td.nilai-val { text-align: center; width: 64px; font-weight: 700; }

  .grade-col { flex: 1; }
  .grade-title {
    text-align: center;
    font-family: Arial, sans-serif;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: .5px;
    margin-bottom: 10px;
  }
  table.grade { width: 100%; font-family: Georgia, serif; font-size: 12.5px; }
  table.grade td { padding: 4px 6px; border: none; }
  table.grade td.range { width: 100px; font-weight: 700; white-space: nowrap; }

  .eval-meta {
    margin-top: 22px;
    font-family: Arial, sans-serif;
    font-size: 13px;
    line-height: 1.8;
    text-align: right;
  }
  .eval-meta .lembaga { font-weight: 700; }

  .eval-footer {
    position: absolute;
    right: 70px;
    bottom: 40px;
    min-width: 210px;
    text-align: center;
    font-family: Arial, sans-serif;
    font-size: 13px;
    line-height: 1.7;
  }
  .eval-footer .ttd-img { display: block; max-height: 60px; max-width: 160px; object-fit: contain; margin: 4px auto; }
  .eval-footer .ttd-space { height: 56px; }
  .eval-footer .instruktur-nama { font-family: Georgia, serif; font-size: 14px; font-weight: 700; text-decoration: underline; }
  .eval-footer .jabatan { font-size: 11px; color: #333; }

  @page { size: A4 landscape; margin: 0; }
  @media print {
    body { background: none; padding: 0; gap: 0; }
    .page { box-shadow: none; }
    .no-print { display: none !important; }
  }
`;
}

function buildSertifikatHtml(d: any, apiUrl: string): string {
  const toGrade = (n: number) => (n >= 90 ? 'A' : n >= 80 ? 'B' : n >= 70 ? 'C' : n >= 60 ? 'D' : 'E');
  const fmt = (iso: string | null | undefined) =>
    iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

  const ttdInstrUrl    = resolveFileUrl(d.instruktur_ttd, apiUrl);
  const ttdPimpinanUrl = resolveFileUrl(d.pimpinan_ttd, apiUrl);
  const tanggal        = fmt(d.tanggal_terbit);
  const kota           = d.kota_terbit || 'Batusangkar';
  const namaUjian      = d.nama_ujian || (d.program ?? '').toUpperCase();

  const bgUrl              = buildAssetUrl(BG_FILE, apiUrl);
  const logoLeftUrl        = buildAssetUrl(LOGO_LEFT_FILE, apiUrl);
  const logoRightUrl       = buildAssetUrl(LOGO_RIGHT_FILE, apiUrl);
  const badgeAkreditasiUrl = buildAssetUrl(BADGE_AKREDITASI_FILE, apiUrl);
  const badgeBanUrl        = buildAssetUrl(BADGE_BAN_FILE, apiUrl);

  console.log('[sertifikat] data mentah dari API:', d);

  const src = d.data ?? d.result ?? d.pendaftaran ?? d;
  const rawNilai: any[] =
    src.nilai_per_kelas ??
    src.nilaiPerKelas ??
    src.nilai ??
    src.daftar_nilai ??
    src.mata_pelajaran ??
    src.nilai_kelas ??
    [];

  console.log('[sertifikat] nilai yang terdeteksi:', rawNilai);

  const nilaiRows = (Array.isArray(rawNilai) ? rawNilai : [])
    .map((v: any, i: number) => {
      const namaKelas  = v.nama_kelas ?? v.namaKelas ?? v.nama ?? v.mata_pelajaran ?? v.nama_mapel ?? '—';
      const nilaiFinal = v.nilai_final ?? v.nilaiFinal ?? v.nilai ?? v.nilai_akhir ?? '—';
      return `
        <tr>
          <td class="no">${i + 1}</td>
          <td class="mapel">${namaKelas}</td>
          <td class="nilai-val">${nilaiFinal}</td>
        </tr>`;
    })
    .join('');

  const page1 = `
    <div class="page">
      <div class="cert-inner">

        <div class="cert-header">
          <img class="logo" src="${logoLeftUrl}" alt="Logo LKP" onerror="this.style.visibility='hidden'"/>
          <div class="cert-header-text">
            <div class="label">LEMBAGA KURSUS DAN PELATIHAN</div>
            <div class="brand">PALAPA COMPUTER</div>
            <div class="address">Jln. M. Yamin No. 56-57 Malana Batusangkar - Tanah Datar Hp. 085263241167</div>
          </div>
          <img class="logo" src="${logoRightUrl}" alt="Logo Akreditasi" onerror="this.style.visibility='hidden'"/>
        </div>

        <hr class="cert-divider"/>

        <div class="cert-badges">
          <img src="${badgeAkreditasiUrl}" alt="" onerror="this.style.display='none'"/>
          <img src="${badgeBanUrl}" alt="" onerror="this.style.display='none'"/>
        </div>

        <div class="cert-title">
          <h1>SERTIFIKAT</h1>
          <p class="nomor">Nomor : ${d.nomor_sertifikat}</p>
        </div>

        <div class="cert-body">
          <div class="cert-name">${d.nama}</div>

          <table class="cert-fields">
            <tr>
              <td class="label">NO. BP</td>
              <td class="colon">:</td>
              <td class="value">${d.nomor_identitas || '—'}</td>
            </tr>
            <tr>
              <td class="label">Tempat / Tanggal Lahir</td>
              <td class="colon">:</td>
              <td class="value">${d.tempat_lahir || '—'}, ${fmt(d.tanggal_lahir)}</td>
            </tr>
            <tr>
              <td class="label">Dalam Ujian</td>
              <td class="colon">:</td>
              <td class="value">${namaUjian}</td>
            </tr>
          </table>

          <p class="cert-desc">
            Yang diselenggarakan di LKP PALAPA COMPUTER pada tanggal :
            ${fmt(d.tanggal_ujian) !== '—' ? fmt(d.tanggal_ujian) : tanggal}
          </p>
        </div>

        <div class="cert-footer">
          <div>Di Terbitkan di ${kota},</div>
          <div>Tanggal : ${tanggal}</div>
          ${
            d.pimpinan_nama
              ? `
            <div class="lembaga">LKP PALAPA COMPUTER</div>
            ${
              ttdPimpinanUrl
                ? `<img class="ttd-img" src="${ttdPimpinanUrl}" alt="TTD Pimpinan"/>`
                : `<div class="ttd-space"></div>`
            }
            <div class="pimpinan-nama">${d.pimpinan_nama}</div>
            <div class="jabatan">Direktur</div>
          `
              : ''
          }
        </div>

      </div>
    </div>`;

  const page2 = `
    <div class="page">
      <div class="eval-inner">

        <div class="eval-title">HASIL EVALUASI</div>

        <table class="eval-idbox">
          <tr>
            <td class="label">NAMA</td>
            <td class="colon">:</td>
            <td class="value">${d.nama}</td>
          </tr>
          <tr>
            <td class="label">UJIAN</td>
            <td class="colon">:</td>
            <td class="value">${namaUjian}</td>
          </tr>
        </table>

        <div class="eval-tables">
          <table class="nilai">
            <thead>
              <tr><th>NO</th><th>PROGRAM / MATA PELAJARAN</th><th>NILAI</th></tr>
            </thead>
            <tbody>
              ${nilaiRows || '<tr><td colspan="3" style="text-align:center;color:#aaa">—</td></tr>'}
            </tbody>
          </table>

          <div class="grade-col">
            <div class="grade-title">PENGELOMPOKKAN NILAI</div>
            <table class="grade">
              <tr><td class="range">91 – 100 = A</td><td>SANGAT MEMUASKAN</td></tr>
              <tr><td class="range">81 – 90 = B</td><td>MEMUASKAN</td></tr>
              <tr><td class="range">71 – 80 = C</td><td>CUKUP MEMUASKAN</td></tr>
            </table>

            <div class="eval-meta">
              <div>${kota.toUpperCase()}, ${tanggal}</div>
              <div class="lembaga">LKP PALAPA COMPUTER</div>
            </div>
          </div>
        </div>

        <div class="eval-footer">
          ${
            d.instruktur_nama
              ? `
            ${
              ttdInstrUrl
                ? `<img class="ttd-img" src="${ttdInstrUrl}" alt="TTD Instruktur"/>`
                : `<div class="ttd-space"></div>`
            }
            <div class="instruktur-nama">${d.instruktur_nama}</div>
            <div class="jabatan">INSTRUKTUR</div>
          `
              : ''
          }
        </div>

        <div class="no-print" style="text-align:center;margin-top:20px">
          <button id="btnCetak" onclick="window.print()" disabled style="padding:8px 24px;background:#1f5c3b;color:#fff;border:none;border-radius:4px;font-size:13px;cursor:pointer;opacity:.6">
            Memuat font...
          </button>
        </div>

        <script>
          (function () {
            var btn = document.getElementById('btnCetak');
            function siap() {
              btn.disabled = false;
              btn.style.opacity = '1';
              btn.textContent = 'Cetak / Simpan PDF';
            }
            if (document.fonts && document.fonts.ready) {
              document.fonts.ready.then(siap).catch(siap);
              // fallback kalau font gagal / lambat, tetap aktifkan setelah 2 detik
              setTimeout(siap, 2000);
            } else {
              siap();
            }
          })();
        </script>

      </div>
    </div>`;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8"/>
  <title>Sertifikat – ${d.nama}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,600;1,400&family=Playfair+Display:ital,wght@0,700;1,900&display=swap" rel="stylesheet">
  <style>${buildCertStyles(bgUrl)}</style>
</head>
<body>${page1}${page2}</body>
</html>`;
}

export default function AdminSertifikatPage() {
  const { showToast } = useToast();
  const [allSertifikat, setAllSertifikat] = useState<any[]>([]);
  const [loading, setLoading]             = useState(true);
  const [searchNama, setSearchNama]       = useState('');
  const [searchInput, setSearchInput]     = useState('');
  const [filterProgramList, setFilterProgramList] = useState('');
  const [saving, setSaving]               = useState<number | null>(null);
  const [verifyNomor, setVerifyNomor]     = useState('');
  const [verifyResult, setVerifyResult]   = useState<any>(null);
  const [verifying, setVerifying]         = useState(false);
  const [activeTab, setActiveTab]         = useState<'list' | 'generate'>('list');

  const [pendaftaranBelum, setPendaftaranBelum] = useState<any[]>([]);
  const [loadingBelum, setLoadingBelum]         = useState(false);
  const [syaratMap, setSyaratMap]               = useState<Record<number, { layak: boolean; alasan: string[] }>>({});
  const [loadingSyarat, setLoadingSyarat]       = useState(false);
  const [generatedSet, setGeneratedSet]         = useState<Set<number>>(new Set());
  const [loadingLihat, setLoadingLihat]         = useState<number | null>(null);
  const [batchLoading, setBatchLoading]         = useState(false);

  const [searchGenerate, setSearchGenerate]         = useState('');
  const [filterProgramGenerate, setFilterProgramGenerate] = useState('');
  const [alasanModal, setAlasanModal]               = useState<{ nama: string; alasan: string[] } | null>(null);

  const loadAllSertifikat = useCallback(async (nama?: string) => {
    setLoading(true);
    try {
      const data = await sertifikatApi.findAll(nama);
      setAllSertifikat(data);
    } catch (e: any) { showToast(e.message, 'error'); }
    finally { setLoading(false); }
  }, []);

  async function loadPendaftaranBelum() {
    setLoadingBelum(true);
    setSyaratMap({});
    try {
      const data   = await pendaftaranApi.findAll(undefined, 'aktif');
      const belum: any[] = Array.isArray(data) ? data.filter((p: any) => !p.nomor_sertifikat) : [];
      setPendaftaranBelum(belum);

      if (belum.length > 0) {
        setLoadingSyarat(true);

        const results = await Promise.allSettled(belum.map((p: any) => sertifikatApi.cekSyarat(p.id_pendaftaran)));

        const map: Record<number, { layak: boolean; alasan: string[] }> = {};
        belum.forEach((p: any, i: number) => {
          const r = results[i];
          const alasanBackend: string[] = r.status === 'fulfilled' ? ((r.value as any)?.alasan ?? []) : ['Gagal mengecek syarat'];
          const siapBackend: boolean    = r.status === 'fulfilled' ? Boolean((r.value as any)?.siap) : false;

          // Ijazah belum dicek di backend (cuma KTP/KK/pas foto), jadi tetap
          // dicek manual di sini sebagai tambahan.
          const psr = p.peserta;
          const alasanFe: string[] = [];
          if (!psr?.ijazah_url) alasanFe.push('Ijazah belum diupload');

          map[p.id_pendaftaran] = { layak: siapBackend && alasanFe.length === 0, alasan: [...alasanBackend, ...alasanFe] };
        });
        setSyaratMap(map);
        setLoadingSyarat(false);
      }
    } catch (e) { console.error('[loadPendaftaranBelum]:', e); }
    finally { setLoadingBelum(false); }
  }

  useEffect(() => { loadAllSertifikat(); }, []);
  useEffect(() => { if (activeTab === 'generate') loadPendaftaranBelum(); }, [activeTab]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearchNama(searchInput);
    loadAllSertifikat(searchInput || undefined);
  }

  async function handleGenerate(id: number) {
    if (!confirm('Generate sertifikat untuk peserta ini?')) return;
    setSaving(id);
    try {
      await sertifikatApi.generate(id);
      setGeneratedSet(prev => new Set(prev).add(id));
      showToast('Sertifikat berhasil digenerate!');
      loadAllSertifikat(searchNama || undefined);
      loadPendaftaranBelum();
    } catch (e: any) { showToast(e.message, 'error'); }
    finally { setSaving(null); }
  }

  async function handleGenerateBatch() {
    if (!confirm('Generate sertifikat untuk semua peserta PPKT yang sudah memenuhi syarat?')) return;
    setBatchLoading(true);
    try {
      const result = await sertifikatApi.generateBatch() as any;
      const berhasil = result?.berhasil ?? 0;
      const gagal    = result?.gagal?.length ?? 0;
      showToast(`Selesai: ${berhasil} berhasil, ${gagal} gagal.${gagal > 0 ? ' Lihat console untuk detail.' : ''}`, berhasil > 0 ? 'success' : 'error');
      if (gagal > 0) console.table(result.gagal);
      loadAllSertifikat(searchNama || undefined);
      loadPendaftaranBelum();
    } catch (e: any) { showToast(e.message, 'error'); }
    finally { setBatchLoading(false); }
  }

  async function handleLihatSertifikat(idPendaftaran: number) {
    setLoadingLihat(idPendaftaran);
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
      const d      = await sertifikatApi.getSertifikat(idPendaftaran) as any;
      const html   = buildSertifikatHtml(d, apiUrl);
      const win    = window.open('', '_blank');
      if (!win) { showToast('Popup diblokir browser. Izinkan popup untuk membuka sertifikat.', 'error'); return; }
      win.document.write(html);
      win.document.close();
    } catch (e: any) { showToast(e.message || 'Gagal membuka sertifikat', 'error'); }
    finally { setLoadingLihat(null); }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setVerifying(true); setVerifyResult(null);
    try {
      const data = await sertifikatApi.verify(verifyNomor);
      setVerifyResult({ valid: true, data });
    } catch { setVerifyResult({ valid: false }); }
    finally { setVerifying(false); }
  }

  const filteredSertifikat = allSertifikat.filter(s =>
    filterProgramList ? s.program === filterProgramList : true
  );

  const filteredPendaftaranBelum = pendaftaranBelum.filter(p => {
    const q = searchGenerate.toLowerCase();
    const cocokSearch = !q ||
      p.peserta?.akun?.nama?.toLowerCase().includes(q) ||
      p.peserta?.akun?.no_hp?.includes(q) ||
      p.nomor_identitas?.toLowerCase().includes(q);
    const cocokProgram = filterProgramGenerate ? p.program === filterProgramGenerate : true;
    return cocokSearch && cocokProgram;
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Sertifikat</h1>
          <p className="page-sub">Kelola dan generate sertifikat peserta</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '4px', marginBottom: '16px', borderBottom: '2px solid var(--border)', paddingBottom: '0' }}>
        {[
          { key: 'list',     label: `Semua Sertifikat (${allSertifikat.length})` },
          { key: 'generate', label: 'Generate Individual' },
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key as any)} style={{ padding: '8px 16px', fontSize: '.85rem', fontWeight: activeTab === tab.key ? 600 : 400, background: 'none', border: 'none', cursor: 'pointer', borderBottom: activeTab === tab.key ? '2px solid var(--blue)' : '2px solid transparent', color: activeTab === tab.key ? 'var(--blue)' : 'var(--text2)', marginBottom: '-2px' }}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'list' && (
        <>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input className="form-input" style={{ maxWidth: '220px' }} placeholder="Cari nama peserta..." value={searchInput} onChange={e => setSearchInput(e.target.value)} />
              <button type="submit" className="btn btn-secondary btn-sm">Cari</button>
              {searchNama && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setSearchInput(''); setSearchNama(''); loadAllSertifikat(); }}>✕</button>
              )}
            </form>
            <select className="form-select" style={{ width: 'auto' }} value={filterProgramList} onChange={e => setFilterProgramList(e.target.value)}>
              <option value="">Semua Program</option>
              <option value="ppkt">PPKT</option>
              <option value="privat">Privat</option>
            </select>
            <span style={{ fontSize: '.8rem', color: 'var(--text3)' }}>{filteredSertifikat.length} data</span>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">Daftar Sertifikat</span>
            </div>
            {loading ? (
              <div className="loading"><div className="spinner" /></div>
            ) : filteredSertifikat.length === 0 ? (
              <div className="empty"><div className="empty-icon">🎓</div><div className="empty-text">{searchNama ? `Tidak ada sertifikat untuk "${searchNama}"` : 'Belum ada sertifikat'}</div></div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Nama</th><th>Program</th><th>No. Identitas</th><th>No. Sertifikat</th><th>Tanggal Terbit</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {filteredSertifikat.map((s: any) => (
                      <tr key={s.id_pendaftaran}>
                        <td><div style={{ fontWeight: 500 }}>{s.nama}</div><div style={{ fontSize: '.74rem', color: 'var(--text3)' }}>{s.no_hp}</div></td>
                        <td><span className={`badge ${s.program === 'ppkt' ? 'badge-blue' : 'badge-purple'}`}>{s.program?.toUpperCase()}</span></td>
                        <td style={{ fontSize: '.8rem', color: 'var(--text2)' }}>{s.nomor_identitas || '—'}</td>
                        <td style={{ fontSize: '.78rem', fontWeight: 600 }}>{s.nomor_sertifikat}</td>
                        <td style={{ fontSize: '.78rem', color: 'var(--text3)' }}>{s.tanggal_terbit || '—'}</td>
                        <td>
                          <button className="btn btn-secondary btn-sm" onClick={() => handleLihatSertifikat(s.id_pendaftaran)} disabled={loadingLihat === s.id_pendaftaran} title="Lihat / Cetak Sertifikat">
                            {loadingLihat === s.id_pendaftaran ? '...' : '📄 Lihat'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'generate' && (
        <>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input className="form-input" style={{ maxWidth: '220px' }} placeholder="Cari nama / No. Identitas..." value={searchGenerate} onChange={e => setSearchGenerate(e.target.value)} />
            <select className="form-select" style={{ width: 'auto' }} value={filterProgramGenerate} onChange={e => setFilterProgramGenerate(e.target.value)}>
              <option value="">Semua Program</option>
              <option value="ppkt">PPKT</option>
              <option value="privat">Privat</option>
            </select>
            <span style={{ fontSize: '.8rem', color: 'var(--text3)' }}>{filteredPendaftaranBelum.length} data</span>
          </div>

          <div className="card">
            <div className="card-header" style={{ justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span className="card-title">Peserta Aktif Belum Bersertifikat ({pendaftaranBelum.length})</span>
                {loadingSyarat && (
                  <span style={{ fontSize: '.76rem', color: 'var(--text3)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div className="spinner" style={{ width: '12px', height: '12px' }} /> Mengecek kelayakan...
                  </span>
                )}
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={handleGenerateBatch}
                disabled={batchLoading || loadingBelum}
                title="Generate semua peserta PPKT yang sudah memenuhi syarat"
              >
                {batchLoading ? <><div className="spinner" style={{ width: 12, height: 12, borderWidth: 2, display: 'inline-block' }} /> Generating...</> : 'Generate Semua PPKT'}
              </button>
            </div>
            {loadingBelum ? (
              <div className="loading"><div className="spinner" /></div>
            ) : filteredPendaftaranBelum.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">✅</div>
                <div className="empty-text">
                  {pendaftaranBelum.length === 0 ? 'Semua peserta aktif sudah memiliki sertifikat' : 'Tidak ada peserta yang cocok dengan filter'}
                </div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Peserta</th><th>Program</th><th>No. Identitas</th><th>Kelayakan</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {filteredPendaftaranBelum.map((p: any) => {
                      const syarat       = syaratMap[p.id_pendaftaran];
                      const sudahCek     = !!syarat;
                      const layak        = syarat?.layak ?? false;
                      const alasan       = syarat?.alasan ?? [];
                      const hasilGenerate = generatedSet.has(p.id_pendaftaran);
                      const namaPeserta   = p.peserta?.akun?.nama || '';

                      return (
                        <tr key={p.id_pendaftaran}>
                          <td><div style={{ fontWeight: 500 }}>{namaPeserta}</div><div style={{ fontSize: '.74rem', color: 'var(--text3)' }}>{p.peserta?.akun?.no_hp}</div></td>
                          <td><span className={`badge ${p.program === 'ppkt' ? 'badge-blue' : 'badge-purple'}`}>{p.program?.toUpperCase()}</span></td>
                          <td style={{ fontSize: '.8rem' }}>{p.nomor_identitas || '—'}</td>
                          <td>
                            {!sudahCek || loadingSyarat ? (
                              <span style={{ fontSize: '.76rem', color: 'var(--text3)' }}>—</span>
                            ) : layak ? (
                              <span className="badge badge-green" style={{ fontSize: '.72rem' }}>✓ Memenuhi syarat</span>
                            ) : (
                              <button
                                className="badge badge-red"
                                style={{ fontSize: '.72rem', border: 'none', cursor: 'pointer' }}
                                onClick={() => setAlasanModal({ nama: namaPeserta, alasan })}
                              >
                                ✗ Belum memenuhi
                              </button>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              {!sudahCek || loadingSyarat ? (
                                <button className="btn btn-primary btn-sm" disabled>...</button>
                              ) : hasilGenerate ? (
                                <button className="btn btn-secondary btn-sm" onClick={() => handleLihatSertifikat(p.id_pendaftaran)} disabled={loadingLihat === p.id_pendaftaran}>
                                  {loadingLihat === p.id_pendaftaran ? '...' : '📄 Lihat Sertifikat'}
                                </button>
                              ) : layak ? (
                                <button className="btn btn-primary btn-sm" onClick={() => handleGenerate(p.id_pendaftaran)} disabled={saving === p.id_pendaftaran}>
                                  {saving === p.id_pendaftaran ? '...' : ' Generate'}
                                </button>
                              ) : (
                                <button className="btn btn-secondary btn-sm" disabled style={{ cursor: 'not-allowed', opacity: 0.5 }}>Generate</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {alasanModal && (
        <div className="modal-backdrop" onClick={() => setAlasanModal(null)}>
          <div className="modal" style={{ maxWidth: '420px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Alasan Belum Memenuhi Syarat</span>
              <button className="btn-icon" onClick={() => setAlasanModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '.84rem', color: 'var(--text2)', marginBottom: '12px' }}>
                Peserta: <strong>{alasanModal.nama}</strong>
              </p>
              {alasanModal.alasan.length === 0 ? (
                <p style={{ fontSize: '.8rem', color: 'var(--text3)' }}>Tidak ada rincian alasan.</p>
              ) : (
                <ul style={{ margin: 0, padding: '0 0 0 18px', fontSize: '.84rem', color: 'var(--red, #e53e3e)', lineHeight: 1.8 }}>
                  {alasanModal.alasan.map((a, i) => <li key={i}>{a}</li>)}
                </ul>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setAlasanModal(null)}>Tutup</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}