const JENIS_LABEL: Record<string, string> = {
  pendaftaran : "Biaya Pendaftaran",
  gedung      : "Uang Gedung",
  bulanan     : "Biaya Bulanan",
  biaya_kursus: "Biaya Kursus",
};

export function printKwitansi(pembayaran: any, nama: string, program?: string) {
  const prog    = (program || pembayaran?.pendaftaran?.program || "").toUpperCase() || "—";
  const tgl     = pembayaran.tanggal_approved
    ? new Date(pembayaran.tanggal_approved).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })
    : new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
  const nominal = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(pembayaran.nominal);
  const BASE_URL    = window.location.origin.replace(":5173", ":5000");
  const HEADER_IMG  = `${BASE_URL}/uploads/kop-surat.png`;
  const jenisLabel  = JENIS_LABEL[pembayaran.jenis] || pembayaran.jenis;
  const bulanSuffix = pembayaran.bulan_tagihan ? ` – ${pembayaran.bulan_tagihan}` : "";

  const html = `<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8">
<title>Kwitansi ${pembayaran.nomor_kwitansi || ""}</title>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Arial, sans-serif; background: #fff; }
.page { width: 210mm; min-height: 148mm; margin: 0 auto; background: #fff; }
.header-img { width: 100%; display: block; }
.hdr-fallback { background: #2e7d32; color: #fff; padding: 8px 16px; text-align: center; }
.body { padding: 12mm 16mm 10mm; }
.title { text-align: center; font-size: 22pt; font-weight: bold; letter-spacing: 2px; margin-bottom: 10mm; text-decoration: underline; color: #111; }
.row { display: flex; align-items: flex-end; margin-bottom: 5mm; font-size: 11pt; }
.lbl  { width: 46mm; flex-shrink: 0; }
.col  { width:  6mm; flex-shrink: 0; }
.dots { flex: 1; border-bottom: 1px dotted #333; padding-bottom: 1mm; min-height: 7mm; padding-left: 2mm; font-weight: 600; }
.footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 8mm; }
.footer-left { font-size: 9.5pt; color: #444; line-height: 1.8; }
.ttd-area { text-align: center; font-size: 10pt; }
.ttd-line { margin-top: 16mm; border-top: 1px solid #222; width: 50mm; padding-top: 2mm; }
@page { size: A5 landscape; margin: 0; }
@media print { body { margin: 0; } }
</style></head><body>
<div class="page">
  <img class="header-img" src="${HEADER_IMG}" alt="Header Palapa Computer"
    onerror="this.style.display='none';document.getElementById('hfb').style.display='block'"/>
  <div id="hfb" class="hdr-fallback" style="display:none">
    <div style="font-size:9pt;letter-spacing:2px">LEMBAGA PENDIDIKAN PROFESIONAL</div>
    <div style="font-size:22pt;font-weight:900;font-family:'Arial Black',sans-serif;letter-spacing:3px">PALAPA COMPUTER</div>
    <div style="font-size:8pt;margin-top:2px">Jln. M. Yamin No. 56-57 Malana Batusangkar – Tanah Datar &nbsp;|&nbsp; Hp. 085263241167</div>
    <div style="background:#c62828;padding:3px 0;margin-top:5px;font-size:9pt;font-weight:700;letter-spacing:1px">
      PROGRAM PROFESI KEAHLIAN TERPADU 1 TAHUN ( PKT 1 &amp; 2 TAHUN )
    </div>
  </div>
  <div class="body">
    <div class="title">KWITANSI</div>
    <div class="row"><span class="lbl">Nomor</span><span class="col">:</span>
      <span class="dots">${pembayaran.nomor_kwitansi || ""}</span></div>
    <div class="row"><span class="lbl">Sudah terima dari</span><span class="col">:</span>
      <span class="dots">${nama}</span></div>
    <div class="row"><span class="lbl">Uang Sejumlah</span><span class="col">:</span>
      <span class="dots">${nominal}</span></div>
    <div class="row"><span class="lbl">Untuk Pembayaran</span><span class="col">:</span>
      <span class="dots">${jenisLabel}${bulanSuffix} (Program ${prog})</span></div>
    <div class="footer">
      <div class="footer-left"><strong>Catatan :</strong><br/>Uang yang telah dibayarkan<br/>tidak bisa dikembalikan</div>
      <div class="ttd-area">Batusangkar, ${tgl}<div class="ttd-line">Petugas</div></div>
    </div>
  </div>
</div>
<script>window.onload = function() { window.print(); }</script>
</body></html>`;

  const w = window.open("", "_blank", "width=820,height=560");
  if (w) { w.document.write(html); w.document.close(); }
}