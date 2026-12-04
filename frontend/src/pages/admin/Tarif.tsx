import { useEffect, useState } from 'react';
import { tarifApi } from '../../lib/api';
import { useToast } from '../../components/ui/Toast';

const formatRupiah = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

const PROGRAM_LIST = ['ppkt', 'privat'] as const;
const JENIS_PER_PROGRAM: Record<string, { value: string; label: string }[]> = {
  ppkt  : [
    { value: 'pendaftaran', label: 'Pendaftaran' },
    { value: 'gedung',      label: 'Gedung'      },
    { value: 'bulanan',     label: 'Bulanan'     },
  ],
  privat: [
    { value: 'pendaftaran', label: 'Pendaftaran' },
    { value: 'biaya_kursus',label: 'Biaya Kursus'},
  ],
};

const JENIS_LABEL: Record<string, string> = {
  pendaftaran : 'Pendaftaran',
  gedung      : 'Gedung',
  bulanan     : 'Bulanan',
  biaya_kursus: 'Biaya Kursus',
};

type ModalMode = 'tambah' | 'edit';

export default function AdminTarifPage() {
  const { showToast } = useToast();
  const [tarif, setTarif]     = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [mode, setMode]       = useState<ModalMode>('tambah');
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState('');
  const [editId, setEditId]   = useState<number | null>(null);
  const [search, setSearch]   = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [form, setForm] = useState({
    program   : 'ppkt',
    jenis     : 'pendaftaran',
    nominal   : 0,
    keterangan: '',
  });

  async function load() {
    setLoading(true);
    try { setTarif(await tarifApi.findAll()); }
    catch (e: any) { showToast(e.message, 'error'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openTambah() {
    setMode('tambah');
    setForm({ program: 'ppkt', jenis: 'pendaftaran', nominal: 0, keterangan: '' });
    setError(''); setEditId(null); setShowModal(true);
  }

  function openEdit(t: any) {
    setMode('edit');
    setForm({ program: t.program, jenis: t.jenis, nominal: t.nominal, keterangan: t.keterangan || '' });
    setError(''); setEditId(t.id_tarif); setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.nominal <= 0) return setError('Nominal harus lebih dari 0');
    setSaving(true); setError('');
    try {
      if (mode === 'tambah') {
        await tarifApi.create(form);
        showToast('Tarif berhasil ditambahkan');
      } else if (editId) {
        await tarifApi.update(editId, { nominal: form.nominal, keterangan: form.keterangan });
        showToast('Tarif berhasil diperbarui');
      }
      setShowModal(false);
      load();
    } catch (e: any) {
      setError(e.message || 'Gagal menyimpan');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleAktif(t: any) {
    try {
      await tarifApi.update(t.id_tarif, { aktif: !t.aktif });
      showToast(t.aktif ? 'Tarif dinonaktifkan' : 'Tarif diaktifkan');
      load();
    } catch (e: any) { showToast(e.message, 'error'); }
  }

  async function handleHapus(id: number) {
    if (!confirm('Yakin hapus tarif ini?')) return;
    try {
      await tarifApi.remove(id);
      showToast('Tarif dihapus');
      load();
    } catch (e: any) { showToast(e.message, 'error'); }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tarif Pembayaran</h1>
          <p className="page-sub">Set harga per jenis pembayaran untuk setiap program</p>
        </div>
        <button className="btn btn-primary" onClick={openTambah}>+ Tambah Tarif</button>
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
        <input
          type="text" placeholder="Cari jenis atau keterangan tarif..."
          className="form-input" value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: '300px' }}
        />
        <select className="form-select" style={{ maxWidth: '160px' }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">Semua Status</option>
          <option value="aktif">Aktif</option>
          <option value="nonaktif">Nonaktif</option>
        </select>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {PROGRAM_LIST.map(prog => {
          const list = tarif
            .filter(t => t.program === prog)
            .filter(t => {
              const q = search.toLowerCase();
              if (!q) return true;
              const jenisLabel = (JENIS_LABEL[t.jenis] || t.jenis || '').toLowerCase();
              return jenisLabel.includes(q) || (t.keterangan || '').toLowerCase().includes(q);
            })
            .filter(t => !filterStatus || (filterStatus === 'aktif' ? t.aktif : !t.aktif));
          return (
            <div className="card" key={prog}>
              <div className="card-header">
                <span className="card-title">Program {prog.toUpperCase()}</span>
                <span className={`badge ${prog === 'ppkt' ? 'badge-blue' : 'badge-purple'}`}>
                  {list.length} tarif
                </span>
              </div>

              {loading ? (
                <div className="loading"><div className="spinner" /></div>
              ) : list.length === 0 ? (
                <div className="empty">
                  <div className="empty-icon">💰</div>
                  <div className="empty-text">
                    {tarif.filter(t => t.program === prog).length === 0
                      ? `Belum ada tarif untuk program ${prog.toUpperCase()}`
                      : 'Tidak ada tarif yang cocok dengan pencarian/filter'}
                  </div>
                  <button className="btn btn-primary btn-sm" style={{ marginTop: '8px' }} onClick={openTambah}>
                    Tambah Tarif
                  </button>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Jenis Pembayaran</th>
                        <th>Nominal</th>
                        <th>Keterangan</th>
                        <th>Status</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((t: any) => (
                        <tr key={t.id_tarif} style={{ opacity: t.aktif ? 1 : 0.5 }}>
                          <td style={{ fontWeight: 500 }}>
                            {JENIS_LABEL[t.jenis] || t.jenis}
                          </td>
                          <td>
                            <span style={{ fontWeight: 700, fontSize: '.95rem', color: 'var(--text)' }}>
                              {formatRupiah(t.nominal)}
                            </span>
                          </td>
                          <td style={{ fontSize: '.8rem', color: 'var(--text2)' }}>
                            {t.keterangan || '—'}
                          </td>
                          <td>
                            <span className={`badge ${t.aktif ? 'badge-green' : 'badge-gray'}`}>
                              {t.aktif ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => openEdit(t)}
                                title="Edit nominal"
                              >
                                Edit
                              </button>
                              <button
                                className={`btn btn-sm ${t.aktif ? 'btn-amber' : 'btn-success'}`}
                                onClick={() => handleToggleAktif(t)}
                                title={t.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                              >
                                {t.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                              </button>
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => handleHapus(t.id_tarif)}
                                title="Hapus"
                              >
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">
                {mode === 'tambah' ? 'Tambah Tarif Baru' : 'Edit Tarif'}
              </span>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {error && <div className="alert alert-error">{error}</div>}

                {mode === 'tambah' && (
                  <div className="form-group">
                    <label className="form-label">Program *</label>
                    <select
                      className="form-select" value={form.program}
                      onChange={e => setForm(f => ({
                        ...f, program: e.target.value,
                        jenis: JENIS_PER_PROGRAM[e.target.value][0].value,
                      }))}
                    >
                      {PROGRAM_LIST.map(p => (
                        <option key={p} value={p}>{p.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>
                )}

                {mode === 'tambah' && (
                  <div className="form-group">
                    <label className="form-label">Jenis Pembayaran *</label>
                    <select
                      className="form-select" value={form.jenis}
                      onChange={e => setForm(f => ({ ...f, jenis: e.target.value }))}
                    >
                      {JENIS_PER_PROGRAM[form.program].map(j => (
                        <option key={j.value} value={j.value}>{j.label}</option>
                      ))}
                    </select>
                  </div>
                )}

                {mode === 'edit' && (
                  <div className="form-group">
                    <label className="form-label">Program / Jenis</label>
                    <div style={{
                      padding: '8px 12px', background: 'var(--bg)',
                      border: '1px solid var(--border)', borderRadius: 'var(--r)',
                      fontSize: '.85rem', color: 'var(--text2)',
                    }}>
                      {form.program.toUpperCase()} — {JENIS_LABEL[form.jenis] || form.jenis}
                    </div>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Nominal (Rp) *</label>
                  <input
                    type="number" className="form-input" required min={1}
                    value={form.nominal || ''}
                    onChange={e => setForm(f => ({ ...f, nominal: +e.target.value }))}
                    placeholder="Contoh: 150000"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Keterangan</label>
                  <input
                    type="text" className="form-input"
                    value={form.keterangan}
                    onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))}
                    placeholder="Opsional"
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}