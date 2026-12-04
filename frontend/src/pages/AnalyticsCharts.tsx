import { useMemo, useState } from 'react';

export function parseTanggal(raw: string | Date | null | undefined): Date | null {
  if (!raw) return null;
  if (raw instanceof Date) return isNaN(raw.getTime()) ? null : raw;
  const s = raw.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (iso) return new Date(+iso[1], +iso[2] - 1, +iso[3]);
  const dmy = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/.exec(s);
  if (dmy) return new Date(+dmy[3], +dmy[2] - 1, +dmy[1]);
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

export function hitungUmur(tanggalLahir: string | Date | null | undefined): number | null {
  const d = parseTanggal(tanggalLahir);
  if (!d) return null;
  const now = new Date();
  let umur = now.getFullYear() - d.getFullYear();
  const belumUlangTahun = now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate());
  if (belumUlangTahun) umur--;
  return umur >= 0 && umur < 100 ? umur : null;
}

export function num(v: any): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

const BULAN_SINGKAT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function formatBulanShort(bulanStr: any): string {
  const m = /^(\d{4})-(\d{2})/.exec(String(bulanStr ?? ''));
  if (!m) return String(bulanStr ?? '—');
  const year = m[1].slice(2);
  const idx = parseInt(m[2], 10) - 1;
  return `${BULAN_SINGKAT[idx] ?? m[2]} ${year}`;
}

