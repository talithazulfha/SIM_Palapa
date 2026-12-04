const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function getToken(): string | null {
  return localStorage.getItem("access_token");
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  // 401 di endpoint login/auth berarti kredensial salah, BUKAN sesi habis.
  // Jangan di-treat sebagai token expired.
  const isAuthEndpoint = path.startsWith("/auth/");

  if (res.status === 401 && !isAuthEndpoint) {
    localStorage.clear();
    window.location.href = "/login";
    throw new Error("Sesi habis");
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "Request gagal" }));
    throw new Error(err.message || "Request gagal");
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

async function requestForm<T>(path: string, formData: FormData, method = "POST"): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "Request gagal" }));
    throw new Error(err.message || "Request gagal");
  }
  return res.json();
}

async function uploadFile(path: string, file: File, fieldName = "file", extraFields?: Record<string, string>): Promise<any> {
  const token = getToken();
  const fd = new FormData();
  fd.append(fieldName, file);
  if (extraFields) Object.entries(extraFields).forEach(([k, v]) => fd.append(k, v));
  const res = await fetch(`${BASE_URL}${path}`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "Upload gagal" }));
    throw new Error(err.message || "Upload gagal");
  }
  return res.json();
}

export const authApi = {
  login: (username: string, password: string) => request<{ access_token: string; role: string; nama: string; wajib_ganti_password: boolean }>("/auth/login", { method: "POST", body: JSON.stringify({ username, password }) }),
  changePassword: (old_password: string, new_password: string) => request("/auth/change-password", { method: "PATCH", body: JSON.stringify({ old_password, new_password }) }),
};

