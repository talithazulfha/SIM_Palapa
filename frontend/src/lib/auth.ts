export function saveAuth(
  token: string,
  role: string,
  nama: string,
  wajibGantiPassword?: boolean,
) {
  localStorage.setItem('access_token', token);
  localStorage.setItem('role', role);
  localStorage.setItem('nama', nama);
  localStorage.setItem('wajib_ganti_password', wajibGantiPassword ? '1' : '0');
}

export function clearAuth() {
  localStorage.removeItem('access_token');
  localStorage.removeItem('role');
  localStorage.removeItem('nama');
  localStorage.removeItem('wajib_ganti_password');
}

export function isWajibGantiPassword(): boolean {
  return localStorage.getItem('wajib_ganti_password') === '1';
}

export function clearWajibGantiPassword() {
  localStorage.setItem('wajib_ganti_password', '0');
}

export function getRole(): string | null {
  return localStorage.getItem('role');
}

export function getNama(): string | null {
  return localStorage.getItem('nama');
}

function getTokenExpiry(): number | null {
  const token = localStorage.getItem('access_token');
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp ?? null;
  } catch {
    return null;
  }
}

export function isLoggedIn(): boolean {
  const token = localStorage.getItem('access_token');
  if (!token) return false;
  const exp = getTokenExpiry();
  if (exp === null) return true;
  const nowSec = Math.floor(Date.now() / 1000);
  if (nowSec >= exp) {
    clearAuth();
    return false;
  }
  return true;
}

export function redirectByRole(role: string): string {
  switch (role) {
    case 'admin':      return '/admin/dashboard';
    case 'instruktur': return '/instruktur/dashboard';
    case 'peserta':    return '/peserta/dashboard';
    case 'pimpinan':   return '/pimpinan/dashboard';
    default:           return '/login';
  }
}

export function formatRupiah(n: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
}

export function formatDate(d: string | Date): string {
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(d));
}

export function formatDateTime(d: string | Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(d));
}

export const STATUS_LABEL: Record<string, string> = {
  menunggu_pembayaran: 'Menunggu Pembayaran',
  aktif: 'Aktif',
  selesai: 'Selesai',
  batal: 'Batal',
  menunggu: 'Menunggu',
  approved: 'Disetujui',
  ditolak: 'Ditolak',
};

export const STATUS_COLOR: Record<string, string> = {
  menunggu_pembayaran: 'badge-amber',
  aktif: 'badge-green',
  selesai: 'badge-blue',
  batal: 'badge-red',
  menunggu: 'badge-amber',
  approved: 'badge-green',
  ditolak: 'badge-red',
};
export function todayStr(): string {
  return new Date().toISOString().split('T')[0];
}
