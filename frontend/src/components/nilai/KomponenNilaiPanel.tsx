import { useEffect, useState } from 'react';
import { nilaiApi } from '../../lib/api';
import { useToast } from '../ui/Toast';

// Komponen nilai (bobot penilaian per mata kuliah) sekarang hanya bisa
// dikelola oleh ADMIN. Instruktur memakai komponen ini dalam mode readOnly.
export default function KomponenNilaiPanel({
  kelas_id, program, readOnly = false,
}: { kelas_id: number; program: string; readOnly?: boolean }) {
  const { showToast } = useToast();
  const [list, setList]       = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [saving, setSaving]   = useState(false);
  const [form, setForm] = useState({ nama_komponen: '', bobot: '' });
  const [formError, setFormError] = useState('');

  async function load() {
    setLoading(true);
    try { setList(await nilaiApi.getKomponen(kelas_id, program as any)); }
    catch { setList([]); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [kelas_id, program]);

  function totalBobot(exclude_id?: number) {
    return list
      .filter(k => k.id_komponen !== exclude_id)
      .reduce((s: number, k: any) => s + Number(k.bobot), 0);
  }

  function openTambah() {
    setEditItem(null);
    setForm({ nama_komponen: '', bobot: '' });
    setFormError('');
    setShowForm(true);
  }

  function openEdit(k: any) {
    setEditItem(k);
    setForm({ nama_komponen: k.nama_komponen, bobot: String(Number(k.bobot)) });
    setFormError('');
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const bobot = parseFloat(form.bobot);
    if (!form.nama_komponen.trim()) return setFormError('Nama komponen wajib diisi');
    if (isNaN(bobot) || bobot <= 0 || bobot > 100) return setFormError('Bobot harus antara 1–100');

    const sudah = totalBobot(editItem?.id_komponen);
    if (sudah + bobot > 100) {
      return setFormError(`Total bobot akan menjadi ${sudah + bobot}%. Maksimal 100%.`);
    }

    setSaving(true); setFormError('');
    try {
      if (editItem) {
        await nilaiApi.updateKomponen(editItem.id_komponen, {
          nama_komponen: form.nama_komponen, bobot,
        });
        showToast('Komponen diperbarui');
      } else {
        await nilaiApi.tambahKomponen({
          kelas_id, program, nama_komponen: form.nama_komponen, bobot,
        });
        showToast('Komponen ditambahkan');
      }
      setShowForm(false);
      load();
    } catch (e: any) {
      setFormError(e.message || 'Gagal menyimpan');
    } finally {
      setSaving(false);
    }
  }

  async function handleHapus(id: number, nama: string) {
    if (!confirm(`Hapus komponen "${nama}"?`)) return;
    try {
      await nilaiApi.hapusKomponen(id);
      showToast('Komponen dihapus');
      load();
    } catch (e: any) { showToast(e.message, 'error'); }
  }

  const total = list.reduce((s, k) => s + Number(k.bobot), 0);

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <div className="card-header">
        <span className="card-title">Komponen Nilai</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{
            fontSize: '.75rem', fontWeight: 600, padding: '2px 8px', borderRadius: '20px',
            background: total === 100 ? 'var(--green-lt)' : total > 100 ? 'var(--red-lt)' : 'var(--amber-lt)',
            color     : total === 100 ? 'var(--green)'    : total > 100 ? 'var(--red)'    : 'var(--amber)',
          }}>
            Total: {Math.round(total * 100) / 100}%
          </span>
          {!readOnly && (
            <button className="btn btn-primary btn-sm" onClick={openTambah}>+ Tambah</button>
          )}
        </div>
      </div>

      {readOnly && (
        <div style={{ margin: '10px 16px 0', fontSize: '.76rem', color: 'var(--text3)' }}>
          Hanya admin yang bisa menambah/mengubah komponen nilai. Tampilan ini khusus untuk dilihat.
        </div>
      )}

      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : list.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">📋</div>
          <div className="empty-text">
            {readOnly ? 'Admin belum menambahkan komponen nilai untuk mata kuliah ini' : 'Belum ada komponen nilai'}
          </div>
          {!readOnly && (
            <button className="btn btn-primary btn-sm" style={{ marginTop: '8px' }} onClick={openTambah}>
              Tambah Komponen
            </button>
          )}
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama Komponen</th>
                <th style={{ width: '80px' }}>Bobot</th>
                {!readOnly && <th style={{ width: '100px' }}>Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {list.map((k: any) => (
                <tr key={k.id_komponen}>
                  <td style={{ fontWeight: 500 }}>{k.nama_komponen}</td>
                  <td>
                    <span style={{
                      fontWeight: 600, fontSize: '.88rem',
                      color: 'var(--blue)',
                    }}>
                      {Number(k.bobot)}%
                    </span>
                  </td>
                  {!readOnly && (
                    <td>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(k)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleHapus(k.id_komponen, k.nama_komponen)}>Hapus</button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {total !== 100 && list.length > 0 && (
        <div style={{
          margin: '0 16px 12px', padding: '8px 12px', borderRadius: 'var(--r)',
          background: total > 100 ? 'var(--red-lt)' : 'var(--amber-lt)',
          fontSize: '.78rem',
          color: total > 100 ? 'var(--red)' : 'var(--amber)',
        }}>
          {total > 100
            ? `⚠ Total bobot melebihi 100% (${Math.round(total * 100) / 100}%). Harap perbaiki.`
            : `⚠ Total bobot belum 100% (${Math.round(total * 100) / 100}%). Nilai final tidak akan akurat.`}
        </div>
      )}

      {!readOnly && showForm && (
        <div className="modal-backdrop" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">
                {editItem ? 'Edit Komponen' : 'Tambah Komponen Nilai'}
              </span>
              <button className="btn-icon" onClick={() => setShowForm(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                {formError && (
                  <div className="alert alert-error" style={{ marginBottom: '12px' }}>
                    {formError}
                  </div>
                )}

                <div style={{
                  background: 'var(--bg)', border: '1px solid var(--border)',
                  borderRadius: 'var(--r)', padding: '8px 12px', marginBottom: '14px',
                  fontSize: '.78rem', color: 'var(--text2)',
                }}>
                  Sisa bobot tersedia:{' '}
                  <strong style={{ color: 'var(--blue)' }}>
                    {100 - totalBobot(editItem?.id_komponen)}%
                  </strong>
                </div>

                <div className="form-group">
                  <label className="form-label">Nama Komponen *</label>
                  <input
                    className="form-control" type="text"
                    placeholder="Contoh: Tugas, UTS, UAS, Praktek"
                    value={form.nama_komponen}
                    onChange={e => setForm(f => ({ ...f, nama_komponen: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Bobot (%) *</label>
                  <input
                    className="form-control" type="number"
                    placeholder="Contoh: 30"
                    min={1} max={100} step={0.01}
                    value={form.bobot}
                    onChange={e => setForm(f => ({ ...f, bobot: e.target.value }))}
                  />
                  <div style={{ fontSize: '.74rem', color: 'var(--text3)', marginTop: '4px' }}>
                    Total bobot semua komponen harus = 100%
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>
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
    </div>
  );
}