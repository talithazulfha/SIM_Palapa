import { useEffect, useState } from 'react';
import { instrukturApi, kelasApi, materiApi } from '../../lib/api';
import { formatDate } from '../../lib/auth';
import { useToast } from '../../components/ui/Toast';

type KelasItem = { tipe: 'ppkt' | 'privat'; kelas: any };

export default function InstrukturMateriPage() {
  const { showToast } = useToast();
  const [kelasDiampu, setKelasDiampu]     = useState<KelasItem[]>([]);
  const [isPrivat, setIsPrivat]             = useState(false);
  const [selectedKelas, setSelectedKelas] = useState<number>(0);
  const [selectedTipe, setSelectedTipe]     = useState<'ppkt' | 'privat'>('ppkt');
  const [materiList, setMateriList]         = useState<any[]>([]);
  const [loading, setLoading]               = useState(true);
  const [loadingM, setLoadingM]             = useState(false);
  const [showModal, setShowModal]           = useState(false);
  const [editItem, setEditItem]             = useState<any>(null);
  const [saving, setSaving]                 = useState(false);
  const [uploading, setUploading]           = useState(false);
  const [err, setErr]                       = useState('');

  const [form, setForm] = useState({ judul: '', deskripsi: '', pertemuan_ke: '', link_url: '' });
  const [pdfFile, setPdfFile]       = useState<File | null>(null);
  const [uploadMode, setUploadMode] = useState<'pdf' | 'link'>('pdf');

  useEffect(() => {
    async function load() {
      try {
        const [mk, pesertaPrivatRaw] = await Promise.all([
          instrukturApi.getKelasSaya(),
          instrukturApi.getPesertaPrivatSaya(),
        ]);

        const ppktList  = Array.isArray(mk) ? mk : [];
        const hasPrivat = Array.isArray(pesertaPrivatRaw) && pesertaPrivatRaw.length > 0;

        const ppktNorm: KelasItem[] = ppktList.map((im: any) => ({
          tipe  : 'ppkt',
          kelas: im.kelas,
        }));

        let privatNorm: KelasItem[] = [];
        if (hasPrivat) {
          const mkPrivat = await kelasApi.findAll('privat');
          privatNorm = Array.isArray(mkPrivat)
            ? mkPrivat.map((m: any) => ({ tipe: 'privat' as const, kelas: m }))
            : [];
        }

        setKelasDiampu([...ppktNorm, ...privatNorm]);
        setIsPrivat(hasPrivat);
      } catch {
        setKelasDiampu([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function loadMateri(kelasId: number, tipe: 'ppkt' | 'privat') {
    setSelectedKelas(kelasId);
    setSelectedTipe(tipe);
    setLoadingM(true);
    try {
      setMateriList(await materiApi.getAllByKelas(kelasId));
    } catch {
      setMateriList([]);
    } finally {
      setLoadingM(false);
    }
  }

  function openTambah() {
    setEditItem(null);
    setForm({ judul: '', deskripsi: '', pertemuan_ke: '', link_url: '' });
    setPdfFile(null);
    setUploadMode('pdf');
    setErr('');
    setShowModal(true);
  }

  function openEdit(m: any) {
    setEditItem(m);
    setForm({
      judul       : m.judul || '',
      deskripsi   : m.deskripsi || '',
      pertemuan_ke: m.pertemuan_ke ?? '',
      link_url    : m.link_url || '',
    });
    setPdfFile(null);
    setUploadMode(m.link_url && !m.file_url ? 'link' : 'pdf');
    setErr('');
    setShowModal(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.judul.trim()) { setErr('Judul wajib diisi'); return; }
    setSaving(true); setErr('');
    try {
      if (editItem) {
        await materiApi.update(editItem.id_materi, {
          judul       : form.judul,
          deskripsi   : form.deskripsi,
          link_url    : uploadMode === 'link' ? form.link_url : undefined,
          pertemuan_ke: form.pertemuan_ke ? Number(form.pertemuan_ke) : undefined,
        });
        showToast('Materi berhasil diperbarui');
      } else {
        if (uploadMode === 'pdf') {
          if (!pdfFile) { setErr('Pilih file PDF terlebih dahulu'); setSaving(false); return; }
          setUploading(true);
          await materiApi.uploadPDF(pdfFile, {
            kelas_id   : selectedKelas,
            judul       : form.judul,
            deskripsi   : form.deskripsi || undefined,
            pertemuan_ke: form.pertemuan_ke ? Number(form.pertemuan_ke) : undefined,
          });
          setUploading(false);
        } else {
          if (!form.link_url.trim()) { setErr('URL link wajib diisi'); setSaving(false); return; }
          await materiApi.upload({
            kelas_id   : selectedKelas,
            judul       : form.judul,
            deskripsi   : form.deskripsi || undefined,
            link_url    : form.link_url,
            pertemuan_ke: form.pertemuan_ke ? Number(form.pertemuan_ke) : undefined,
          });
        }
        showToast('Materi berhasil ditambahkan');
      }
      setShowModal(false);
      loadMateri(selectedKelas, selectedTipe);
    } catch (e: any) {
      setErr(e.message);
      setUploading(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleHapus(id: number) {
    if (!confirm('Hapus materi ini?')) return;
    try {
      await materiApi.hapus(id);
      showToast('Materi dihapus');
      loadMateri(selectedKelas, selectedTipe);
    } catch (e: any) {
      showToast(e.message, 'error');
    }
  }

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  const selectedItem = kelasDiampu.find(
    (im) => im.kelas?.id_kelas === selectedKelas && im.tipe === selectedTipe,
  );

  const infoHeader = selectedTipe === 'privat'
    ? 'ℹ Materi ini hanya tampil ke peserta yang Anda ajar'
    : 'ℹ Materi ini tampil untuk semua instruktur & peserta kelas ini';

  const ppktItems   = kelasDiampu.filter(im => im.tipe === 'ppkt');
  const privatItems = kelasDiampu.filter(im => im.tipe === 'privat');

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Materi</h1>
          <p className="page-sub">Kelola materi pembelajaran</p>
        </div>
        {selectedKelas > 0 && (
          <button className="btn btn-primary" onClick={openTambah}>+ Tambah Materi</button>
        )}
      </div>

      {kelasDiampu.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">📚</div>
          <div className="empty-text">Anda belum diampu pada kelas manapun</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '20px' }}>

          <div className="card">
            <div className="card-header">
              <span className="card-title">Kelas</span>
            </div>

            {ppktItems.length > 0 && (
              <>
                <div style={{
                  padding: '5px 16px',
                  fontSize: '.68rem', fontWeight: 700,
                  color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '.06em',
                  background: 'var(--bg2)', borderBottom: '1px solid var(--border)',
                }}>
                  PPKT
                </div>
                {ppktItems.map((im) => {
                  const id     = im.kelas?.id_kelas;
                  const active = selectedKelas === id && selectedTipe === 'ppkt';
                  return (
                    <div key={`ppkt-${id}`} onClick={() => loadMateri(id, 'ppkt')}
                      style={{
                        padding: '10px 16px', borderBottom: '1px solid var(--border)',
                        cursor: 'pointer', fontSize: '.84rem',
                        background: active ? 'var(--blue-lt)' : '',
                      }}>
                      <div style={{ fontWeight: 500 }}>{im.kelas?.nama}</div>
                    </div>
                  );
                })}
              </>
            )}

            {isPrivat && privatItems.length > 0 && (
              <>
                <div style={{
                  padding: '5px 16px',
                  fontSize: '.68rem', fontWeight: 700,
                  color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '.06em',
                  background: 'var(--bg2)',
                  borderBottom: '1px solid var(--border)',
                  borderTop: ppktItems.length > 0 ? '2px solid var(--border)' : undefined,
                }}>
                  Privat
                </div>
                {privatItems.map((im) => {
                  const id     = im.kelas?.id_kelas;
                  const active = selectedKelas === id && selectedTipe === 'privat';
                  return (
                    <div key={`privat-${id}`} onClick={() => loadMateri(id, 'privat')}
                      style={{
                        padding: '10px 16px', borderBottom: '1px solid var(--border)',
                        cursor: 'pointer', fontSize: '.84rem',
                        background: active ? 'var(--blue-lt)' : '',
                      }}>
                      <div style={{ fontWeight: 500 }}>{im.kelas?.nama}</div>
                      <span className="badge badge-purple"
                        style={{ fontSize: '.62rem', marginTop: '3px', display: 'inline-block' }}>
                        PRIVAT
                      </span>
                    </div>
                  );
                })}
              </>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">
                Daftar Materi
                {selectedItem && (
                  <span style={{ fontWeight: 400, color: 'var(--text3)', marginLeft: '8px', fontSize: '.82rem' }}>
                    — {selectedItem.kelas?.nama}{' '}
                    <span className={`badge ${selectedTipe === 'ppkt' ? 'badge-blue' : 'badge-purple'}`}
                      style={{ fontSize: '.62rem', verticalAlign: 'middle' }}>
                      {selectedTipe.toUpperCase()}
                    </span>
                  </span>
                )}
              </span>
              {selectedKelas > 0 && (
                <div style={{ marginLeft: 'auto', fontSize: '.76rem', color: 'var(--text3)' }}>
                  {infoHeader}
                </div>
              )}
            </div>

            {!selectedKelas ? (
              <div className="empty">
                <div className="empty-icon">📄</div>
                <div className="empty-text">Pilih Kelas</div>
              </div>
            ) : loadingM ? (
              <div className="loading"><div className="spinner" /></div>
            ) : materiList.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">📄</div>
                <div className="empty-text">Belum ada materi — klik "Tambah Materi"</div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>#</th><th>Judul</th><th>Pertemuan ke-</th>
                      <th>File / Link</th><th>Diupload oleh</th><th>Tgl Upload</th><th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {materiList.map((m: any, i) => (
                      <tr key={m.id_materi}>
                        <td style={{ color: 'var(--text3)' }}>{i + 1}</td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{m.judul}</div>
                          {m.deskripsi && <div style={{ fontSize: '.74rem', color: 'var(--text3)' }}>{m.deskripsi}</div>}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {m.pertemuan_ke
                            ? <span className="badge badge-blue">{m.pertemuan_ke}</span>
                            : <span style={{ color: 'var(--text3)' }}>—</span>}
                        </td>
                        <td>
                          {m.file_url
                            ? <a href={m.file_url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">📄 PDF</a>
                            : m.link_url
                              ? <a href={m.link_url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">🔗 Link</a>
                              : <span style={{ color: 'var(--text3)', fontSize: '.78rem' }}>—</span>}
                        </td>
                        <td style={{ fontSize: '.76rem', color: 'var(--text3)' }}>
                          {m.instruktur?.akun?.nama || 'Admin'}
                        </td>
                        <td style={{ fontSize: '.76rem', color: 'var(--text3)' }}>
                          {formatDate(m.created_at || new Date())}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => openEdit(m)}>Edit</button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleHapus(m.id_materi)}>Hapus</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editItem ? 'Edit Materi' : 'Tambah Materi'}</span>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                {err && <div className="alert alert-error">{err}</div>}

                {selectedItem && (
                  <div style={{
                    background: selectedTipe === 'privat' ? 'var(--purple-lt, #f5f0ff)' : 'var(--blue-lt)',
                    fontSize: '.78rem', color: 'var(--text2)',
                    padding: '8px 12px', borderRadius: '6px', marginBottom: '16px',
                  }}>
                    {selectedTipe === 'privat'
                      ? `📌 Materi privat untuk "${selectedItem.kelas?.nama}" — hanya tampil ke peserta yang Anda ajar`
                      : `📌 Materi PPKT untuk "${selectedItem.kelas?.nama}" — tampil ke semua peserta kelas ini`}
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Judul *</label>
                  <input className="form-input" required value={form.judul}
                    onChange={e => setForm(f => ({ ...f, judul: e.target.value }))} />
                </div>

                <div className="form-group">
                  <label className="form-label">Deskripsi</label>
                  <textarea className="form-textarea" rows={2} value={form.deskripsi}
                    onChange={e => setForm(f => ({ ...f, deskripsi: e.target.value }))} />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Pertemuan ke-{' '}
                    <span style={{ color: 'var(--text3)', fontSize: '.74rem' }}>
                      (opsional — kosongkan agar langsung tersedia)
                    </span>
                  </label>
                  <input type="number" className="form-input" min={1} value={form.pertemuan_ke}
                    placeholder="cth: 1, 2, 3 ..."
                    onChange={e => setForm(f => ({ ...f, pertemuan_ke: e.target.value }))} />
                </div>

                {!editItem && (
                  <>
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                      <button type="button"
                        className={`btn btn-sm ${uploadMode === 'pdf' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setUploadMode('pdf')}>
                        📄 Upload PDF
                      </button>
                      <button type="button"
                        className={`btn btn-sm ${uploadMode === 'link' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setUploadMode('link')}>
                        🔗 Link URL
                      </button>
                    </div>
                    {uploadMode === 'pdf' ? (
                      <div className="form-group">
                        <label className="form-label">File PDF *</label>
                        <input type="file" accept=".pdf" className="form-input"
                          onChange={e => setPdfFile(e.target.files?.[0] || null)} />
                        {pdfFile && (
                          <div style={{ fontSize: '.76rem', color: 'var(--text3)', marginTop: '4px' }}>
                            ✓ {pdfFile.name} ({(pdfFile.size / 1024 / 1024).toFixed(1)} MB)
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="form-group">
                        <label className="form-label">URL Link / Video *</label>
                        <input className="form-input" type="url" value={form.link_url}
                          placeholder="https://..."
                          onChange={e => setForm(f => ({ ...f, link_url: e.target.value }))} />
                      </div>
                    )}
                  </>
                )}

                {editItem && uploadMode === 'link' && (
                  <div className="form-group">
                    <label className="form-label">URL Link</label>
                    <input className="form-input" type="url" value={form.link_url}
                      placeholder="https://..."
                      onChange={e => setForm(f => ({ ...f, link_url: e.target.value }))} />
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
                  {uploading ? 'Mengupload PDF...' : saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}