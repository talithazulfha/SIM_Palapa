import { useEffect, useState, useRef, useMemo } from 'react';
import { akunApi, sertifikatApi, pendaftaranApi } from '../../lib/api';
import { buildSertifikatHtml } from '../../lib/sertifikatTemplate';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const PAGE_W = 1122;
const PAGE_H = 794;

function formatTanggal(iso: string | null | undefined) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Preview: render halaman sertifikat ukuran asli (1122x794) lalu diperkecil agar muat. */
function SertifikatIframePreview({ d, page }: { d: any; page: 1 | 2 }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setScale(Math.min(1, el.clientWidth / PAGE_W));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const html = useMemo(() => buildSertifikatHtml(d, API_URL, { onlyPage: page }), [d, page]);

  return (
    <div
      ref={wrapRef}
      style={{
        width: '100%',
        height: PAGE_H * scale,
        border: '1px solid var(--border)',
        borderRadius: '10px',
        overflow: 'hidden',
        background: '#ddd',
        position: 'relative',
      }}
    >
      <iframe
        title={`Preview Halaman ${page}`}
        srcDoc={html}
        sandbox="allow-same-origin"
        style={{
          width: PAGE_W,
          height: PAGE_H,
          border: 'none',
          display: 'block',
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}

export default function PesertaSertifikatPage() {
  const [pend, setPend]               = useState<any>(null);
  const [sertData, setSertData]       = useState<any>(null);
  const [loading, setLoading]         = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [activePage, setActivePage]   = useState<1 | 2>(1);

  const [pendList, setPendList] = useState<any[]>([]);

  async function pilihPendaftaran(pendaftaran: any) {
    setPend(pendaftaran);
    setSertData(null);
    if (pendaftaran?.nomor_sertifikat) {
      try {
        const data = await sertifikatApi.getSertifikat(pendaftaran.id_pendaftaran);
        setSertData(data);
      } catch (e) { console.error(e); }
    }
  }

  useEffect(() => {
    async function load() {
      try {
        const prof = await akunApi.profile();
        if (!prof?.peserta) return;
        const p = await pendaftaranApi.findByPeserta(prof.peserta.id_peserta);
        const list = Array.isArray(p) ? p : [];
        if (list.length === 0) return;
        setPendList(list);
        // peserta bisa punya >1 pendaftaran: tampilkan yang sudah bersertifikat dulu, lalu yang terbaru
        const awal = list.find((x: any) => x.nomor_sertifikat) ?? list[0];
        await pilihPendaftaran(awal);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  function handleDownload() {
    if (!sertData) return;
    setDownloading(true);
    const html = buildSertifikatHtml(sertData, API_URL);
    const win = window.open('', '_blank');
    if (!win) { alert('Popup diblokir browser. Izinkan popup untuk melanjutkan.'); setDownloading(false); return; }
    win.document.write(html); win.document.close();
    setDownloading(false);
  }

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  const sudahTerbit = !!pend?.nomor_sertifikat;

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Sertifikat</h1>
          <p className="page-sub">Lihat dan unduh sertifikat kelulusan</p>
        </div>
        {pendList.length > 1 && (
          <select
            className="form-control"
            style={{ maxWidth: '300px' }}
            value={pend?.id_pendaftaran ?? ''}
            onChange={e => {
              const target = pendList.find((x: any) => x.id_pendaftaran === Number(e.target.value));
              if (target) pilihPendaftaran(target);
            }}
          >
            {pendList.map((x: any) => (
              <option key={x.id_pendaftaran} value={x.id_pendaftaran}>
                {x.program?.toUpperCase()} · {x.nomor_sertifikat || 'belum bersertifikat'}
              </option>
            ))}
          </select>
        )}
      </div>

      {sudahTerbit && (
        <div style={{ background: 'linear-gradient(135deg,#f0fdf4,#dcfce7)', border: '1px solid #86efac', borderRadius: '12px', padding: '14px 20px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '.86rem' }}>
          <span style={{ fontSize: '1.2rem' }}>🎉</span>
          <span>
            <strong>Selamat! Sertifikat Anda sudah terbit.</strong>
            {sertData?.tanggal_terbit && <> Diterbitkan pada {formatTanggal(sertData.tanggal_terbit)}.</>}
          </span>
        </div>
      )}

      {!pend ? (
        <div className="card">
          <div className="empty"><div className="empty-icon">🎓</div><div className="empty-text">Belum ada data pendaftaran</div></div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px', alignItems: 'start' }}>

          <div className="card">
            <div className="card-header" style={{ justifyContent: 'space-between', gap: '12px' }}>
              <span className="card-title">Preview Sertifikat</span>
              <div style={{ display: 'flex', gap: '4px' }}>
                {([1, 2] as const).map(p => (
                  <button key={p} onClick={() => setActivePage(p)} style={{ padding: '4px 12px', fontSize: '.78rem', fontWeight: activePage === p ? 600 : 400, background: activePage === p ? 'var(--blue)' : 'var(--bg)', color: activePage === p ? '#fff' : 'var(--text2)', border: '1px solid var(--border)', borderRadius: '6px', cursor: 'pointer' }}>
                    Hal. {p}
                  </button>
                ))}
              </div>
              {sudahTerbit
                ? <span style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '.78rem', color: '#16a34a', fontWeight: 600 }}><span style={{ width: 7, height: 7, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} /> Sudah Terbit</span>
                : <span className="badge badge-gray">Belum Terbit</span>}
            </div>
            <div className="card-body">
              {sertData ? (
                <SertifikatIframePreview d={sertData} page={activePage} />
              ) : (
                <div className="empty">
                  <div className="empty-icon">📄</div>
                  <div className="empty-text">{sudahTerbit ? 'Gagal memuat preview' : 'Sertifikat belum diterbitkan oleh admin'}</div>
                </div>
              )}
              {sudahTerbit && sertData && (
                <button className="btn btn-primary" onClick={handleDownload} disabled={downloading} style={{ width: '100%', marginTop: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px' }}>
                  {downloading ? <><div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Memuat...</> : <>⬇ Download Sertifikat (2 Halaman)</>}
                </button>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="card">
              <div className="card-header"><span className="card-title">Detail Sertifikat</span></div>
              <div style={{ padding: '4px 0' }}>
                {[
                  { label: 'No. Sertifikat', value: pend.nomor_sertifikat
                      ? <span style={{ fontFamily: 'monospace', fontSize: '.8rem', background: 'var(--bg)', padding: '2px 8px', borderRadius: '6px', border: '1px solid var(--border)' }}>{pend.nomor_sertifikat}</span>
                      : <span style={{ color: 'var(--text3)', fontSize: '.82rem' }}>Belum diterbitkan</span> },
                  { label: 'Program',        value: <strong>{pend.program?.toUpperCase()}</strong> },
                  { label: 'Tanggal Terbit', value: sertData?.tanggal_terbit ? formatTanggal(sertData.tanggal_terbit) : <span style={{ color: 'var(--text3)' }}>—</span> },
                ].map(({ label, value }) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 16px', borderBottom: '1px solid var(--border)', fontSize: '.83rem' }}>
                    <span style={{ color: 'var(--text3)' }}>{label}</span>
                    <span>{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}