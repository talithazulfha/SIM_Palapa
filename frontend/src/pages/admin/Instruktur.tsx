import { useEffect, useState } from 'react';
import { instrukturApi, kelasApi, jadwalApi } from '../../lib/api';
import { useToast } from '../../components/ui/Toast';
import { todayStr, STATUS_LABEL, STATUS_COLOR } from '../../lib/auth';

const HARI_LABEL: Record<string, string> = {
  senin: 'Senin', selasa: 'Selasa', rabu: 'Rabu', kamis: 'Kamis', jumat: 'Jumat', sabtu: 'Sabtu', minggu: 'Minggu',
};

export default function AdminInstrukturPage() {
  const { showToast } = useToast();
  const [list, setList]         = useState<any[]>([]);
  const [kelas, setKelas]     = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);

  const [showDetail, setShowDetail]     = useState(false);
  const [detailIns, setDetailIns]       = useState<any>(null);
  const [kelasDiampu, setKelasDiampu] = useState<any[]>([]);
  const [pesertaPrivatDiampu, setPesertaPrivatDiampu] = useState<any[]>([]);
  const [jadwalPrivatDiampu, setJadwalPrivatDiampu] = useState<any[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [showTambah, setShowTambah]             = useState(false);
  const [showEdit, setShowEdit]                 = useState(false);
  const [showAssign, setShowAssign]             = useState(false);

  const [tambahForm, setTambahForm] = useState({ nama:'', no_hp:'', nik:'' });
  const [editForm, setEditForm]     = useState({ nama:'', no_hp:'', nik:'' });
  const [editTarget, setEditTarget] = useState<any>(null);
  const [assignForm, setAssignForm] = useState({ instruktur_id:'', kelas_id:'', tanggal_mulai: todayStr() });

  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState('');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const kelasPPKT = kelas.filter(m => m.jenis_program === 'ppkt' && m.aktif !== false);

  async function load() {
    setLoading(true);
    try {
      const [ins, mkl] = await Promise.all([instrukturApi.findAll(), kelasApi.findAll()]);
      setList(Array.isArray(ins) ? ins : []);
      setKelas(Array.isArray(mkl) ? mkl : []);
    } catch (e:any) { showToast(e.message,'error'); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function openDetail(ins: any) {
    setDetailIns(ins); setKelasDiampu([]); setPesertaPrivatDiampu([]); setJadwalPrivatDiampu([]); setShowDetail(true); setLoadingDetail(true);
    try {
      const [mk, pp, jp] = await Promise.all([
        instrukturApi.getKelasDiampu(ins.id_instruktur),
        instrukturApi.getPesertaPrivat(ins.id_instruktur),
        jadwalApi.jadwalMilikInstruktur(ins.id_instruktur),
      ]);
      setKelasDiampu(Array.isArray(mk) ? mk : []);
      setPesertaPrivatDiampu(Array.isArray(pp) ? pp : []);
      setJadwalPrivatDiampu(Array.isArray(jp) ? jp : []);
    } catch { setKelasDiampu([]); setPesertaPrivatDiampu([]); setJadwalPrivatDiampu([]); }
    finally { setLoadingDetail(false); }
  }
  function closeDetail() { setShowDetail(false); setDetailIns(null); }

  async function handleTambah(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setErr('');
    try {
      const res:any = await instrukturApi.create(tambahForm);
      showToast(`Berhasil! Username: ${res.username} | Password: ${res.password_default}`);
      setShowTambah(false); setTambahForm({ nama:'', no_hp:'', nik:'' }); load();
    } catch (e:any) { setErr(e.message); }
    finally { setSaving(false); }
  }

  function openEdit(ins: any) {
    setEditTarget(ins);
    setEditForm({ nama: ins.akun?.nama||'', no_hp: ins.akun?.no_hp||'', nik: ins.akun?.nik||'' });
    setErr(''); setShowEdit(true);
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setErr('');
    try {
      await instrukturApi.update(editTarget.id_instruktur, editForm);
      showToast('Data instruktur berhasil diperbarui');
      setShowEdit(false); load();
      if (showDetail && detailIns?.id_instruktur === editTarget.id_instruktur)
        setDetailIns((d: any) => ({ ...d, akun: { ...d.akun, ...editForm } }));
    } catch (e:any) { setErr(e.message); }
    finally { setSaving(false); }
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!assignForm.instruktur_id || !assignForm.kelas_id) { setErr('Instruktur dan kelas wajib dipilih'); return; }
    setSaving(true); setErr('');
    try {
      const res: any = await instrukturApi.assignKelas({
        instruktur_id: +assignForm.instruktur_id,
        kelas_id:     +assignForm.kelas_id,
        tanggal_mulai: assignForm.tanggal_mulai,
      });

      if (res.diganti && res.instruktur_lama) {
        showToast(`Berhasil! Instruktur sebelumnya (${res.instruktur_lama}) telah digantikan.`, 'warning');
      } else {
        showToast('Instruktur berhasil di-assign ke kelas PPKT');
      }

      setShowAssign(false);
      setAssignForm({ instruktur_id:'', kelas_id:'', tanggal_mulai: todayStr() });
      if (showDetail && detailIns && +assignForm.instruktur_id === detailIns.id_instruktur) {
        const mk = await instrukturApi.getKelasDiampu(detailIns.id_instruktur);
        setKelasDiampu(Array.isArray(mk) ? mk : []);
      }
    } catch (e:any) { setErr(e.message); }
    finally { setSaving(false); }
  }

  async function handleNonaktif(id: number) {
    if (!confirm('Nonaktifkan instruktur ini?')) return;
    try { await instrukturApi.nonaktif(id); showToast('Instruktur dinonaktifkan'); load(); }
    catch (e:any) { showToast(e.message,'error'); }
  }

  async function handleUploadTTD(id: number, file: File) {
    try { await instrukturApi.uploadTTDFile(id, file); showToast('TTD berhasil diupload'); load(); }
    catch (e:any) { showToast(e.message,'error'); }
  }

  const aktifList = list.filter(i => i.aktif !== false);

  const filtered = list.filter((ins) => {
    const q = search.toLowerCase();
    const cocokSearch = !q ||
      ins.akun?.nama?.toLowerCase().includes(q) ||
      ins.akun?.username?.toLowerCase().includes(q) ||
      ins.akun?.no_hp?.includes(q) ||
      ins.akun?.nik?.includes(q);
    const cocokStatus = filterStatus
      ? (filterStatus === 'aktif' ? ins.aktif !== false : ins.aktif === false)
      : true;
    return cocokSearch && cocokStatus;
  });

  function getNamaPesertaPrivat(im: any) {
    return (
      im.pendaftaran?.peserta?.akun?.nama ||
      im.peserta?.akun?.nama ||
      im.nama_peserta ||
      '—'
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Instruktur</h1>
          <p className="page-sub">Kelola data instruktur LKP Palapa</p>
        </div>
        <div style={{ display:'flex', gap:'8px', flexWrap:'wrap' }}>
          <button className="btn btn-secondary" onClick={() => {
            setErr(''); setAssignForm({ instruktur_id:'', kelas_id:'', tanggal_mulai: todayStr() }); setShowAssign(true);
          }}>📚 Assign Kelas PPKT</button>
          <button className="btn btn-primary" onClick={() => { setErr(''); setShowTambah(true); }}>+ Tambah Instruktur</button>
        </div>
      </div>

      <div style={{ display:'flex', gap:'10px', marginBottom:'16px', flexWrap:'wrap', alignItems:'center' }}>
        <input className="form-input" style={{ maxWidth:'220px' }} placeholder="Cari nama / username / No. HP..."
          value={search} onChange={e => setSearch(e.target.value)} />
        <select className="form-select" style={{ width:'auto' }} value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}>
          <option value="">Semua Status</option>
          <option value="aktif">Aktif</option>
          <option value="nonaktif">Nonaktif</option>
        </select>
        <span style={{ fontSize:'.8rem', color:'var(--text3)' }}>{filtered.length} data</span>
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">Daftar Instruktur ({list.length})</span></div>
        {loading ? <div className="loading"><div className="spinner" /></div> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>#</th><th>Nama</th><th>Username</th><th>No. HP</th><th>NIK</th><th>TTD</th><th>Status</th><th>Aksi</th></tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign:'center', color:'var(--text3)', padding:'32px' }}>
                    {list.length === 0 ? 'Belum ada instruktur' : 'Tidak ada instruktur yang cocok dengan filter'}
                  </td></tr>
                ) : filtered.map((ins:any, i) => (
                  <tr key={ins.id_instruktur}>
                    <td style={{ color:'var(--text3)' }}>{i+1}</td>
                    <td style={{ fontWeight:500 }}>{ins.akun?.nama}</td>
                    <td style={{ fontFamily:'monospace', fontSize:'.78rem', color:'var(--text2)' }}>{ins.akun?.username}</td>
                    <td>{ins.akun?.no_hp||'—'}</td>
                    <td style={{ fontSize:'.76rem', color:'var(--text3)' }}>{ins.akun?.nik||'—'}</td>
                    <td>
                      {ins.ttd_url
                        ? <div style={{ display:'flex', gap:'4px', alignItems:'center' }}>
                            <a href={ins.ttd_url} target="_blank" rel="noreferrer" className="badge badge-green">Ada ↗</a>
                            <label style={{ cursor:'pointer', padding:'2px 6px', borderRadius:'4px', background:'var(--bg2)', border:'1px solid var(--border)', fontSize:'.72rem' }}>
                              ↺<input type="file" accept=".jpg,.jpeg,.png" style={{ display:'none' }}
                                onChange={e => { const f=e.target.files?.[0]; if(f) handleUploadTTD(ins.id_instruktur,f); e.target.value=''; }} />
                            </label>
                          </div>
                        : <label className="badge badge-gray" style={{ cursor:'pointer' }}>
                            ⬆ Upload
                            <input type="file" accept=".jpg,.jpeg,.png" style={{ display:'none' }}
                              onChange={e => { const f=e.target.files?.[0]; if(f) handleUploadTTD(ins.id_instruktur,f); e.target.value=''; }} />
                          </label>
                      }
                    </td>
                    <td>
                      <span className={`badge ${ins.aktif !== false ? 'badge-green' : 'badge-red'}`}>
                        {ins.aktif !== false ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display:'flex', gap:'4px' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openDetail(ins)}>Detail</button>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(ins)}>Edit</button>
                        {ins.aktif !== false && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleNonaktif(ins.id_instruktur)}>Nonaktif</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showDetail && detailIns && (
        <div className="modal-backdrop" onClick={closeDetail}>
          <div className="modal" style={{ maxWidth:'560px', maxHeight:'90vh', overflowY:'auto' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Detail Instruktur</span>
              <div style={{ marginLeft:'auto', display:'flex', gap:'6px' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => { closeDetail(); openEdit(detailIns); }}>✏ Edit</button>
                <button className="btn-icon" onClick={closeDetail}>✕</button>
              </div>
            </div>
            <div className="modal-body">
              <div style={{ width:44, height:44, borderRadius:'10px', background:'var(--blue)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:'1.1rem', marginBottom:'14px' }}>
                {detailIns.akun?.nama?.charAt(0)}
              </div>
              {[
                ['Nama',     detailIns.akun?.nama],
                ['Username', detailIns.akun?.username],
                ['No. HP',   detailIns.akun?.no_hp||'—'],
                ['NIK',      detailIns.akun?.nik||'—'],
                ['Status',   detailIns.aktif !== false ? 'Aktif' : 'Nonaktif'],
              ].map(([l,v]) => (
                <div key={String(l)} style={{ display:'flex', justifyContent:'space-between', padding:'5px 0', borderBottom:'1px solid var(--border)', fontSize:'.83rem' }}>
                  <span style={{ color:'var(--text3)' }}>{l}</span>
                  <span style={{ fontWeight:500 }}>{v}</span>
                </div>
              ))}
              {detailIns.ttd_url && (
                <div style={{ marginTop:'12px' }}>
                  <div style={{ fontSize:'.76rem', color:'var(--text3)', marginBottom:'6px' }}>Tanda Tangan:</div>
                  <img src={detailIns.ttd_url} alt="TTD" style={{ maxHeight:'60px', maxWidth:'160px', border:'1px solid var(--border)', borderRadius:'6px' }} />
                </div>
              )}

              <div style={{ marginTop:'18px' }}>
                <div style={{ fontWeight:600, fontSize:'.82rem', marginBottom:'8px', color:'var(--text2)' }}>
                  Kelas PPKT Diampu
                </div>
                {loadingDetail ? (
                  <div className="spinner" style={{ width:16, height:16, borderWidth:2 }} />
                ) : kelasDiampu.length === 0 ? (
                  <p style={{ fontSize:'.78rem', color:'var(--text3)' }}>Belum ada kelas PPKT yang diampu</p>
                ) : (
                  <div className="table-wrap" style={{ marginBottom:'10px' }}>
                    <table>
                      <thead>
                        <tr><th>Kelas</th><th>Status</th><th>Mulai</th></tr>
                      </thead>
                      <tbody>
                        {kelasDiampu.map((im: any) => (
                          <tr key={im.id}>
                            <td style={{ fontWeight:500 }}>{im.kelas?.nama}</td>
                            <td>
                              <span className={`badge ${im.is_aktif ? 'badge-green' : 'badge-gray'}`}>
                                {im.is_aktif ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </td>
                            <td style={{ fontSize:'.76rem', color:'var(--text3)' }}>{im.tanggal_mulai || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <button className="btn btn-secondary btn-sm" style={{ width:'100%' }}
                  onClick={() => {
                    setAssignForm({ instruktur_id: String(detailIns.id_instruktur), kelas_id:'', tanggal_mulai: todayStr() });
                    setErr(''); setShowAssign(true);
                  }}>
                  + Assign Kelas PPKT ke Instruktur Ini
                </button>
              </div>

              <div style={{ marginTop:'18px' }}>
                <div style={{ fontWeight:600, fontSize:'.82rem', marginBottom:'8px', color:'var(--text2)' }}>
                  Peserta Privat Diampu
                </div>
                <p style={{ fontSize:'.74rem', color:'var(--text3)', marginBottom:'8px' }}>
                  Daftar ini terisi otomatis dari jadwal yang dipilih peserta sendiri, tidak bisa diassign manual dari sini.
                </p>
                {loadingDetail ? (
                  <div className="spinner" style={{ width:16, height:16, borderWidth:2 }} />
                ) : pesertaPrivatDiampu.length === 0 ? (
                  <p style={{ fontSize:'.78rem', color:'var(--text3)' }}>Belum ada peserta privat yang memilih instruktur ini</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr><th>Peserta</th><th>Status</th><th>Mulai</th></tr>
                      </thead>
                      <tbody>
                        {pesertaPrivatDiampu.map((im: any) => (
                          <tr key={im.id}>
                            <td style={{ fontWeight:500 }}>{getNamaPesertaPrivat(im)}</td>
                            <td>
                              <span className={`badge ${im.is_aktif ? 'badge-green' : 'badge-gray'}`}>
                                {im.is_aktif ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </td>
                            <td style={{ fontSize:'.76rem', color:'var(--text3)' }}>{im.tanggal_mulai || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div style={{ marginTop:'18px' }}>
                <div style={{ fontWeight:600, fontSize:'.82rem', marginBottom:'8px', color:'var(--text2)' }}>
                  Jadwal Privat & Peserta per Sesi
                </div>
                {loadingDetail ? (
                  <div className="spinner" style={{ width:16, height:16, borderWidth:2 }} />
                ) : jadwalPrivatDiampu.length === 0 ? (
                  <p style={{ fontSize:'.78rem', color:'var(--text3)' }}>Instruktur ini belum membuka jadwal privat</p>
                ) : (
                  jadwalPrivatDiampu.map((j: any) => (
                    <div key={j.id_jadwal} style={{ border:'1px solid var(--border)', borderRadius:'8px', padding:'10px 12px', marginBottom:'8px' }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'6px' }}>
                        <span style={{ fontWeight:600, fontSize:'.82rem' }}>
                          {HARI_LABEL[j.hari] || j.hari}, {j.jam_mulai}–{j.jam_selesai}
                        </span>
                        <div style={{ display:'flex', gap:'6px', alignItems:'center' }}>
                          <span className={`badge ${j.aktif !== false ? 'badge-green' : 'badge-gray'}`}>{j.aktif !== false ? 'Aktif' : 'Nonaktif'}</span>
                          <span style={{ fontSize:'.74rem', color:'var(--text3)' }}>
                            {j.peserta_terdaftar?.length || 0}/{j.kuota} kuota
                          </span>
                        </div>
                      </div>
                      {(!j.peserta_terdaftar || j.peserta_terdaftar.length === 0) ? (
                        <p style={{ fontSize:'.76rem', color:'var(--text3)', margin:0 }}>Belum ada peserta di sesi ini</p>
                      ) : (
                        <ul style={{ margin:0, paddingLeft:'18px', fontSize:'.78rem' }}>
                          {j.peserta_terdaftar.map((pt: any) => (
                            <li key={pt.id_pendaftaran}>{pt.nama} <span style={{ color:'var(--text3)' }}>({pt.nomor_identitas || '—'})</span></li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeDetail}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {showTambah && (
        <div className="modal-backdrop" onClick={() => setShowTambah(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Tambah Instruktur</span>
              <button className="btn-icon" onClick={() => setShowTambah(false)}>✕</button>
            </div>
            <form onSubmit={handleTambah}>
              <div className="modal-body">
                {err && <div className="alert alert-error">{err}</div>}
                <div className="form-group">
                  <label className="form-label">Nama *</label>
                  <input className="form-input" required value={tambahForm.nama}
                    onChange={e => setTambahForm(f => ({ ...f, nama: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">No. HP * <span style={{ fontSize:'.74rem', color:'var(--text3)' }}>(angka saja)</span></label>
                  <input className="form-input" required inputMode="numeric" value={tambahForm.no_hp}
                    onChange={e => setTambahForm(f => ({ ...f, no_hp: e.target.value.replace(/\D/g,'') }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">NIK <span style={{ fontSize:'.74rem', color:'var(--text3)' }}>(opsional)</span></label>
                  <input className="form-input" inputMode="numeric" value={tambahForm.nik}
                    onChange={e => setTambahForm(f => ({ ...f, nik: e.target.value.replace(/\D/g,'') }))} />
                </div>
                <div className="alert alert-amber" style={{ fontSize:'.78rem', marginBottom:0 }}>
                  Username: <strong>instruktur_{tambahForm.no_hp||'…'}</strong> · Password: <strong>123456</strong>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTambah(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEdit && (
        <div className="modal-backdrop" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Instruktur</span>
              <button className="btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                {err && <div className="alert alert-error">{err}</div>}
                <div className="form-group">
                  <label className="form-label">Nama *</label>
                  <input className="form-input" required value={editForm.nama}
                    onChange={e => setEditForm(f => ({ ...f, nama: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">No. HP *</label>
                  <input className="form-input" required inputMode="numeric" value={editForm.no_hp}
                    onChange={e => setEditForm(f => ({ ...f, no_hp: e.target.value.replace(/\D/g,'') }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">NIK</label>
                  <input className="form-input" inputMode="numeric" value={editForm.nik}
                    onChange={e => setEditForm(f => ({ ...f, nik: e.target.value.replace(/\D/g,'') }))} />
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

      {showAssign && (
        <div className="modal-backdrop" onClick={() => setShowAssign(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Assign Instruktur → Kelas PPKT</span>
              <button className="btn-icon" onClick={() => setShowAssign(false)}>✕</button>
            </div>
            <form onSubmit={handleAssign}>
              <div className="modal-body">
                <div className="alert alert-amber" style={{ fontSize:'.78rem', marginBottom:'14px' }}>
                  ⚠ Setiap kelas PPKT hanya boleh 1 instruktur aktif. Instruktur sebelumnya otomatis dinonaktifkan.
                </div>
                {err && <div className="alert alert-error">{err}</div>}
                <div className="form-group">
                  <label className="form-label">Instruktur *</label>
                  <select className="form-select" required value={assignForm.instruktur_id}
                    onChange={e => setAssignForm(f => ({ ...f, instruktur_id: e.target.value }))}>
                    <option value="">— Pilih instruktur —</option>
                    {aktifList.map(ins => (
                      <option key={ins.id_instruktur} value={ins.id_instruktur}>
                        {ins.akun?.nama} ({ins.akun?.no_hp||ins.akun?.username})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Mata Kuliah PPKT *</label>
                  <select className="form-select" required value={assignForm.kelas_id}
                    onChange={e => setAssignForm(f => ({ ...f, kelas_id: e.target.value }))}>
                    <option value="">— Pilih kelas PPKT —</option>
                    {kelasPPKT.map(m => (
                      <option key={m.id_kelas} value={m.id_kelas}>{m.nama}</option>
                    ))}
                  </select>
                  {kelasPPKT.length === 0 && (
                    <p style={{ fontSize:'.76rem', color:'var(--text3)', marginTop:'4px' }}>
                      Belum ada kelas PPKT aktif. Tambahkan di menu Mata Kuliah.
                    </p>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label">Tanggal Mulai *</label>
                  <input type="date" className="form-input" required
                    min={todayStr()} value={assignForm.tanggal_mulai}
                    onChange={e => setAssignForm(f => ({ ...f, tanggal_mulai: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAssign(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Assign'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}