export const akunApi = {
  profile: () => request<any>("/akun/profile"),
  findAll: () => request<any[]>("/akun"),
  update: (id: number, data: { nama?: string; no_hp?: string; nik?: string }) => request(`/akun/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  buatPimpinan: (data: { nama: string; no_hp: string; nik?: string }) => request("/akun/pimpinan", { method: "POST", body: JSON.stringify(data) }),
  nonaktif: (id: number) => request(`/akun/${id}/nonaktif`, { method: "PATCH" }),
  aktif: (id: number) => request(`/akun/${id}/aktif`, { method: "PATCH" }),
  uploadTTDPimpinan: (file: File) => uploadFile("/akun/pimpinan/upload-ttd", file),
};

export const pesertaApi = {
  findAll: (program?: string, status?: string) => {
    const p = new URLSearchParams();
    if (program) p.set("program", program);
    if (status) p.set("status", status);
    const q = p.toString();
    return request<any[]>(`/peserta${q ? `?${q}` : ""}`);
  },
  findOne: (id: number) => request<any>(`/peserta/${id}`),
  updateDokumen: (id: number, data: any) => request(`/peserta/${id}/dokumen`, { method: "PATCH", body: JSON.stringify(data) }),
  updateBiodata: (id: number, data: {
    tempat_lahir?: string; tanggal_lahir?: string; jenis_kelamin?: 'L' | 'P';
    asal_sekolah?: string; alamat?: string; nama_ayah?: string; nama_ibu?: string;
  }) => request(`/peserta/${id}/biodata`, { method: "PATCH", body: JSON.stringify(data) }),
};

export const instrukturApi = {
  create: (data: { nama: string; no_hp: string; nik?: string }) => request("/instruktur", { method: "POST", body: JSON.stringify(data) }),
  findAll: () => request<any[]>("/instruktur"),
  findOne: (id: number) => request<any>(`/instruktur/${id}`),
  update: (id: number, data: { nama?: string; no_hp?: string; nik?: string }) => request(`/instruktur/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  nonaktif: (id: number) => request(`/instruktur/${id}/nonaktif`, { method: "PATCH" }),
  uploadTTDFile: (id: number, file: File) => uploadFile(`/instruktur/${id}/upload-ttd`, file),
  assignKelas: (data: { instruktur_id: number; kelas_id: number; tanggal_mulai: string }) => request("/instruktur/assign-kelas", { method: "POST", body: JSON.stringify(data) }),
  getAktif: (kelas_id: number) => request<any>(`/instruktur/kelas/${kelas_id}/aktif`),
  getHistory: (kelas_id: number) => request<any[]>(`/instruktur/kelas/${kelas_id}/history`),
  getKelasSaya: () => request<any[]>("/instruktur/kelas-saya"),
  getKelasDiampu: (id: number) => request<any[]>(`/instruktur/${id}/kelas-diampu`),
  getPesertaPPKT: () => request<any[]>("/instruktur/peserta-ppkt"),
  assignPrivat: (data: { instruktur_id: number; pendaftaran_id: number; tanggal_mulai: string }) => request("/instruktur/assign-privat", { method: "POST", body: JSON.stringify(data) }),
  getPesertaPrivatSaya: () => request<any[]>("/instruktur/peserta-privat-saya"),
  getPesertaPrivat: (instruktur_id: number) => request<any[]>(`/instruktur/${instruktur_id}/peserta-privat`),
  getInstrukturAktifPrivat: (pendaftaran_id: number) => request<any>(`/instruktur/privat/${pendaftaran_id}/instruktur-aktif`),
  getHistoryInstrukturPrivat: (pendaftaran_id: number) => request<any[]>(`/instruktur/privat/${pendaftaran_id}/history`),
};

export const kelasApi = {
  findAll: (program?: string) => request<any[]>(`/kelas${program ? `?program=${program}` : ""}`),
  findOne: (id: number) => request<any>(`/kelas/${id}`),
  create: (data: { nama: string; jenis_program: string }) => request("/kelas", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: { nama?: string; jenis_program?: string }) => request(`/kelas/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: number) => request(`/kelas/${id}`, { method: "DELETE" }),
};

export const pendaftaranApi = {
  daftarMandiri: (data: Record<string, any>, files?: Record<string, File | null | undefined>) => {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") fd.append(k, String(v));
    });
    if (files) {
      Object.entries(files).forEach(([k, f]) => {
        if (f) fd.append(k, f);
      });
    }
    return requestForm<any>("/pendaftaran/publik", fd);
  },
  daftarProgramBaru: (program: string) => request<any>("/pendaftaran/program-baru", { method: "POST", body: JSON.stringify({ program }) }),
  cekStatus: (token: string) => request<any>(`/pendaftaran/cek-status/${token}`),
  daftarPesertaBaru: (data: any) => request<any>("/pendaftaran", { method: "POST", body: JSON.stringify(data) }),
  findAll: (program?: string, status?: string) => {
    const p = new URLSearchParams();
    if (program) p.set("program", program);
    if (status) p.set("status", status);
    const q = p.toString();
    return request<any[]>(`/pendaftaran${q ? `?${q}` : ""}`);
  },
  findOne: (id: number) => request<any>(`/pendaftaran/${id}`),
  findByPeserta: (pesertaId: number) => request<any[]>(`/pendaftaran/peserta/${pesertaId}`),
  update: (id: number, data: any) => request(`/pendaftaran/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  ubahProgram: (id: number, program: string) => request<any>(`/pendaftaran/${id}/ubah-program`, { method: "PATCH", body: JSON.stringify({ program }) }),
};

export const pertemuanApi = {
  buatPPKT: (data: any) => request("/pertemuan/ppkt", { method: "POST", body: JSON.stringify(data) }),
  buatPrivat: (data: any) => request("/pertemuan/privat", { method: "POST", body: JSON.stringify(data) }),
  updateAbsensi: (id: number, updates: any[]) => request(`/pertemuan/${id}/absensi`, { method: "PATCH", body: JSON.stringify({ updates }) }),
  getAbsensi: (id: number) => request<any>(`/pertemuan/${id}/absensi`),
  getPertemuanPPKT: (kelas_id: number) => request<any[]>(`/pertemuan/ppkt/kelas/${kelas_id}`),
  getPertemuanPrivat: (pendaftaran_id: number) => request<any[]>(`/pertemuan/privat/${pendaftaran_id}`),
  getSisaPrivat: (pendaftaran_id: number) => request<any>(`/pertemuan/privat/${pendaftaran_id}/sisa`),
  hapus: (id: number) => request(`/pertemuan/${id}`, { method: "DELETE" }),
};

export const absensiApi = {
  rekapKehadiran: (pendaftaran_id: number) => request<any>(`/absensi/ppkt/rekap/${pendaftaran_id}`),
  rekapPerKelas: (pendaftaran_id: number, kelas_id: number) => request<any>(`/absensi/ppkt/rekap/${pendaftaran_id}/kelas/${kelas_id}`),
  getAbsensiPeserta: (pendaftaran_id: number) => request<any[]>(`/absensi/ppkt/peserta/${pendaftaran_id}`),
  updateAbsensi: (id: number, status: string) => request<any>(`/absensi/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
  bulkUpdateAbsensi: (pertemuan_id: number, updates: { id_absensi: number; status: string }[]) => request<any>(`/absensi/pertemuan/${pertemuan_id}/bulk`, { method: "PATCH", body: JSON.stringify({ updates }) }),
};

export const pembayaranApi = {
  input: (data: any) => request<any>("/pembayaran", { method: "POST", body: JSON.stringify(data) }),
  approve: (id: number) => request<any>(`/pembayaran/${id}/approve`, { method: "PATCH" }),
  tolak: (id: number, catatan: string) => request(`/pembayaran/${id}/tolak`, { method: "PATCH", body: JSON.stringify({ catatan }) }),
  riwayat: (pendaftaran_id: number) => request<any[]>(`/pembayaran/pendaftaran/${pendaftaran_id}`),
  riwayatPeserta: (peserta_id: number) => request<any[]>(`/pembayaran/peserta/${peserta_id}`),
  statusPembayaran: (pendaftaran_id: number) => request<any>(`/pembayaran/status/${pendaftaran_id}`),
  buatTagihanPublik: (data: { token_publik: string; jenis: string; bulan_tagihan?: string }) => request<any>("/pembayaran/publik", { method: "POST", body: JSON.stringify(data) }),
  riwayatPublik: (token: string) => request<any[]>(`/pembayaran/riwayat-publik/${token}`),
  createQris: (id: number) => request<{ qr_string: string; order_id: string; expired_time: string }>(`/pembayaran/${id}/qris`, { method: "POST" }),
  createQrisPublik: (id: number, token_publik: string) => request<{ qr_string: string; order_id: string; expired_time: string }>(`/pembayaran/publik/${id}/qris`, { method: "POST", body: JSON.stringify({ token_publik }) }),
  statusQris: (id: number) => request<{ status: string; midtrans_expired_time: string }>(`/pembayaran/${id}/status-qris`),
  buatTagihanBulananSaya: (pendaftaran_id: number) => request<any>("/pembayaran/bulanan/saya", { method: "POST", body: JSON.stringify({ pendaftaran_id }) }),
  buatTagihanKursusPrivatSaya: (pendaftaran_id: number) => request<any>("/pembayaran/kursus-privat/saya", { method: "POST", body: JSON.stringify({ pendaftaran_id }) }),
};

export const tarifApi = {
  findAll: () => request<any[]>("/tarif"),
  create: (data: { program: string; jenis: string; nominal: number; keterangan?: string }) => request<any>("/tarif", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: { nominal?: number; keterangan?: string; aktif?: boolean }) => request<any>(`/tarif/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  remove: (id: number) => request(`/tarif/${id}`, { method: "DELETE" }),
};

export const materiApi = {
  upload: (data: any) => request("/materi", { method: "POST", body: JSON.stringify(data) }),
  uploadPDF: (file: File, fields: { kelas_id: number; judul: string; deskripsi?: string; pertemuan_ke?: number }) =>
    uploadFile("/materi/upload-file", file, "file", {
      kelas_id: String(fields.kelas_id),
      judul: fields.judul,
      ...(fields.deskripsi ? { deskripsi: fields.deskripsi } : {}),
      ...(fields.pertemuan_ke ? { pertemuan_ke: String(fields.pertemuan_ke) } : {}),
    }),
  update: (id: number, data: any) => request(`/materi/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  hapus: (id: number) => request(`/materi/${id}`, { method: "DELETE" }),
  getMateriPPKT: (kelas_id: number) => request<any[]>(`/materi/ppkt/kelas/${kelas_id}`),
  getMateriPrivat: (pendaftaran_id: number, kelas_id: number) => request<any[]>(`/materi/privat/${pendaftaran_id}/kelas/${kelas_id}`),
  getAllByKelas: (kelas_id: number) => request<any[]>(`/materi/kelas/${kelas_id}`),
};

export const nilaiApi = {
  tambahKomponen: (data: { kelas_id: number; program: string; nama_komponen: string; bobot: number }) =>
  request("/nilai/komponen", {
    method: "POST",
    body: JSON.stringify({
      id_kelas: data.kelas_id,
      program: data.program,
      nama_komponen: data.nama_komponen,
      bobot: data.bobot,
    }),
  }),
  updateKomponen: (id: number, data: any) => request(`/nilai/komponen/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  hapusKomponen: (id: number) => request(`/nilai/komponen/${id}`, { method: "DELETE" }),
  getKomponen: (kelas_id: number, program?: string) => request<any[]>(`/nilai/komponen/kelas/${kelas_id}${program ? `?program=${program}` : ""}`),
  simpanBulk: (data: { pendaftaran_id: number; items: { komponen_id: number; nilai_angka: number }[] }) =>
    request<any>("/nilai/bulk", { method: "POST", body: JSON.stringify(data) }),
  bukaEdit: (pendaftaran_id: number, kelas_id: number) =>
    request<any>("/nilai/buka-edit", { method: "POST", body: JSON.stringify({ pendaftaran_id, kelas_id }) }),
  finalisasi: (pendaftaran_id: number, kelas_id: number) =>
    request<any>("/nilai/finalisasi", { method: "POST", body: JSON.stringify({ pendaftaran_id, kelas_id }) }),
  getNilai: (pendaftaran_id: number) => request<any>(`/nilai/${pendaftaran_id}`),
  getNilaiFinal: (pendaftaran_id: number) => request<any[]>(`/nilai/${pendaftaran_id}/final`),
};

export const periodePenilaianApi = {
  list: () => request<any[]>("/nilai/periode"),
  buat: (data: { nama_periode: string; tanggal_buka?: string; tanggal_tutup?: string }) =>
    request<any>("/nilai/periode", { method: "POST", body: JSON.stringify(data) }),
  buka: (id: number) => request<any>(`/nilai/periode/${id}/buka`, { method: "PATCH" }),
  tutup: (id: number) => request<any>(`/nilai/periode/${id}/tutup`, { method: "PATCH" }),
};

export const sertifikatApi = {
  verify: (nomor: string) => request<any>(`/sertifikat/verify?nomor=${nomor}`),
  findAll: (nama?: string) => request<any[]>(`/sertifikat${nama ? `?nama=${encodeURIComponent(nama)}` : ""}`),
  getSertifikat: (pendaftaran_id: number) => request<any>(`/sertifikat/${pendaftaran_id}/data`),
  cekSyarat: (pendaftaran_id: number) => request<any>(`/sertifikat/${pendaftaran_id}/cek-syarat`),
  generate: (pendaftaran_id: number) => request(`/sertifikat/${pendaftaran_id}/generate`, { method: "POST" }),
  generateBatch: () => request<any>("/sertifikat/ppkt/generate-batch", { method: "POST" }),
};

export const laporanApi = {
  summary: () => request<any>("/laporan/summary"),
  pendaftaranPerBulan: () => request<any[]>("/laporan/pendaftaran-per-bulan"),
  pendapatanPerBulan: () => request<any[]>("/laporan/pendapatan-per-bulan"),
  instrukturPrivatAktif: () =>
    request<{ pendaftaran_id: number; nama_instruktur: string }[]>('/laporan/instruktur-privat-aktif'),
  pendaftaranPerTahun: () => request<any[]>("/laporan/pendaftaran-per-tahun"),
  alumniPerTahun: () => request<any[]>("/laporan/alumni-per-tahun"),
  pendapatanPerTahun: () => request<any[]>("/laporan/pendapatan-per-tahun"),
  realtime: () => request<any>("/laporan/realtime"),
  exportPendaftaran: (program?: string, status?: string) => {
    const p = new URLSearchParams();
    if (program) p.set("program", program);
    if (status) p.set("status", status);
    const q = p.toString();
    return request<any[]>(`/laporan/export/pendaftaran${q ? `?${q}` : ""}`);
  },
  exportKeuangan: (bulan_dari?: string, bulan_sampai?: string) => {
    const p = new URLSearchParams();
    if (bulan_dari) p.set("bulan_dari", bulan_dari);
    if (bulan_sampai) p.set("bulan_sampai", bulan_sampai);
    const q = p.toString();
    return request<any[]>(`/laporan/export/keuangan${q ? `?${q}` : ""}`);
  },
  exportSDM: () => request<{ peserta: any[]; instruktur: any[] }>("/laporan/export/sdm"),
};

export const uploadApi = {
  uploadDokumen: (pesertaId: number, jenis: string, file: File) => uploadFile(`/peserta/${pesertaId}/upload/${jenis}`, file),
};

export const jadwalApi = {
  // Instruktur - ketersediaan sendiri
  tambahJadwal: (data: { hari: string; jam_mulai: string; jam_selesai: string; kuota?: number }) =>
    request<any>("/jadwal/instruktur", { method: "POST", body: JSON.stringify(data) }),
  jadwalSaya: () => request<any[]>("/jadwal/instruktur/saya"),
  updateJadwal: (id: number, data: { hari?: string; jam_mulai?: string; jam_selesai?: string; aktif?: boolean }) =>
    request<any>(`/jadwal/instruktur/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  jadwalMilikInstruktur: (instruktur_id: number) => request<any[]>(`/jadwal/instruktur/${instruktur_id}/list`),

  // Admin - tambah kuota
  tambahKuota: (id: number, tambahan: number) =>
    request<any>(`/jadwal/instruktur/${id}/kuota`, { method: "PATCH", body: JSON.stringify({ tambahan }) }),

  // Peserta Privat - pilih jadwal
  jadwalTersedia: () => request<any[]>("/jadwal/privat/tersedia"),
  pilihJadwal: (data: { pendaftaran_id: number; jadwal_id: number }) =>
    request<any>("/jadwal/privat/pilih", { method: "POST", body: JSON.stringify(data) }),
  bookingAktif: (pendaftaran_id: number) => request<any>(`/jadwal/privat/${pendaftaran_id}`),
  bookingAktifList: (pendaftaran_id: number) => request<any[]>(`/jadwal/privat/${pendaftaran_id}/list`),
  batalkanJadwal: (pendaftaran_id: number, jadwal_id?: number) =>
    request<any>(`/jadwal/privat/${pendaftaran_id}/batal${jadwal_id ? `?jadwal_id=${jadwal_id}` : ""}`, { method: "PATCH" }),

  // Jadwal PPKT (Admin)
  buatJadwalPPKT: (data: { id_kelas: number; instruktur_id: number; hari: string; jam_mulai: string; jam_selesai: string }) =>
    request<any>("/jadwal/ppkt", { method: "POST", body: JSON.stringify(data) }),
  updateJadwalPPKT: (id: number, data: { instruktur_id?: number; hari?: string; jam_mulai?: string; jam_selesai?: string; aktif?: boolean }) =>
    request<any>(`/jadwal/ppkt/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  listJadwalPPKT: (kelas_id?: number) => request<any[]>(`/jadwal/ppkt${kelas_id ? `?kelas_id=${kelas_id}` : ""}`),
};

export const remedialApi = {
  tugaskan: (data: { pendaftaran_id: number; kelas_id: number; instruktur_id: number; catatan?: string }) =>
    request<any>("/absensi/remedial", { method: "POST", body: JSON.stringify(data) }),
  nonaktifkan: (id: number) => request<any>(`/absensi/remedial/${id}/nonaktifkan`, { method: "PATCH" }),
  listSemua: () => request<any[]>("/absensi/remedial"),
  listSaya: () => request<any[]>("/absensi/remedial/saya"),
  kurangPertemuan: () => request<any[]>("/absensi/remedial/kurang-pertemuan"),
  inputAbsensi: (pendaftaran_id: number, data: { tanggal?: string; catatan?: string }) =>
    request<any>(`/absensi/remedial/${pendaftaran_id}/input-absensi`, { method: "POST", body: JSON.stringify(data) }),
};

export const periodeApi = {
  getAktif: (program?: string) => request<any>(`/periode/aktif${program ? `?program=${program}` : ""}`),
  findAll: () => request<any[]>("/periode"),
  create: (data: any) => request<any>("/periode", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: any) => request<any>(`/periode/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  remove: (id: number) => request(`/periode/${id}`, { method: "DELETE" }),
};