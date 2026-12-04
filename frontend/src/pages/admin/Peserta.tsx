import { useEffect, useState, useCallback } from 'react';
import { pendaftaranApi, pesertaApi, pembayaranApi, uploadApi, instrukturApi } from '../../lib/api';
import { formatDate, formatRupiah, STATUS_LABEL, STATUS_COLOR } from '../../lib/auth';
import { useToast } from '../../components/ui/Toast';


function printKwitansi(pembayaran: any, pend: any) {
  const nama = pend?.peserta?.akun?.nama || '—';
  const noId = pend?.nomor_identitas || '—';
  const prog = pend?.program?.toUpperCase() || '—';
  const tgl  = pembayaran.tanggal_approved
    ? new Date(pembayaran.tanggal_approved).toLocaleDateString('id-ID', { day:'2-digit', month:'long', year:'numeric' })
    : new Date().toLocaleDateString('id-ID', { day:'2-digit', month:'long', year:'numeric' });
  const nominal = new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',minimumFractionDigits:0}).format(pembayaran.nominal);
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8">
<title>Kwitansi ${pembayaran.nomor_kwitansi}</title>
<style>body{font-family:Arial,sans-serif;padding:20px}
.box{max-width:600px;margin:auto;border:2px solid #1e3a5f;border-radius:8px;padding:24px}
.hdr{text-align:center;border-bottom:2px solid #1e3a5f;padding-bottom:12px;margin-bottom:14px}
.hdr h2{margin:0;color:#1e3a5f}.nom{text-align:center;font-size:1.1rem;font-weight:700;color:#1e3a5f;margin-bottom:18px;letter-spacing:2px}
.row{display:flex;padding:5px 0;border-bottom:1px dotted #ddd;font-size:.88rem}.lbl{width:180px;color:#666;flex-shrink:0}.val{font-weight:600}
.total{text-align:right;font-size:1.15rem;font-weight:700;color:#1e3a5f;margin-top:14px}
.foot{margin-top:28px;display:flex;justify-content:space-between;font-size:.82rem}
.ttd{text-align:center}.line{margin-top:60px;border-top:1px solid #333;width:140px;padding-top:4px}
@media print{body{padding:0}}</style></head><body>
<div class="box"><div class="hdr"><h2>LKP Palapa Computer</h2><p style="margin:0;font-size:.78rem;color:#555">Lembaga Kursus dan Pelatihan</p></div>
<div class="nom">KWITANSI No. ${pembayaran.nomor_kwitansi}</div>
<div class="row"><span class="lbl">Nama</span><span class="val">${nama}</span></div>
<div class="row"><span class="lbl">No. Identitas</span><span class="val">${noId}</span></div>
<div class="row"><span class="lbl">Program</span><span class="val">${prog}</span></div>
<div class="row"><span class="lbl">Jenis Pembayaran</span><span class="val">Pendaftaran</span></div>
<div class="row"><span class="lbl">Tanggal</span><span class="val">${tgl}</span></div>
<div class="total">Total: ${nominal}</div>
<div class="foot"><div>Diterima dengan baik</div><div class="ttd"><div style="font-size:.76rem;color:#666">${tgl}</div><div class="line">Petugas</div></div></div>
</div><script>window.onload=function(){window.print()}</script></body></html>`;
  const w = window.open('', '_blank', 'width=700,height=580');
  if (w) { w.document.write(html); w.document.close(); }
}

const DOKUMEN_DEF = [
  { label:'KTP',           key:'ktp',      field:'ktp_url' },
  { label:'Kartu Keluarga',key:'kk',       field:'kk_url' },
  { label:'Ijazah',        key:'ijazah',   field:'ijazah_url' },
  { label:'Pas Foto',      key:'pas_foto', field:'pas_foto_url' },
];

function toAbsoluteUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
  const base = apiUrl.replace(/\/api\/?$/, ''); 

  if (rawUrl.startsWith('http')) {
    try {
      const parsed = new URL(rawUrl);
      return `${base}${parsed.pathname}`;
    } catch {
      return rawUrl; 
    }
  }

  return `${base}/${rawUrl.replace(/^\//, '')}`;
}

function getDokumenUrl(pesertaDetail: any, field: string): string | null {
  if (!pesertaDetail) return null;
  if (pesertaDetail[field]) return toAbsoluteUrl(pesertaDetail[field]);
  if (pesertaDetail.dokumen?.[field]) return toAbsoluteUrl(pesertaDetail.dokumen[field]);
  if (pesertaDetail.akun?.[field]) return toAbsoluteUrl(pesertaDetail.akun[field]);
  return null;
}

function getNamaInstrukturPrivat(ip: any): string | null {
  if (!ip) return null;
  return (
    ip.instruktur?.akun?.nama ||
    ip.nama_instruktur ||
    ip.akun?.nama ||
    ip.nama ||
    null
  );
}

export default function AdminPesertaPage() {
  const { showToast } = useToast();
  const [list, setList]               = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState('');
  const [filterProgram, setFilterProgram] = useState('');
  const [filterStatus, setFilterStatus]   = useState('');
  const [uploading, setUploading]     = useState<Record<string,boolean>>({});

  const [showEdit, setShowEdit]       = useState(false);
  const [showBayar, setShowBayar]     = useState(false);

  const [showDetail, setShowDetail]   = useState(false);
  const [detailData, setDetailData]   = useState<any>(null);
  const [pesertaDetail, setPesertaDetail]     = useState<any>(null);
  const [riwayatPend, setRiwayatPend] = useState<any[]>([]);
  const [riwayatBayar, setRiwayatBayar] = useState<any[]>([]);
  const [statusBayar, setStatusBayar] = useState<any>(null);
  const [instrukturPeserta, setInstrukturPeserta] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [editTarget, setEditTarget]   = useState<any>(null);
  const [editForm, setEditForm] = useState({
    nama:'', no_hp:'', nik:'',
    tempat_lahir:'', tanggal_lahir:'', jenis_kelamin:'', asal_sekolah:'', alamat:'', nama_ayah:'', nama_ibu:'',
  });
  const [editErr, setEditErr]         = useState('');
  const [bayarTarget, setBayarTarget] = useState<any>(null);
  const [bayarNominal, setBayarNominal] = useState<number>(0);
  const [bayarCatatan, setBayarCatatan] = useState('');
  const [bayarErr, setBayarErr]       = useState('');
  const [saving, setSaving]           = useState(false);
  const [showUbahProgram, setShowUbahProgram] = useState(false);
  const [ubahProgramErr, setUbahProgramErr]   = useState('');
  const [ubahProgramSaving, setUbahProgramSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await pendaftaranApi.findAll(filterProgram||undefined, filterStatus||undefined);
      setList(data);
    } catch (e:any) { showToast(e.message,'error'); }
    finally { setLoading(false); }
  }, [filterProgram, filterStatus]);

  useEffect(() => { load(); }, [load]);

  async function loadInstrukturJikaPrivat(p: any) {
    if (p.program !== 'privat') { setInstrukturPeserta(null); return; }
    try {
      const ip = await instrukturApi.getInstrukturAktifPrivat(p.id_pendaftaran);
      setInstrukturPeserta(ip);
    } catch {
      setInstrukturPeserta(null);
    }
  }

  async function openDetail(p: any) {
    setDetailData(p);
    setPesertaDetail(null);
    setRiwayatPend([]);
    setRiwayatBayar([]);
    setStatusBayar(null);
    setInstrukturPeserta(null);
    setShowDetail(true);
    setLoadingDetail(true);
    try {
      const [det, rp, rb, sb] = await Promise.all([
        pesertaApi.findOne(p.peserta?.id_peserta),
        pendaftaranApi.findByPeserta(p.peserta?.id_peserta),
        pembayaranApi.riwayat(p.id_pendaftaran),
        pembayaranApi.statusPembayaran(p.id_pendaftaran),
      ]);
      setPesertaDetail(det);
      setRiwayatPend(rp);
      setRiwayatBayar(rb);
      setStatusBayar(sb);
      await loadInstrukturJikaPrivat(p);
    } catch {}
    finally { setLoadingDetail(false); }
  }

  function closeDetail() {
    setShowDetail(false);
    setDetailData(null);
  }

  async function refreshDetail(p: any) {
    try {
      const [det, rp, rb, sb] = await Promise.all([
        pesertaApi.findOne(p.peserta?.id_peserta),
        pendaftaranApi.findByPeserta(p.peserta?.id_peserta),
        pembayaranApi.riwayat(p.id_pendaftaran),
        pembayaranApi.statusPembayaran(p.id_pendaftaran),
      ]);
      setPesertaDetail(det);
      setRiwayatPend(rp);
      setRiwayatBayar(rb);
      setStatusBayar(sb);
      await loadInstrukturJikaPrivat(p);
    } catch {}
  }

  function validateOnlyAngka(val: string) { return /^[0-9]*$/.test(val); }

  async function handleUbahProgram(programBaru: 'ppkt' | 'privat') {
    if (!detailData) return;
    setUbahProgramSaving(true); setUbahProgramErr('');
    try {
      await pendaftaranApi.ubahProgram(detailData.id_pendaftaran, programBaru);
      showToast('Program peserta berhasil diubah');
      setShowUbahProgram(false);
      await load();
      await refreshDetail(detailData);
      setDetailData((d: any) => d ? { ...d, program: programBaru } : d);
    } catch (e:any) { setUbahProgramErr(e.message); }
    finally { setUbahProgramSaving(false); }
  }

  function openEdit(p: any) {
    setEditTarget(p);
    setEditForm({
      nama: p?.peserta?.akun?.nama || '',
      no_hp: p?.peserta?.akun?.no_hp || '',
      nik: p?.peserta?.akun?.nik || '',
      tempat_lahir: p?.peserta?.tempat_lahir || '',
      tanggal_lahir: p?.peserta?.tanggal_lahir || '',
      jenis_kelamin: p?.peserta?.jenis_kelamin || '',
      asal_sekolah: p?.peserta?.asal_sekolah || '',
      alamat: p?.peserta?.alamat || '',
      nama_ayah: p?.peserta?.nama_ayah || '',
      nama_ibu: p?.peserta?.nama_ibu || '',
    });
    setEditErr('');
    setShowEdit(true);
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateOnlyAngka(editForm.no_hp)) { setEditErr('No. HP hanya boleh angka'); return; }
    if (!validateOnlyAngka(editForm.nik))   { setEditErr('NIK hanya boleh angka'); return; }
    setSaving(true); setEditErr('');
    try {
      await pendaftaranApi.update(editTarget.id_pendaftaran, {
        nama: editForm.nama, no_hp: editForm.no_hp, nik: editForm.nik,
      });
      if (editTarget.peserta?.id_peserta) {
        await pesertaApi.updateBiodata(editTarget.peserta.id_peserta, {
          tempat_lahir: editForm.tempat_lahir || undefined,
          tanggal_lahir: editForm.tanggal_lahir || undefined,
          jenis_kelamin: (editForm.jenis_kelamin || undefined) as 'L' | 'P' | undefined,
          asal_sekolah: editForm.asal_sekolah || undefined,
          alamat: editForm.alamat || undefined,
          nama_ayah: editForm.nama_ayah || undefined,
          nama_ibu: editForm.nama_ibu || undefined,
        });
      }
      showToast('Data berhasil diperbarui');
      setShowEdit(false);
      load();
      if (showDetail && detailData?.id_pendaftaran === editTarget.id_pendaftaran) {
        await refreshDetail(editTarget);
      }
    } catch (e:any) { setEditErr(e.message); }
    finally { setSaving(false); }
  }

  function openBayar(p: any) {
    setBayarTarget(p);
    setBayarErr('');
    setBayarNominal(0);
    setBayarCatatan('');
    setShowBayar(true);
  }

  async function handleBayarPendaftaran(e: React.FormEvent) {
    e.preventDefault();
    if (!bayarNominal || bayarNominal <= 0) { setBayarErr('Nominal harus diisi'); return; }
    setSaving(true); setBayarErr('');
    try {
      await pembayaranApi.input({
        pendaftaran_id: bayarTarget.id_pendaftaran,
        jenis: 'pendaftaran',
        nominal: bayarNominal,
        catatan: bayarCatatan,
      });
      showToast('Pembayaran pendaftaran berhasil diinput, menunggu persetujuan');
      setShowBayar(false);
      setBayarNominal(0); setBayarCatatan('');
      if (showDetail && detailData?.id_pendaftaran === bayarTarget.id_pendaftaran) {
        await refreshDetail(bayarTarget);
      }
    } catch (e:any) { setBayarErr(e.message); }
    finally { setSaving(false); }
  }

  async function handleApproveBayar(id: number) {
    try {
      const res = await pembayaranApi.approve(id);
      if (res.aktivasi) {
        showToast(`Disetujui! Akun: ${res.aktivasi.username} / ${res.aktivasi.password_default}`);
      } else { showToast('Pembayaran disetujui'); }
      load();
      if (showDetail && detailData) await refreshDetail(detailData);
    } catch (e:any) { showToast(e.message,'error'); }
  }

  async function handleTolakBayar(id: number) {
    const catatan = prompt('Alasan penolakan:');
    if (catatan === null) return;
    try {
      await pembayaranApi.tolak(id, catatan);
      showToast('Pembayaran ditolak');
      if (showDetail && detailData) await refreshDetail(detailData);
    } catch (e:any) { showToast(e.message,'error'); }
  }

  async function handleUploadDokumen(jenis: string, file: File) {
    const pesertaId = pesertaDetail?.id_peserta;
    if (!pesertaId) return;
    setUploading(u => ({ ...u, [jenis]: true }));
    try {
      await uploadApi.uploadDokumen(pesertaId, jenis, file);
      showToast(`${jenis.toUpperCase()} berhasil diupload`);
      const det = await pesertaApi.findOne(pesertaId);
      setPesertaDetail(det);
    } catch (e:any) { showToast(e.message,'error'); }
    finally { setUploading(u => ({ ...u, [jenis]: false })); }
  }

  const filtered = list.filter(p => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.peserta?.akun?.nama?.toLowerCase().includes(q) ||
      p.peserta?.akun?.no_hp?.includes(q) ||
      p.peserta?.akun?.nik?.includes(q) ||
      p.nomor_identitas?.toLowerCase().includes(q) ||
      p.peserta?.akun?.username?.toLowerCase().includes(q)
    );
  });

  const sudahBayarDaftar = statusBayar?.sudah_bayar_pendaftaran;
  const namaInstrukturPeserta = getNamaInstrukturPrivat(instrukturPeserta);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Peserta</h1>
          <p className="page-sub">Kelola data peserta & pendaftaran kursus</p>
        </div>
      </div>

      <div style={{ display:'flex', gap:'10px', marginBottom:'16px', flexWrap:'wrap', alignItems:'center' }}>
        <input className="form-input" style={{ maxWidth:'220px' }} placeholder="Cari nama / NIK / No. HP..."
          value={search} onChange={e => setSearch(e.target.value)} />
        <select className="form-select" style={{ width:'auto' }} value={filterProgram}
          onChange={e => { setFilterProgram(e.target.value); }}>
          <option value="">Semua Program</option>
          <option value="ppkt">PPKT</option>
          <option value="privat">Privat</option>
        </select>
        <select className="form-select" style={{ width:'auto' }} value={filterStatus}
          onChange={e => { setFilterStatus(e.target.value); }}>
          <option value="">Semua Status</option>
          <option value="menunggu_pembayaran">Menunggu Pembayaran</option>
          <option value="aktif">Aktif</option>
          <option value="selesai">Selesai</option>
          <option value="batal">Batal</option>
        </select>
        <span style={{ fontSize:'.8rem', color:'var(--text3)' }}>{filtered.length} data</span>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>No. Identitas</th>
                <th>Peserta</th>
                <th>NIK</th>
                <th>No. HP</th>
                <th>Program</th>
                <th>Status</th>
                <th>Dokumen</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign:'center', padding:'32px' }}><div className="spinner" style={{ margin:'auto' }} /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign:'center', color:'var(--text3)', padding:'32px' }}>Tidak ada data</td></tr>
              ) : filtered.map((p:any) => {
                const psr = p.peserta;
                const dok = psr ? [psr?.ktp_url, psr?.kk_url, psr?.ijazah_url, psr?.pas_foto_url].filter(Boolean).length : 0;
                return (
                  <tr key={p.id_pendaftaran}>
                    <td style={{ fontFamily:'monospace', fontSize:'.76rem', fontWeight:600, color:'var(--text2)' }}>
                      {p.nomor_identitas || '—'}
                    </td>
                    <td>
                      <div style={{ fontWeight:500 }}>{psr?.akun?.nama}</div>
                      <div style={{ fontSize:'.72rem', color:'var(--text3)' }}>{psr?.akun?.username}</div>
                    </td>
                    <td style={{ fontSize:'.78rem', color:'var(--text3)' }}>{psr?.akun?.nik || '—'}</td>
                    <td style={{ fontSize:'.78rem' }}>{psr?.akun?.no_hp || '—'}</td>
                    <td>
                      <span className={`badge ${p.program === 'ppkt' ? 'badge-blue' : 'badge-purple'}`}>
                        {p.program?.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${STATUS_COLOR[p.status] || 'badge-gray'}`}>
                        {STATUS_LABEL[p.status] || p.status}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${dok===4 ? 'badge-green' : dok>0 ? 'badge-amber' : 'badge-gray'}`}>
                        {dok}/4
                      </span>
                    </td>
                    <td>
                      <div style={{ display:'flex', gap:'4px' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openDetail(p)}>Detail</button>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(p)}>Edit</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showDetail && detailData && (
        <div className="modal-backdrop" onClick={closeDetail}>
          <div className="modal" style={{ maxWidth:'560px', maxHeight:'90vh', overflowY:'auto' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Detail Peserta</span>
              <div style={{ display:'flex', gap:'6px', marginLeft:'auto' }}>
                {detailData.status === 'aktif' && !detailData.sertifikat_generated && (
                  <button className="btn btn-secondary btn-sm" onClick={() => { setUbahProgramErr(''); setShowUbahProgram(true); }}>⇄ Ubah Program</button>
                )}
                <button className="btn btn-secondary btn-sm" onClick={() => { closeDetail(); openEdit(detailData); }}>✏ Edit</button>
                <button className="btn-icon" onClick={closeDetail}>✕</button>
              </div>
            </div>
            <div className="modal-body" style={{ paddingTop:'8px' }}>
              {loadingDetail ? (
                <div style={{ textAlign:'center', padding:'32px' }}><div className="spinner" style={{ margin:'auto' }} /></div>
              ) : (
                <>

                  <div style={{ marginBottom:'16px' }}>
                    <div style={{ fontWeight:600, fontSize:'.82rem', color:'var(--text2)', marginBottom:'8px' }}>Informasi Peserta</div>
                    {[
                      ['Nama',          detailData.peserta?.akun?.nama],
                      ['Username',      detailData.peserta?.akun?.username],
                      ['No. HP',        detailData.peserta?.akun?.no_hp || '—'],
                      ['NIK',           detailData.peserta?.akun?.nik || '—'],
                      ['Program',       detailData.program?.toUpperCase()],
                      ...(detailData.program === 'privat'
                        ? [['Instruktur', namaInstrukturPeserta || 'Belum di-assign']]
                        : []),
                      ['No. Identitas', detailData.nomor_identitas || '—'],
                      ['Status',        STATUS_LABEL[detailData.status] || detailData.status],
                      ['Tgl Daftar',    detailData.tanggal_daftar ? formatDate(detailData.tanggal_daftar) : '—'],
                    ].map(([l,v]) => (
                      <div key={String(l)} style={{ display:'flex', justifyContent:'space-between', padding:'5px 0', borderBottom:'1px solid var(--border)', fontSize:'.83rem' }}>
                        <span style={{ color:'var(--text3)' }}>{l}</span>
                        <span style={{ fontWeight:500 }}>{v}</span>
                      </div>
                    ))}
                  </div>

                  <div style={{ marginBottom:'16px' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'8px' }}>
                      <div style={{ fontWeight:600, fontSize:'.82rem', color:'var(--text2)' }}>Pembayaran Pendaftaran</div>
                      {!sudahBayarDaftar && (
                        <button className="btn btn-primary btn-sm" onClick={() => openBayar(detailData)}>
                          + Input Bayar
                        </button>
                      )}
                    </div>
                    {statusBayar && (
                      <div style={{ marginBottom:'8px' }}>
                        <span className={`badge ${sudahBayarDaftar ? 'badge-green' : 'badge-red'}`}>
                          {sudahBayarDaftar ? '✓ Pendaftaran Lunas' : '⚠ Belum Bayar Pendaftaran'}
                        </span>
                      </div>
                    )}
                    {riwayatBayar.filter(r => r.jenis === 'pendaftaran').length === 0 ? (
                      <p style={{ fontSize:'.8rem', color:'var(--text3)' }}>Belum ada riwayat pembayaran pendaftaran</p>
                    ) : riwayatBayar.filter(r => r.jenis === 'pendaftaran').map((r:any) => (
                      <div key={r.id_pembayaran} style={{ padding:'8px', border:'1px solid var(--border)', borderRadius:'8px', marginBottom:'6px' }}>
                        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'4px' }}>
                          <span style={{ fontWeight:600, fontSize:'.84rem' }}>{formatRupiah(r.nominal)}</span>
                          <span className={`badge ${STATUS_COLOR[r.status] || 'badge-gray'}`}>{STATUS_LABEL[r.status] || r.status}</span>
                        </div>
                        {r.nomor_kwitansi && <div style={{ fontSize:'.72rem', fontFamily:'monospace', color:'var(--text3)' }}>No. {r.nomor_kwitansi}</div>}
                        <div style={{ fontSize:'.72rem', color:'var(--text3)' }}>{formatDate(r.tanggal_input)}</div>
                        {r.catatan && <div style={{ fontSize:'.72rem', color:'var(--text3)' }}>{r.catatan}</div>}
                        <div style={{ display:'flex', gap:'4px', marginTop:'6px' }}>
                          {r.status === 'menunggu' && (
                            <>
                              <button className="btn btn-success btn-sm" onClick={() => handleApproveBayar(r.id_pembayaran)}>✓ Setujui</button>
                              <button className="btn btn-danger btn-sm" onClick={() => handleTolakBayar(r.id_pembayaran)}>✗ Tolak</button>
                            </>
                          )}
                          {r.status === 'approved' && r.nomor_kwitansi && (
                            <button className="btn btn-secondary btn-sm" onClick={() => printKwitansi(r, detailData)}>🖨 Kwitansi</button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ marginBottom:'16px' }}>
                    <div style={{ fontWeight:600, fontSize:'.82rem', color:'var(--text2)', marginBottom:'8px' }}>Dokumen</div>
                    {DOKUMEN_DEF.map(d => {
                      const url = getDokumenUrl(pesertaDetail, d.field);
                      return (
                        <div key={d.key} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'5px 0', borderBottom:'1px solid var(--border)', fontSize:'.82rem' }}>
                          <span style={{ color:'var(--text2)' }}>{d.label}</span>
                          <div style={{ display:'flex', gap:'4px', alignItems:'center' }}>
                            {url
                              ? <a href={url} target="_blank" rel="noreferrer" className="badge badge-green" style={{ cursor:'pointer' }}>Lihat ↗</a>
                              : <span className="badge badge-gray">Belum</span>}
                            <label style={{ cursor:'pointer', padding:'2px 7px', borderRadius:'4px', background:'var(--bg2)', border:'1px solid var(--border)', fontSize:'.74rem' }}>
                              {uploading[d.key] ? '...' : url ? '↺' : '⬆'}
                              <input type="file" accept=".jpg,.jpeg,.png,.pdf" style={{ display:'none' }}
                                disabled={uploading[d.key]}
                                onChange={e => { const f = e.target.files?.[0]; if (f) handleUploadDokumen(d.key, f); e.target.value = ''; }} />
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div>
                    <div style={{ fontWeight:600, fontSize:'.82rem', color:'var(--text2)', marginBottom:'8px' }}>Riwayat Pendaftaran</div>
                    {riwayatPend.length === 0 ? (
                      <p style={{ fontSize:'.8rem', color:'var(--text3)' }}>Tidak ada riwayat</p>
                    ) : riwayatPend.map((p:any) => (
                      <div key={p.id_pendaftaran} style={{ padding:'6px 8px', border:'1px solid var(--border)', borderRadius:'8px', marginBottom:'6px', fontSize:'.8rem' }}>
                        <div style={{ display:'flex', justifyContent:'space-between' }}>
                          <span className={`badge ${p.program === 'ppkt' ? 'badge-blue' : 'badge-purple'}`}>{p.program?.toUpperCase()}</span>
                          <span className={`badge ${STATUS_COLOR[p.status] || 'badge-gray'}`}>{STATUS_LABEL[p.status] || p.status}</span>
                        </div>
                        <div style={{ marginTop:'4px', color:'var(--text3)' }}>ID: {p.id_pendaftaran} · {formatDate(p.tanggal_daftar)}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeDetail}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {showEdit && (
        <div className="modal-backdrop" onClick={() => setShowEdit(false)}>
          <div className="modal" style={{ maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Data Peserta</span>
              <button className="btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                {editErr && <div className="alert alert-error">{editErr}</div>}
                <div className="form-group">
                  <label className="form-label">Nama Lengkap *</label>
                  <input className="form-input" required value={editForm.nama}
                    onChange={e => setEditForm(f => ({ ...f, nama: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">No. HP * <span style={{ color:'var(--text3)', fontSize:'.74rem' }}>(angka saja)</span></label>
                  <input className="form-input" required inputMode="numeric" value={editForm.no_hp}
                    onChange={e => { const v = e.target.value.replace(/\D/g,''); setEditForm(f => ({ ...f, no_hp: v })); }} />
                </div>
                <div className="form-group">
                  <label className="form-label">NIK * <span style={{ color:'var(--text3)', fontSize:'.74rem' }}>(angka saja)</span></label>
                  <input className="form-input" required inputMode="numeric" maxLength={16} value={editForm.nik}
                    onChange={e => { const v = e.target.value.replace(/\D/g,''); setEditForm(f => ({ ...f, nik: v })); }} />
                </div>

                <div className="form-group">
                  <label className="form-label">Tempat Lahir</label>
                  <input className="form-input" value={editForm.tempat_lahir}
                    onChange={e => setEditForm(f => ({ ...f, tempat_lahir: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tanggal Lahir</label>
                  <input type="date" className="form-input" value={editForm.tanggal_lahir}
                    onChange={e => setEditForm(f => ({ ...f, tanggal_lahir: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Jenis Kelamin</label>
                  <select className="form-select" value={editForm.jenis_kelamin}
                    onChange={e => setEditForm(f => ({ ...f, jenis_kelamin: e.target.value }))}>
                    <option value="">— Pilih —</option>
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Asal Sekolah</label>
                  <input className="form-input" value={editForm.asal_sekolah}
                    onChange={e => setEditForm(f => ({ ...f, asal_sekolah: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Alamat</label>
                  <textarea className="form-textarea" value={editForm.alamat}
                    onChange={e => setEditForm(f => ({ ...f, alamat: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Nama Ayah</label>
                  <input className="form-input" value={editForm.nama_ayah}
                    onChange={e => setEditForm(f => ({ ...f, nama_ayah: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Nama Ibu</label>
                  <input className="form-input" value={editForm.nama_ibu}
                    onChange={e => setEditForm(f => ({ ...f, nama_ibu: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEdit(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBayar && (
        <div className="modal-backdrop" onClick={() => setShowBayar(false)}>
          <div className="modal" style={{ maxWidth:'420px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Input Pembayaran Pendaftaran</span>
              <button className="btn-icon" onClick={() => setShowBayar(false)}>✕</button>
            </div>
            <form onSubmit={handleBayarPendaftaran}>
              <div className="modal-body">
                {bayarErr && <div className="alert alert-error">{bayarErr}</div>}
                <p style={{ fontSize:'.84rem', color:'var(--text2)', marginBottom:'12px' }}>
                  Peserta: <strong>{bayarTarget?.peserta?.akun?.nama}</strong>
                </p>
                <div className="form-group">
                  <label className="form-label">Nominal (Rp) *</label>
                  <input type="number" className="form-input" required min={1} value={bayarNominal || ''}
                    onChange={e => setBayarNominal(+e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Catatan</label>
                  <textarea className="form-textarea" value={bayarCatatan}
                    onChange={e => setBayarCatatan(e.target.value)} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowBayar(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Input Pembayaran'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showUbahProgram && detailData && (
        <div className="modal-backdrop" onClick={() => setShowUbahProgram(false)}>
          <div className="modal" style={{ maxWidth:'420px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Ubah Program Peserta</span>
              <button className="btn-icon" onClick={() => setShowUbahProgram(false)}>✕</button>
            </div>
            <div className="modal-body">
              {ubahProgramErr && <div className="alert alert-error">{ubahProgramErr}</div>}
              <p style={{ fontSize:'.84rem', color:'var(--text2)', marginBottom:'12px' }}>
                Peserta <strong>{detailData.peserta?.akun?.nama}</strong> saat ini terdaftar pada program{' '}
                <strong>{detailData.program?.toUpperCase()}</strong>. Pilih program baru di bawah ini.
              </p>
              <p style={{ fontSize:'.78rem', color:'var(--text3)', marginBottom:'16px' }}>
                Catatan: perubahan ke program PPKT hanya dapat dilakukan selama periode pendaftaran PPKT masih dibuka.
                Nomor identitas peserta akan digenerate ulang sesuai program baru.
              </p>
              <div style={{ display:'flex', gap:'8px' }}>
                {detailData.program !== 'privat' && (
                  <button className="btn btn-secondary" disabled={ubahProgramSaving} style={{ flex:1 }}
                    onClick={() => handleUbahProgram('privat')}>
                    {ubahProgramSaving ? 'Memproses...' : 'Ubah ke PRIVAT'}
                  </button>
                )}
                {detailData.program !== 'ppkt' && (
                  <button className="btn btn-primary" disabled={ubahProgramSaving} style={{ flex:1 }}
                    onClick={() => handleUbahProgram('ppkt')}>
                    {ubahProgramSaving ? 'Memproses...' : 'Ubah ke PPKT'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}