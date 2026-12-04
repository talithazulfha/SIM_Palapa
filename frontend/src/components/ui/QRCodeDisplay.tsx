import { useEffect, useState } from 'react';

interface MidtransQRProps {
    id_pembayaran: number;
    qr_string   : string;
    expired_time: string;
    nominal     : number;
    onSuccess   : () => void; 
}

export function MidtransQRDisplay({ id_pembayaran, qr_string, expired_time, nominal, onSuccess }: MidtransQRProps) {
  const [timeLeft, setTimeLeft] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      const diff = new Date(expired_time).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft('Expired'); clearInterval(interval); return; }
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${m}:${s.toString().padStart(2, '0')}`);
    }, 1000);
    return () => clearInterval(interval);
  }, [expired_time]);

  // 🌟 Fungsi untuk menyalin string QRIS secara otomatis ke clipboard
  const handleCopyLink = () => {
    navigator.clipboard.writeText(qr_string).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {
      alert("Gagal menyalin otomatis, silakan blok teks di bawah lalu copy manual.");
    });
  };

  const formatRupiah = (n: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

  return (
    <div style={{ textAlign: 'center' }}>
      <img src={qr_string} alt="QRIS" style={{ width: 180, height: 180, marginBottom: '8px' }} />
      <div style={{ fontSize: '.8rem', color: 'var(--text2)', marginBottom: '4px' }}>
        Bayar dengan GoPay / OVO / DANA / ShopeePay
      </div>
      <div style={{ color: 'orange', fontWeight: 700, fontSize: '.85rem', marginBottom: '4px' }}>
        Berlaku: {timeLeft}
      </div>
      <div style={{ fontSize: '.85rem', fontWeight: 600, marginBottom: '16px' }}>
        Nominal: {formatRupiah(nominal)}
      </div>

      {/* 🌟 SEKSI KHUSUS SIMULATOR UNTUK PRESENTASI TUGAS AKHIR 🌟 */}
      <div style={{ 
        marginTop: '12px', padding: '12px', background: '#f8fafc', 
        border: '1px dashed #cbd5e1', borderRadius: '8px', textAlign: 'left' 
      }}>
        <div style={{ fontSize: '.72rem', fontWeight: 700, color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
          🛠️ Mode Pengujian (Simulator Midtrans)
        </div>
        <p style={{ fontSize: '.7rem', color: '#64748b', margin: '0 0 8px 0', lineHeight: 1.4 }}>
          Salin kode di bawah ini lalu tempelkan pada situs pengetesan resmi Midtrans QRIS Simulator.
        </p>
        
        <input 
          type="text" 
          readOnly 
          value={qr_string} 
          onClick={(e) => (e.target as HTMLInputElement).select()}
          style={{ 
            width: '100%', fontSize: '.7rem', padding: '6px', fontFamily: 'monospace',
            background: '#fff', border: '1px solid #e2e8f0', borderRadius: '4px', marginBottom: '8px'
          }}
        />

        <button 
          type="button"
          onClick={handleCopyLink}
          style={{
            width: '100%', padding: '6px', fontSize: '.72rem', fontWeight: 600,
            background: copied ? '#10b981' : '#3b82f6', color: '#fff',
            border: 'none', borderRadius: '4px', cursor: 'pointer', transition: 'background .2s'
          }}
        >
          {copied ? '✅ Berhasil Disalin!' : '📋 Salin Teks Simulator'}
        </button>
      </div>
    </div>
  );
}
