import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatRupiah } from './auth';

const PROGRAM_TAG = 'PROGRAM PROFESI KEAHLIAN TERPADU 1 TAHUN (PKT 1 & 2 TAHUN)';

const BASE_URL = typeof window !== 'undefined' ? window.location.origin.replace(':5173', ':5000') : '';
const KOP_URL = `${BASE_URL}/uploads/kop-surat.png`;

const KOP_RATIO = 2760 / 289;

function tanggalIndo(d = new Date()) {
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}

let kopDataUrlPromise: Promise<string | null> | null = null;

function loadKopDataUrl(): Promise<string | null> {
  if (!kopDataUrlPromise) {
    kopDataUrlPromise = fetch(KOP_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`Kop surat tidak ditemukan (HTTP ${res.status}) di ${KOP_URL}`);
        return res.blob();
      })
      .then(
        (blob) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = () => reject(new Error('Gagal membaca gambar kop surat'));
            reader.readAsDataURL(blob);
          }),
      )
      .catch((err) => {
        console.error('[pdfReportGenerator] Gagal memuat kop surat, pakai fallback teks:', err);
        return null;
      });
  }
  return kopDataUrlPromise;
}

async function drawHeader(doc: jsPDF, judul: string, subjudul?: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const kopWidth = pageWidth - margin * 2;
  const kopHeight = kopWidth / KOP_RATIO;
  const kopY = 8;

  const kopDataUrl = await loadKopDataUrl();

  if (kopDataUrl) {
    doc.addImage(kopDataUrl, 'PNG', margin, kopY, kopWidth, kopHeight);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(27, 94, 32);
    doc.text('LKP PALAPA COMPUTER', pageWidth / 2, kopY + kopHeight / 2, { align: 'center' });
    doc.setTextColor(0);
  }

  let y = kopY + kopHeight + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(0);
  doc.text(judul, pageWidth / 2, y, { align: 'center' });
  y += 6;
  if (subjudul) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(subjudul, pageWidth / 2, y, { align: 'center' });
    y += 6;
  }
  return y;
}

