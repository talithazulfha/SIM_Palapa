import { Routes, Route, Navigate } from "react-router-dom";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import GantiPasswordWajib from "./pages/GantiPasswordWajib";
import Daftar from "./pages/Daftar";
import CekStatus from "./pages/CekStatus";

import AdminLayout from "./components/layout/AdminLayout";
import InstrukturLayout from "./components/layout/InstrukturLayout";
import PesertaLayout from "./components/layout/PesertaLayout";
import PimpinanLayout from "./components/layout/PimpinanLayout";

import AdminDashboard from "./pages/admin/Dashboard";
import AdminPeserta from "./pages/admin/Peserta";
import AdminInstruktur from "./pages/admin/Instruktur";
import AdminKelas from "./pages/admin/Kelas";
import AdminPembayaran from "./pages/admin/Pembayaran";
import AdminTarif from "./pages/admin/Tarif";
import AdminNilai from "./pages/admin/Nilai";
import AdminSertifikat from "./pages/admin/Sertifikat";
import AdminAkun from "./pages/admin/Akun";
import AdminPertemuan from "./pages/admin/Pertemuan";
import AdminPeriode from "./pages/admin/Periode";

import InstrukturDashboard from "./pages/instruktur/Dashboard";
import InstrukturPeserta from "./pages/instruktur/Peserta";
import InstrukturPertemuan from "./pages/instruktur/Pertemuan";
import InstrukturJadwal from "./pages/instruktur/Jadwal";
import InstrukturNilai from "./pages/instruktur/Nilai";
import InstrukturMateri from "./pages/instruktur/Materi";

import PesertaDashboard from "./pages/peserta/Dashboard";
import PesertaJadwal from "./pages/peserta/Jadwal";
import PesertaMateri from "./pages/peserta/Materi";
import PesertaAbsensi from "./pages/peserta/Absensi";
import PesertaNilai from "./pages/peserta/Nilai";
import PesertaPembayaran from "./pages/peserta/Pembayaran";
import PesertaSertifikat from "./pages/peserta/Sertifikat";
import PesertaProfil from "./pages/peserta/Profil";

import PimpinanDashboard from "./pages/pimpinan/Dashboard";
import PimpinanLaporan from "./pages/pimpinan/Laporan";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/daftar" element={<Daftar />} />
      <Route path="/cek-status" element={<CekStatus />} />
      <Route path="/login" element={<Login />} />
      <Route path="/ganti-password-wajib" element={<GantiPasswordWajib />} />

      {/* ADMIN */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="peserta" element={<AdminPeserta />} />
        <Route path="instruktur" element={<AdminInstruktur />} />
        <Route path="kelas" element={<AdminKelas />} />
        <Route path="pembayaran" element={<AdminPembayaran />} />
        <Route path="tarif" element={<AdminTarif />} />
        <Route path="nilai" element={<AdminNilai />} />
        <Route path="sertifikat" element={<AdminSertifikat />} />
        <Route path="akun" element={<AdminAkun />} />
        <Route path="pertemuan" element={<AdminPertemuan />} />
        <Route path="periode" element={<AdminPeriode />} />
        <Route path="pendaftaran" element={<Navigate to="/admin/peserta" replace />} />
      </Route>

      {/* INSTRUKTUR */}
      <Route path="/instruktur" element={<InstrukturLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<InstrukturDashboard />} />
        <Route path="peserta" element={<InstrukturPeserta />} />
        <Route path="jadwal" element={<InstrukturJadwal />} />
        <Route path="pertemuan" element={<InstrukturPertemuan />} />
        <Route path="nilai" element={<InstrukturNilai />} />
        <Route path="materi" element={<InstrukturMateri />} />
      </Route>

      {/*/* PESERTA */}
      <Route path="/peserta" element={<PesertaLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<PesertaDashboard />} />
        <Route path="jadwal" element={<PesertaJadwal />} />
        <Route path="materi" element={<PesertaMateri />} />
        <Route path="absensi" element={<PesertaAbsensi />} />
        <Route path="nilai" element={<PesertaNilai />} />
        <Route path="pembayaran" element={<PesertaPembayaran />} />
        <Route path="sertifikat" element={<PesertaSertifikat />} />
        <Route path="profil" element={<PesertaProfil />} />
      </Route>

      {/* PIMPINAN */}
      <Route path="/pimpinan" element={<PimpinanLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<PimpinanDashboard />} />
        <Route path="laporan" element={<PimpinanLaporan />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
