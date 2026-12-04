// lib/sertifikatTemplate.ts
// Template sertifikat bersama (desain sama dengan halaman admin).

export function resolveFileUrl(rawUrl: string | null | undefined, apiUrl: string): string | null {
  if (!rawUrl) return null;
  const base = apiUrl.replace(/\/api\/?$/, '');
  if (rawUrl.startsWith('http')) {
    try { const parsed = new URL(rawUrl); return `${base}${parsed.pathname}`; }
    catch { return rawUrl; }
  }
  return `${base}/${rawUrl.replace(/^\//, '')}`;
}

const BG_FILE               = 'sertifikat-bg.png';
const LOGO_LEFT_FILE        = 'logo-p.png';
const LOGO_RIGHT_FILE       = 'logo-badge.png';
const BADGE_AKREDITASI_FILE = 'badge-akreditasi.png';
const BADGE_BAN_FILE        = 'badge-ban.png';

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

  .cert-inner { position: relative; height: 100%; padding: 40px 64px 30px; display: flex; flex-direction: column; }

  .cert-header { display: flex; align-items: center; justify-content: center; gap: 24px; }
  .cert-header img.logo { width: 72px; height: 72px; object-fit: contain; flex-shrink: 0; }
  .cert-header-text { text-align: center; }
  .cert-header-text .label { font-family: Arial, sans-serif; font-size: 13px; font-weight: 700; letter-spacing: 3px; color: #1a1a1a; }
  .cert-header-text .brand {
    font-family: 'Playfair Display', Georgia, serif;
    font-weight: 900; font-style: italic; font-size: 38px; letter-spacing: 1px; line-height: 1.15;
    color: #1f5c3b; -webkit-text-stroke: .4px #16432b;
  }
  .cert-header-text .address { font-family: Arial, sans-serif; font-size: 11px; color: #333; margin-top: 3px; }

  .cert-divider { border: none; border-top: 2px solid #1a1a1a; margin: 8px 0 22px; }

  .cert-title { text-align: center; margin-bottom: 22px; }
  .cert-title h1 { font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-style: italic; font-size: 42px; letter-spacing: 6px; color: #111; }
  .cert-title .nomor { font-family: Arial, sans-serif; font-size: 13px; color: #222; margin-top: 4px; }

  .cert-badges { position: absolute; left: 44px; top: 230px; width: 90px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
  .cert-badges img { width: 84px; height: auto; object-fit: contain; }

  .cert-body { flex: 1; padding-left: 190px; padding-right: 50px; }
  .cert-name { font-family: Georgia, serif; font-size: 22px; font-weight: 700; text-decoration: underline; margin-bottom: 16px; }

  table.cert-fields { width: 100%; border-collapse: collapse; font-family: Arial, sans-serif; font-size: 14px; }
  table.cert-fields td { padding: 5px 0; vertical-align: top; }
  table.cert-fields td.label { width: 210px; color: #222; }
  table.cert-fields td.colon { width: 16px; color: #222; }
  table.cert-fields td.value { font-weight: 700; color: #111; }

  .cert-desc { font-family: Arial, sans-serif; font-size: 13px; color: #222; margin-top: 12px; }

  .cert-footer { position: absolute; right: 64px; bottom: 36px; min-width: 270px; text-align: left; font-family: Arial, sans-serif; font-size: 13px; line-height: 1.65; }
  .cert-footer .lembaga { font-weight: 700; margin-top: 4px; }
  .cert-footer .ttd-img { display: block; max-height: 60px; max-width: 160px; object-fit: contain; margin: 4px 0; }
  .cert-footer .ttd-space { height: 56px; }
  .cert-footer .pimpinan-nama { font-family: Georgia, serif; font-size: 14px; font-weight: 700; text-decoration: underline; }
  .cert-footer .jabatan { font-size: 11px; color: #333; margin-top: 1px; }

  .eval-inner { position: relative; height: 100%; padding: 56px 70px 30px; }
  .eval-title { text-align: center; font-family: 'Playfair Display', Georgia, serif; font-weight: 900; font-style: italic; font-size: 38px; letter-spacing: 6px; color: #111; margin-bottom: 30px; }

  table.eval-idbox { width: 480px; margin: 0 auto 30px; border: 1px solid #999; border-collapse: collapse; font-family: Arial, sans-serif; font-size: 14px; }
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
  .grade-title { text-align: center; font-family: Arial, sans-serif; font-size: 13px; font-weight: 700; letter-spacing: .5px; margin-bottom: 10px; }
  table.grade { width: 100%; font-family: Georgia, serif; font-size: 12.5px; }
  table.grade td { padding: 4px 6px; border: none; }
  table.grade td.range { width: 100px; font-weight: 700; white-space: nowrap; }

  .eval-meta { margin-top: 22px; font-family: Arial, sans-serif; font-size: 13px; line-height: 1.8; text-align: right; }
  .eval-meta .lembaga { font-weight: 700; }

  .eval-footer { position: absolute; right: 70px; bottom: 40px; min-width: 210px; text-align: center; font-family: Arial, sans-serif; font-size: 13px; line-height: 1.7; }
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

export interface BuildOptions {
  /** Jika diisi, hanya halaman tsb yang ditampilkan (untuk preview iframe). */
  onlyPage?: 1 | 2;
}

export function buildSertifikatHtml(d: any, apiUrl: string, opts: BuildOptions = {}): string {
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

  const src = d.data ?? d.result ?? d.pendaftaran ?? d;
  const rawNilai: any[] =
    src.nilai_per_kelas ?? src.nilaiPerKelas ?? src.nilai ?? src.daftar_nilai ??
    src.mata_pelajaran ?? src.nilai_kelas ?? [];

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
            <tr><td class="label">NO. BP</td><td class="colon">:</td><td class="value">${d.nomor_identitas || '—'}</td></tr>
            <tr><td class="label">Tempat / Tanggal Lahir</td><td class="colon">:</td><td class="value">${d.tempat_lahir || '—'}, ${fmt(d.tanggal_lahir)}</td></tr>
            <tr><td class="label">Dalam Ujian</td><td class="colon">:</td><td class="value">${namaUjian}</td></tr>
          </table>
          <p class="cert-desc">
            Yang diselenggarakan di LKP PALAPA COMPUTER pada tanggal :
            ${fmt(d.tanggal_ujian) !== '—' ? fmt(d.tanggal_ujian) : tanggal}
          </p>
        </div>

        <div class="cert-footer">
          <div>Di Terbitkan di ${kota},</div>
          <div>Tanggal : ${tanggal}</div>
          ${d.pimpinan_nama ? `
            <div class="lembaga">LKP PALAPA COMPUTER</div>
            ${ttdPimpinanUrl
              ? `<img class="ttd-img" src="${ttdPimpinanUrl}" alt="TTD Pimpinan"/>`
              : `<div class="ttd-space"></div>`}
            <div class="pimpinan-nama">${d.pimpinan_nama}</div>
            <div class="jabatan">Direktur</div>
          ` : ''}
        </div>
      </div>
    </div>`;

  const printScript = opts.onlyPage ? '' : `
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
              setTimeout(siap, 2000);
            } else { siap(); }
          })();
        </script>`;

  const page2 = `
    <div class="page">
      <div class="eval-inner">
        <div class="eval-title">HASIL EVALUASI</div>

        <table class="eval-idbox">
          <tr><td class="label">NAMA</td><td class="colon">:</td><td class="value">${d.nama}</td></tr>
          <tr><td class="label">UJIAN</td><td class="colon">:</td><td class="value">${namaUjian}</td></tr>
        </table>

        <div class="eval-tables">
          <table class="nilai">
            <thead><tr><th>NO</th><th>PROGRAM / MATA PELAJARAN</th><th>NILAI</th></tr></thead>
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
          ${d.instruktur_nama ? `
            ${ttdInstrUrl
              ? `<img class="ttd-img" src="${ttdInstrUrl}" alt="TTD Instruktur"/>`
              : `<div class="ttd-space"></div>`}
            <div class="instruktur-nama">${d.instruktur_nama}</div>
            <div class="jabatan">INSTRUKTUR</div>
          ` : ''}
        </div>
        ${printScript}
      </div>
    </div>`;

  // Mode preview: tampilkan satu halaman saja, tanpa margin/shadow
  const previewCss = opts.onlyPage
    ? `body{padding:0;gap:0;background:transparent;display:block}
       .page{box-shadow:none}
       .no-print{display:none!important}`
    : '';

  const pages = opts.onlyPage === 1 ? page1 : opts.onlyPage === 2 ? page2 : page1 + page2;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8"/>
  <title>Sertifikat – ${d.nama}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,600;1,400&family=Playfair+Display:ital,wght@0,700;1,900&display=swap" rel="stylesheet">
  <style>${buildCertStyles(bgUrl)}${previewCss}</style>
</head>
<body>${pages}</body>
</html>`;
}