function drawFooter(doc: jsPDF, startY: number, namaPimpinan = 'ZULKIFLI BAHRI. HS, SH', ttdUrl?: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const neededHeight = 40; // ruang yang dibutuhkan blok TTD (tanggal + jabatan + ttd + nama)
  let y = startY;

  // Kalau sisa ruang di halaman ini tidak cukup, baru pindah ke halaman baru
  if (y + neededHeight > pageHeight - 15) {
    doc.addPage();
    y = 20;
  }

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Batusangkar, ${tanggalIndo()}`, pageWidth - 70, y);
  doc.text('Pimpinan LKP Palapa Computer', pageWidth - 70, y + 5);

  if (ttdUrl) {
    try {
      doc.addImage(ttdUrl, 'PNG', pageWidth - 65, y + 8, 40, 20); // lgtm[js/hardcoded-credentials]
    } catch { /* jika gambar gagal dimuat (mis. CORS), lewati */ }
  }

  doc.setFont('helvetica', 'bold');
  doc.text(namaPimpinan, pageWidth - 70, y + 32);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(140);
  doc.text(`Dicetak otomatis oleh sistem pada ${tanggalIndo()}`, 14, doc.internal.pageSize.getHeight() - 8);
  doc.setTextColor(0);
}

export interface PesertaRow {
  no?: number;
  no_bp?: string;
  nama: string;
  tempat_tanggal_lahir?: string;
  asal_sekolah?: string;
  no_hp?: string;
  alamat?: string;
  tanggal_mulai?: string;
  status?: string;
  instruktur?: string;
}

async function buildLaporanPPKTDoc(rows: PesertaRow[], opts: { angkatan?: string; ttdUrl?: string; namaPimpinan?: string } = {}) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const startY = await drawHeader(doc, 'LAPORAN PESERTA PROGRAM PPKT', opts.angkatan ? `Angkatan / Periode: ${opts.angkatan}` : undefined);

  autoTable(doc, {
    startY,
    head: [['No', 'No. BP', 'Nama Lengkap', 'Tempat, Tgl Lahir', 'Asal Sekolah', 'No HP', 'Alamat', 'Status']],
    body: rows.map((r, i) => [
      r.no ?? i + 1,
      r.no_bp ?? '-',
      r.nama,
      r.tempat_tanggal_lahir ?? '-',
      r.asal_sekolah ?? '-',
      r.no_hp ?? '-',
      r.alamat ?? '-',
      r.status ?? '-',
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [99, 102, 241], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 246, 250] },
    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 10;
  doc.setFontSize(9);
  doc.text(`Total Peserta PPKT: ${rows.length}`, 14, finalY);
  drawFooter(doc, finalY + 10, opts.namaPimpinan, opts.ttdUrl);

  return doc;
}

export async function exportLaporanPPKT(rows: PesertaRow[], opts: { angkatan?: string; ttdUrl?: string; namaPimpinan?: string } = {}) {
  const doc = await buildLaporanPPKTDoc(rows, opts);
  doc.save(`Laporan_PPKT_${opts.angkatan ?? tanggalIndo()}.pdf`);
}

export async function previewLaporanPPKT(rows: PesertaRow[], opts: { angkatan?: string; ttdUrl?: string; namaPimpinan?: string } = {}): Promise<string> {
  const doc = await buildLaporanPPKTDoc(rows, opts);
  return doc.output('bloburl') as unknown as string;
}

async function buildLaporanPrivatDoc(rows: PesertaRow[], opts: { periode?: string; ttdUrl?: string; namaPimpinan?: string } = {}) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const startY = await drawHeader(doc, 'LAPORAN PESERTA PROGRAM PRIVAT', opts.periode ? `Periode: ${opts.periode}` : `Dicetak: ${tanggalIndo()}`);

  autoTable(doc, {
    startY,
    head: [['No', 'Nama Lengkap', 'No HP', 'Alamat', 'Tgl Mulai', 'Instruktur', 'Status']],
    body: rows.map((r, i) => [
      r.no ?? i + 1,
      r.nama,
      r.no_hp ?? '-',
      r.alamat ?? '-',
      r.tanggal_mulai ?? '-',
      r.instruktur ?? '-',
      r.status ?? '-',
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [245, 158, 11], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 247, 240] },
    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 10;
  doc.setFontSize(9);
  doc.text(`Total Peserta Privat: ${rows.length}`, 14, finalY);
  drawFooter(doc, finalY + 10, opts.namaPimpinan, opts.ttdUrl);

  return doc;
}

export async function exportLaporanPrivat(rows: PesertaRow[], opts: { periode?: string; ttdUrl?: string; namaPimpinan?: string } = {}) {
  const doc = await buildLaporanPrivatDoc(rows, opts);
  doc.save(`Laporan_Privat_${opts.periode ?? tanggalIndo()}.pdf`);
}

export async function previewLaporanPrivat(rows: PesertaRow[], opts: { periode?: string; ttdUrl?: string; namaPimpinan?: string } = {}): Promise<string> {
  const doc = await buildLaporanPrivatDoc(rows, opts);
  return doc.output('bloburl') as unknown as string;
}

export interface TransaksiRow {
  tanggal: string;
  nama_peserta: string;
  jenis_program: 'ppkt' | 'privat';
  keterangan?: string;
  jumlah: number;
  status?: string;
}

async function buildLaporanKeuanganDoc(
  transaksi: TransaksiRow[],
  opts: { program?: 'ppkt' | 'privat' | 'semua'; periodeAwal?: string; periodeAkhir?: string; ttdUrl?: string; namaPimpinan?: string } = {}
) {
  const program = opts.program ?? 'semua';
  const filtered = program === 'semua' ? transaksi : transaksi.filter(t => t.jenis_program === program);
  const sorted = [...filtered].sort((a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime());

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const judulProgram = program === 'ppkt' ? 'PROGRAM PPKT' : program === 'privat' ? 'PROGRAM PRIVAT' : 'SEMUA PROGRAM';
  const subjudul = opts.periodeAwal && opts.periodeAkhir
    ? `Periode ${opts.periodeAwal} s/d ${opts.periodeAkhir} · ${judulProgram}`
    : `${judulProgram} · Dicetak ${tanggalIndo()}`;
  const startY = await drawHeader(doc, 'LAPORAN KEUANGAN', subjudul);

  autoTable(doc, {
    startY,
    head: [['No', 'Tanggal', 'Nama Peserta', 'Program', 'Keterangan', 'Jumlah', 'Status']],
    body: sorted.map((t, i) => [
      i + 1,
      t.tanggal,
      t.nama_peserta,
      t.jenis_program.toUpperCase(),
      t.keterangan ?? '-',
      formatRupiah(t.jumlah),
      t.status ?? '-',
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [16, 185, 129], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [240, 250, 245] },
    columnStyles: { 5: { halign: 'right' } },
    margin: { left: 14, right: 14 },
  });

  const total = sorted.reduce((s, t) => s + (t.jumlah || 0), 0);
  const finalY = (doc as any).lastAutoTable.finalY + 10;

  if (program === 'semua') {
    const totalPpkt = sorted.filter(t => t.jenis_program === 'ppkt').reduce((s, t) => s + t.jumlah, 0);
    const totalPrivat = sorted.filter(t => t.jenis_program === 'privat').reduce((s, t) => s + t.jumlah, 0);
    doc.setFontSize(9);
    doc.text(`Total PPKT   : ${formatRupiah(totalPpkt)}`, 14, finalY);
    doc.text(`Total Privat : ${formatRupiah(totalPrivat)}`, 14, finalY + 6);
    doc.setFont('helvetica', 'bold');
    doc.text(`Total Keseluruhan : ${formatRupiah(total)}`, 14, finalY + 12);
    doc.setFont('helvetica', 'normal');
    drawFooter(doc, finalY + 22, opts.namaPimpinan, opts.ttdUrl);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.text(`Total Pendapatan ${judulProgram}: ${formatRupiah(total)}`, 14, finalY);
    doc.setFont('helvetica', 'normal');
    drawFooter(doc, finalY + 10, opts.namaPimpinan, opts.ttdUrl);
  }

  return { doc, judulProgram };
}

export async function exportLaporanKeuangan(
  transaksi: TransaksiRow[],
  opts: { program?: 'ppkt' | 'privat' | 'semua'; periodeAwal?: string; periodeAkhir?: string; ttdUrl?: string; namaPimpinan?: string } = {}
) {
  const { doc, judulProgram } = await buildLaporanKeuanganDoc(transaksi, opts);
  doc.save(`Laporan_Keuangan_${judulProgram.replace(/\s+/g, '_')}_${tanggalIndo().replace(/\s+/g, '_')}.pdf`);
}

export async function previewLaporanKeuangan(
  transaksi: TransaksiRow[],
  opts: { program?: 'ppkt' | 'privat' | 'semua'; periodeAwal?: string; periodeAkhir?: string; ttdUrl?: string; namaPimpinan?: string } = {}
): Promise<string> {
  const { doc } = await buildLaporanKeuanganDoc(transaksi, opts);
  return doc.output('bloburl') as unknown as string;
}