function smoothPath(pts: [number, number][]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0][0]},${pts[0][1]}`;
  let d = `M ${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2[0]},${p2[1]}`;
  }
  return d;
}

// ============================================================
// TOOLTIP BERSAMA — dipakai semua grafik di file ini
// ============================================================

type TipState = { x: number; y: number; content: React.ReactNode } | null;

function useTooltip() {
  const [tip, setTip] = useState<TipState>(null);
  const show = (e: React.MouseEvent, content: React.ReactNode) => {
    setTip({ x: e.clientX, y: e.clientY, content });
  };
  const move = (e: React.MouseEvent) => {
    setTip((t) => (t ? { ...t, x: e.clientX, y: e.clientY } : t));
  };
  const hide = () => setTip(null);
  return { tip, show, move, hide };
}

function TooltipBox({ tip }: { tip: TipState }) {
  if (!tip) return null;
  return (
    <div
      style={{
        position: 'fixed',
        left: tip.x + 14,
        top: tip.y + 14,
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: '10px',
        padding: '7px 12px',
        fontSize: '.75rem',
        fontWeight: 700,
        color: 'var(--text1)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.22)',
        pointerEvents: 'none',
        zIndex: 10000,
        whiteSpace: 'nowrap',
      }}
    >
      {tip.content}
    </div>
  );
}

export function DonutChart({ segments, size = 150, thickness = 22 }: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
}) {
  const { tip, show, move, hide } = useTooltip();
  const total = segments.reduce((s, x) => s + num(x.value), 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={thickness} />
        {segments.map((seg, i) => {
          const val = num(seg.value);
          const frac = val / total;
          const dash = frac * c;
          const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0';
          const el = (
            <circle
              key={i}
              cx={size / 2} cy={size / 2} r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={thickness}
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={-offset}
              strokeLinecap={segments.length > 1 ? 'butt' : 'round'}
              style={{ transition: 'stroke-dasharray .6s cubic-bezier(.22,1,.36,1)', cursor: 'pointer' }}
              onMouseEnter={(e) => show(e, `${seg.label}: ${val} (${pct}%)`)}
              onMouseMove={move}
              onMouseLeave={hide}
            />
          );
          offset += dash;
          return el;
        })}
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {segments.map((seg, i) => {
          const val = num(seg.value);
          const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0';
          return (
            <div
              key={i}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
              onMouseEnter={(e) => show(e, `${seg.label}: ${val} (${pct}%)`)}
              onMouseMove={move}
              onMouseLeave={hide}
            >
              <div style={{ width: 10, height: 10, borderRadius: 3, background: seg.color, flexShrink: 0 }} />
              <div style={{ fontSize: '.8rem', color: 'var(--text2)' }}>
                <b style={{ color: 'var(--text1)' }}>{seg.label}</b> — {val} ({pct}%)
              </div>
            </div>
          );
        })}
      </div>
      <TooltipBox tip={tip} />
    </div>
  );
}

export function GenderDistribution({ pesertaList }: { pesertaList: any[] }) {
  const { laki, perempuan, unknown } = useMemo(() => {
    let laki = 0, perempuan = 0, unknown = 0;
    for (const p of pesertaList) {
      const g = String(p?.jenis_kelamin ?? p?.gender ?? '').trim().toUpperCase();
      if (g === 'L' || g.startsWith('LAKI')) laki++;
      else if (g === 'P' || g.startsWith('PER')) perempuan++;
      else unknown++;
    }
    return { laki, perempuan, unknown };
  }, [pesertaList]);

  const total = laki + perempuan + unknown;
  if (total === 0) return <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text3)', fontSize: '.82rem' }}>Belum ada data</div>;

  return (
    <DonutChart
      segments={[
        { label: 'Laki-laki', value: laki, color: '#3b82f6' },
        { label: 'Perempuan', value: perempuan, color: '#ec4899' },
        ...(unknown > 0 ? [{ label: 'Tidak diketahui', value: unknown, color: '#9ca3af' }] : []),
      ]}
    />
  );
}

const AGE_BUCKETS = [
  { key: '<17', test: (u: number) => u < 17 },
  { key: '17-20', test: (u: number) => u >= 17 && u <= 20 },
  { key: '21-25', test: (u: number) => u >= 21 && u <= 25 },
  { key: '26-30', test: (u: number) => u >= 26 && u <= 30 },
  { key: '31-40', test: (u: number) => u >= 31 && u <= 40 },
  { key: '40+', test: (u: number) => u > 40 },
];

export function AgeDistribution({ pesertaList, color = '#8b5cf6' }: { pesertaList: any[]; color?: string }) {
  const { tip, show, move, hide } = useTooltip();
  const buckets = useMemo(() => {
    const counts = AGE_BUCKETS.map(b => ({ label: b.key, jumlah: 0 }));
    for (const p of pesertaList) {
      const umur = hitungUmur(p?.tanggal_lahir ?? p?.tgl_lahir ?? p?.birth_date);
      if (umur == null) continue;
      const idx = AGE_BUCKETS.findIndex(b => b.test(umur));
      if (idx >= 0) counts[idx].jumlah++;
    }
    return counts;
  }, [pesertaList]);

  const hasData = buckets.some(b => b.jumlah > 0);
  if (!hasData) return <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text3)', fontSize: '.82rem' }}>Belum ada data usia</div>;

  const maxVal = Math.max(...buckets.map(b => b.jumlah), 1);

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', height: '150px', position: 'relative' }}>
      {buckets.map((b, i) => {
        const h = Math.max((b.jumlah / maxVal) * 122, b.jumlah > 0 ? 4 : 0);
        return (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
            <div style={{ fontSize: '.68rem', fontWeight: 700, color: 'var(--text2)' }}>{b.jumlah || ''}</div>
            <div
              style={{ width: '100%', height: `${h}px`, background: color, borderRadius: '6px 6px 0 0', transition: 'height .6s cubic-bezier(.22,1,.36,1)', cursor: 'pointer' }}
              onMouseEnter={(e) => show(e, `${b.label} tahun: ${b.jumlah}`)}
              onMouseMove={move}
              onMouseLeave={hide}
            />
            <div style={{ fontSize: '.66rem', color: 'var(--text3)' }}>{b.label}</div>
          </div>
        );
      })}
      <TooltipBox tip={tip} />
    </div>
  );
}

export function PrivatTrendChart({ pendaftaranList, color = '#f59e0b' }: { pendaftaranList: any[]; color?: string }) {
  const [mode, setMode] = useState<'bulan' | 'tahun'>('bulan');
  const { tip, show, move, hide } = useTooltip();

  const privatOnly = useMemo(
    () => pendaftaranList.filter((p: any) => p?.program === 'privat'),
    [pendaftaranList]
  );

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of privatOnly) {
      const d = parseTanggal(p?.tanggal_daftar ?? p?.created_at ?? p?.tgl_daftar);
      if (!d) continue;
      const key = mode === 'bulan'
        ? `${BULAN_SINGKAT[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`
        : String(d.getFullYear());
      map.set(key, (map.get(key) || 0) + 1);
    }
    const entries = Array.from(map.entries()).map(([label, jumlah]) => ({ label, jumlah }));
    const limit = mode === 'bulan' ? 12 : 6;
    return entries.slice(-limit);
  }, [privatOnly, mode]);

  const maxVal = Math.max(...chartData.map(d => d.jumlah), 1);

  return (
    <div>
      <div style={{ display: 'flex', gap: '6px', marginBottom: '14px' }}>
        {(['bulan', 'tahun'] as const).map(m => (
          <button
            key={m}
            onClick={() => setMode(m)}
            style={{
              padding: '5px 12px', borderRadius: '8px', fontSize: '.74rem', fontWeight: 700,
              border: '1px solid var(--border)', cursor: 'pointer',
              background: mode === m ? color : 'transparent',
              color: mode === m ? '#fff' : 'var(--text2)',
              textTransform: 'capitalize',
            }}
          >
            {m === 'bulan' ? 'Per Bulan' : 'Per Tahun'}
          </button>
        ))}
      </div>

      {chartData.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text3)', fontSize: '.82rem' }}>Belum ada data</div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '150px', position: 'relative' }}>
          {chartData.map((d, i) => {
            const h = Math.max((d.jumlah / maxVal) * 122, d.jumlah > 0 ? 4 : 0);
            return (
              <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                <div style={{ fontSize: '.62rem', fontWeight: 700, color: 'var(--text2)' }}>{d.jumlah || ''}</div>
                <div
                  style={{ width: '100%', height: `${h}px`, background: color, borderRadius: '4px 4px 0 0', transition: 'height .6s cubic-bezier(.22,1,.36,1)', cursor: 'pointer' }}
                  onMouseEnter={(e) => show(e, `${d.label}: ${d.jumlah}`)}
                  onMouseMove={move}
                  onMouseLeave={hide}
                />
                <div style={{
                  fontSize: '.6rem', color: 'var(--text3)', textAlign: 'center', maxWidth: '100%',
                  writingMode: chartData.length > 8 ? 'vertical-rl' : 'horizontal-tb',
                  transform: chartData.length > 8 ? 'rotate(180deg)' : 'none',
                }}>{d.label}</div>
              </div>
            );
          })}
          <TooltipBox tip={tip} />
        </div>
      )}
    </div>
  );
}

export function PPKTYearlyChart({ pendTahun, color = '#6366f1' }: { pendTahun: { tahun: string | number; jumlah_ppkt: number }[]; color?: string }) {
  const { tip, show, move, hide } = useTooltip();
  const data = pendTahun.slice(-5);
  const maxVal = Math.max(...data.map(d => num(d.jumlah_ppkt)), 1);

  if (data.length === 0) return <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text3)', fontSize: '.82rem' }}>Belum ada data</div>;

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', height: '150px', position: 'relative' }}>
      {data.map((d, i) => {
        const val = num(d.jumlah_ppkt);
        const h = Math.max((val / maxVal) * 122, 4);
        return (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
            <div style={{ fontSize: '.68rem', fontWeight: 700, color: 'var(--text2)' }}>{val}</div>
            <div
              style={{ width: '100%', height: `${h}px`, background: color, borderRadius: '6px 6px 0 0', transition: 'height .6s cubic-bezier(.22,1,.36,1)', cursor: 'pointer' }}
              onMouseEnter={(e) => show(e, `Tahun ${d.tahun}: ${val}`)}
              onMouseMove={move}
              onMouseLeave={hide}
            />
            <div style={{ fontSize: '.68rem', color: 'var(--text3)' }}>{d.tahun}</div>
          </div>
        );
      })}
      <TooltipBox tip={tip} />
    </div>
  );
}

// ============================================================
// GRAFIK BARU — untuk variasi visual dashboard
// ============================================================

export function AreaChart({
  data, valueKey = 'value', labelKey = 'label', color = '#10b981', height = 200, formatValue,
}: {
  data: any[]; valueKey?: string; labelKey?: string; color?: string; height?: number; formatValue?: (v: number) => string;
}) {
  const [gradId] = useState(() => `areaGrad-${Math.random().toString(36).slice(2, 9)}`);
  const { tip, show, move, hide } = useTooltip();
  const width = 600;
  const padTop = 16;
  const padBottom = 8;
  const chartH = height - padTop - padBottom;

  if (!data || data.length === 0) {
    return <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text3)', fontSize: '.82rem' }}>Belum ada data</div>;
  }

  const values = data.map((d: any) => num(d[valueKey]));
  const max = Math.max(...values, 1);

  const pts: [number, number][] = data.map((d: any, i: number) => {
    const x = data.length > 1 ? (i / (data.length - 1)) * width : width / 2;
    const y = padTop + chartH - (num(d[valueKey]) / max) * chartH;
    return [x, y];
  });

  const linePath = smoothPath(pts);
  const areaPath = `${linePath} L ${pts[pts.length - 1][0]},${padTop + chartH} L ${pts[0][0]},${padTop + chartH} Z`;

  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: `${height}px` }} preserveAspectRatio="none">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradId})`} stroke="none" />
        <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {pts.map((p, i) => {
          const val = num(data[i][valueKey]);
          const lbl = data[i][labelKey];
          return (
            <g key={i}>
              {/* Area transparan lebih besar biar gampang di-hover */}
              <circle
                cx={p[0]} cy={p[1]} r="12" fill="transparent"
                style={{ cursor: 'pointer' }}
                onMouseEnter={(e) => show(e, `${lbl}: ${formatValue ? formatValue(val) : val}`)}
                onMouseMove={move}
                onMouseLeave={hide}
              />
              <circle cx={p[0]} cy={p[1]} r="3.5" fill="var(--card)" stroke={color} strokeWidth="2" style={{ pointerEvents: 'none' }} />
            </g>
          );
        })}
      </svg>
      <div style={{ display: 'flex', marginTop: '6px' }}>
        {data.map((d: any, i: number) => (
          <div key={i}
            style={{ flex: 1, textAlign: 'center', fontSize: '.62rem', color: 'var(--text3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {d[labelKey]}
          </div>
        ))}
      </div>
      <TooltipBox tip={tip} />
    </div>
  );
}

export function MultiLineChart({
  data, series, labelKey = 'label', height = 200,
}: {
  data: any[]; series: { key: string; label: string; color: string }[]; labelKey?: string; height?: number;
}) {
  const { tip, show, move, hide } = useTooltip();
  const width = 600;
  const padTop = 10;
  const padBottom = 8;
  const chartH = height - padTop - padBottom;

  if (!data || data.length === 0) {
    return <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text3)', fontSize: '.82rem' }}>Belum ada data</div>;
  }

  const allValues = data.flatMap((d: any) => series.map(s => num(d[s.key])));
  const max = Math.max(...allValues, 1);

  const linesData = series.map(s => {
    const pts: [number, number][] = data.map((d: any, i: number) => {
      const x = data.length > 1 ? (i / (data.length - 1)) * width : width / 2;
      const y = padTop + chartH - (num(d[s.key]) / max) * chartH;
      return [x, y];
    });
    return { ...s, path: smoothPath(pts), pts };
  });

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'flex', gap: '16px', marginBottom: '12px', flexWrap: 'wrap' }}>
        {series.map(s => (
          <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '.75rem', color: 'var(--text2)' }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: s.color }} /> {s.label}
          </div>
        ))}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: `${height}px` }} preserveAspectRatio="none">
        {linesData.map(l => (
          <path key={l.key} d={l.path} fill="none" stroke={l.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        ))}
        {linesData.map(l => l.pts.map((p, i) => {
          const val = num(data[i][l.key]);
          const lbl = data[i][labelKey];
          return (
            <g key={`${l.key}-${i}`}>
              <circle
                cx={p[0]} cy={p[1]} r="10" fill="transparent"
                style={{ cursor: 'pointer' }}
                onMouseEnter={(e) => show(e, `${l.label} — ${lbl}: ${val}`)}
                onMouseMove={move}
                onMouseLeave={hide}
              />
              <circle cx={p[0]} cy={p[1]} r="3" fill="var(--card)" stroke={l.color} strokeWidth="2" style={{ pointerEvents: 'none' }} />
            </g>
          );
        }))}
      </svg>
      <div style={{ display: 'flex', marginTop: '6px' }}>
        {data.map((d: any, i: number) => (
          <div key={i} style={{ flex: 1, textAlign: 'center', fontSize: '.6rem', color: 'var(--text3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {d[labelKey]}
          </div>
        ))}
      </div>
      <TooltipBox tip={tip} />
    </div>
  );
}

export function HorizontalBarChart({
  data, color = '#6366f1', formatValue,
}: {
  data: { label: string; value: number; color?: string }[]; color?: string; formatValue?: (v: number) => string;
}) {
  const { tip, show, move, hide } = useTooltip();
  if (!data || data.length === 0) {
    return <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text3)', fontSize: '.82rem' }}>Belum ada data</div>;
  }
  const maxVal = Math.max(...data.map(d => num(d.value)), 1);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', position: 'relative' }}>
      {data.map((d, i) => {
        const val = num(d.value);
        const pct = (val / maxVal) * 100;
        return (
          <div key={i}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.76rem', marginBottom: '5px' }}>
              <span style={{ fontWeight: 600, color: 'var(--text2)' }}>{d.label}</span>
              <span style={{ fontWeight: 800, color: 'var(--text1)' }}>{formatValue ? formatValue(val) : val}</span>
            </div>
            <div style={{ width: '100%', height: '10px', background: 'var(--border)', borderRadius: '6px', overflow: 'hidden' }}>
              <div
                style={{ width: `${pct}%`, height: '100%', background: d.color || color, borderRadius: '6px', transition: 'width .6s cubic-bezier(.22,1,.36,1)', cursor: 'pointer' }}
                onMouseEnter={(e) => show(e, `${d.label}: ${formatValue ? formatValue(val) : val}`)}
                onMouseMove={move}
                onMouseLeave={hide}
              />
            </div>
          </div>
        );
      })}
      <TooltipBox tip={tip} />
    </div>
  );
}