import { useEffect, useState } from 'react';
import { akunApi } from '../../lib/api';
import { useToast } from '../../components/ui/Toast';
import { formatDate } from '../../lib/auth';

export default function AdminAkunPage() {
  const { showToast } = useToast();
  const [list, setList]       = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [filterRole, setFilterRole] = useState('');

  const [showBuatPimpinan, setShowBuatPimpinan] = useState(false);
  const [showGantiSandi, setShowGantiSandi]     = useState(false);
  const [showEdit, setShowEdit]                 = useState(false);
  const [editTarget, setEditTarget]             = useState<any>(null);

  const [showHapus, setShowHapus]   = useState(false);
  const [hapusTarget, setHapusTarget] = useState<any>(null);

  const [pimpinanForm, setPimpinanForm]   = useState({ nama:'', no_hp:'', nik:'' });
  const [editForm, setEditForm]           = useState({ nama:'', no_hp:'', nik:'' });
  const [sandiForm, setSandiForm]         = useState({ old_password:'', new_password:'', konfirmasi:'' });
  const [saving, setSaving]   = useState(false);
  const [err, setErr]         = useState('');

  async function load() {
    try { const d = await akunApi.findAll(); setList(d); }
    catch (e:any) { showToast(e.message,'error'); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function handleToggle(id: number, aktif: boolean) {
    try {
      if (aktif) await akunApi.nonaktif(id); else await akunApi.aktif(id);
      showToast(`Akun ${aktif ? 'dinonaktifkan' : 'diaktifkan'}`);
      load();
    } catch (e:any) { showToast(e.message,'error'); }
  }

  function openEdit(a: any) {
    setEditTarget(a);
    setEditForm({ nama: a.nama||'', no_hp: a.no_hp||'', nik: a.nik||'' });
    setErr(''); setShowEdit(true);
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setErr('');
    try {
      await akunApi.update(editTarget.id_akun, editForm);
      showToast('Data akun berhasil diperbarui');
      setShowEdit(false); load();
    } catch (e:any) { setErr(e.message); }
    finally { setSaving(false); }
  }

  async function handleBuatPimpinan(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setErr('');
    try {
      const r:any = await akunApi.buatPimpinan(pimpinanForm);
      showToast(`Akun pimpinan dibuat! Username: ${r.username} | Password: ${r.password_default}`);
      setShowBuatPimpinan(false);
      setPimpinanForm({ nama:'', no_hp:'', nik:'' });
      load();
    } catch (e:any) { setErr(e.message); }
    finally { setSaving(false); }
  }

  async function handleGantiSandi(e: React.FormEvent) {
    e.preventDefault();
    if (sandiForm.new_password !== sandiForm.konfirmasi) { setErr('Password baru tidak cocok'); return; }
    setSaving(true); setErr('');
    try {
      const { authApi } = await import('../../lib/api');
      const { clearWajibGantiPassword } = await import('../../lib/auth');
      await authApi.changePassword(sandiForm.old_password, sandiForm.new_password);
      clearWajibGantiPassword();
      showToast('Password berhasil diubah');
      setShowGantiSandi(false);
      setSandiForm({ old_password:'', new_password:'', konfirmasi:'' });
    } catch (e:any) { setErr(e.message); }
    finally { setSaving(false); }
  }

  const ROLE_BADGE: Record<string,string> = {
    admin:'badge-red', instruktur:'badge-blue', peserta:'badge-green', pimpinan:'badge-purple',
  };

  const filtered = list.filter(a => {
    const q = search.toLowerCase();
    const matchS = !search || a.nama?.toLowerCase().includes(q) || a.username?.toLowerCase().includes(q) || a.no_hp?.includes(q);
    const matchR = !filterRole || a.role === filterRole;
    return matchS && matchR;
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Kelola Akun</h1>
          <p className="page-sub">Manajemen akun pengguna sistem</p>
        </div>
        <div style={{ display:'flex', gap:'8px' }}>
          <button className="btn btn-secondary" onClick={() => { setErr(''); setShowBuatPimpinan(true); }}>👔 Buat Pimpinan</button>
          <button className="btn btn-secondary" onClick={() => { setErr(''); setShowGantiSandi(true); }}>🔑 Ganti Password</button>
        </div>
      </div>

      <div style={{ display:'flex', gap:'10px', marginBottom:'16px', flexWrap:'wrap' }}>
        <input className="form-input" style={{ maxWidth:'240px' }} placeholder="Cari nama / username / no. HP..."
          value={search} onChange={e => setSearch(e.target.value)} />
        <select className="form-select" style={{ width:'auto' }} value={filterRole} onChange={e => setFilterRole(e.target.value)}>
          <option value="">Semua Role</option>
          <option value="admin">Admin</option>
          <option value="instruktur">Instruktur</option>
          <option value="peserta">Peserta</option>
          <option value="pimpinan">Pimpinan</option>
        </select>
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">Semua Akun ({filtered.length})</span></div>
        {loading ? <div className="loading"><div className="spinner" /></div> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>#</th><th>Nama</th><th>Username</th><th>Role</th><th>No. HP</th><th>NIK</th><th>Status</th><th>Bergabung</th><th>Aksi</th></tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={9} style={{ textAlign:'center', color:'var(--text3)', padding:'24px' }}>Tidak ada data</td></tr>
                ) : filtered.map((a:any, i) => (
                  <tr key={a.id_akun}>
                    <td style={{ color:'var(--text3)' }}>{i+1}</td>
                    <td style={{ fontWeight:500 }}>{a.nama}</td>
                    <td style={{ fontFamily:'monospace', fontSize:'.78rem', color:'var(--text2)' }}>{a.username}</td>
                    <td><span className={`badge ${ROLE_BADGE[a.role]||'badge-gray'}`}>{a.role}</span></td>
                    <td>{a.no_hp||'—'}</td>
                    <td style={{ fontSize:'.76rem', color:'var(--text3)' }}>{a.nik||'—'}</td>
                    <td>
                      <span className={`badge ${a.status_aktif ? 'badge-green' : 'badge-red'}`}>
                        {a.status_aktif ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td style={{ fontSize:'.76rem', color:'var(--text3)' }}>{a.created_at ? formatDate(a.created_at) : '—'}</td>
                    <td>
                      <div style={{ display:'flex', gap:'4px' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(a)}>Edit</button>
                        {a.role !== 'admin' && (
                          <>
                            <button className={`btn btn-sm ${a.status_aktif ? 'btn-danger' : 'btn-success'}`}
                              onClick={() => handleToggle(a.id_akun, a.status_aktif)}>
                              {a.status_aktif ? 'Nonaktif' : 'Aktifkan'}
                            </button>
                          </>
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

      {showEdit && (
        <div className="modal-backdrop" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Akun — {editTarget?.nama}</span>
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
                  <label className="form-label">No. HP <span style={{ fontSize:'.74rem', color:'var(--text3)' }}>(angka saja)</span></label>
                  <input className="form-input" inputMode="numeric" value={editForm.no_hp}
                    onChange={e => setEditForm(f => ({ ...f, no_hp: e.target.value.replace(/\D/g,'') }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">NIK <span style={{ fontSize:'.74rem', color:'var(--text3)' }}>(angka saja)</span></label>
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

      {showBuatPimpinan && (
        <div className="modal-backdrop" onClick={() => setShowBuatPimpinan(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Buat Akun Pimpinan</span>
              <button className="btn-icon" onClick={() => setShowBuatPimpinan(false)}>✕</button>
            </div>
            <form onSubmit={handleBuatPimpinan}>
              <div className="modal-body">
                {err && <div className="alert alert-error">{err}</div>}
                <div className="form-group">
                  <label className="form-label">Nama *</label>
                  <input className="form-input" required value={pimpinanForm.nama}
                    onChange={e => setPimpinanForm(f => ({ ...f, nama: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">No. HP * <span style={{ fontSize:'.74rem', color:'var(--text3)' }}>(angka saja)</span></label>
                  <input className="form-input" required inputMode="numeric" value={pimpinanForm.no_hp}
                    onChange={e => setPimpinanForm(f => ({ ...f, no_hp: e.target.value.replace(/\D/g,'') }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">NIK * <span style={{ fontSize:'.74rem', color:'var(--text3)' }}>(16 digit angka)</span></label>
                  <input
                    className="form-input"
                    required
                    inputMode="numeric"
                    maxLength={16}
                    value={pimpinanForm.nik}
                    onChange={e => setPimpinanForm(f => ({ ...f, nik: e.target.value.replace(/\D/g,'') }))}
                  />
                  {pimpinanForm.nik.length > 0 && pimpinanForm.nik.length !== 16 && (
                    <span style={{ fontSize:'.74rem', color:'var(--danger)', marginTop:'4px', display:'block' }}>
                      NIK harus 16 digit ({pimpinanForm.nik.length}/16)
                    </span>
                  )}
                </div>
                <div className="alert alert-amber" style={{ fontSize:'.78rem', marginBottom:0 }}>
                  Username: <strong>pimpinan_{pimpinanForm.no_hp||'…'}</strong> · Password: <strong>123456</strong>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowBuatPimpinan(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Buat Akun'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showGantiSandi && (
        <div className="modal-backdrop" onClick={() => setShowGantiSandi(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Ganti Password</span>
              <button className="btn-icon" onClick={() => setShowGantiSandi(false)}>✕</button>
            </div>
            <form onSubmit={handleGantiSandi}>
              <div className="modal-body">
                {err && <div className="alert alert-error">{err}</div>}
                <div className="form-group">
                  <label className="form-label">Password Lama *</label>
                  <input type="password" className="form-input" required value={sandiForm.old_password}
                    onChange={e => setSandiForm(f => ({ ...f, old_password: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Password Baru *</label>
                  <input type="password" className="form-input" required value={sandiForm.new_password}
                    onChange={e => setSandiForm(f => ({ ...f, new_password: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Konfirmasi *</label>
                  <input type="password" className="form-input" required value={sandiForm.konfirmasi}
                    onChange={e => setSandiForm(f => ({ ...f, konfirmasi: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowGantiSandi(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}