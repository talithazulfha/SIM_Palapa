import { Outlet } from "react-router-dom";
import Shell from "../../components/layout/Shell";
import { ToastProvider } from "../../components/ui/Toast";

function Icon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d={d} />
    </svg>
  );
}

const navItems = [
  {
    section: "Menu Utama",
    items: [
      { href: "/admin/dashboard", label: "Dashboard", icon: <Icon d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10" /> },
      { href: "/admin/peserta", label: "Peserta", icon: <Icon d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2 M9 11a4 4 0 100-8 4 4 0 000 8z M23 21v-2a4 4 0 00-3-3.87 M16 3.13a4 4 0 010 7.75" /> },
      { href: "/admin/instruktur", label: "Instruktur", icon: <Icon d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2 M12 11a4 4 0 100-8 4 4 0 000 8z" /> },
      { href: "/admin/kelas", label: "Kelas", icon: <Icon d="M12 2l9 7-9 7-9-7z M3 9l9 7 9-7 M3 15l9 7 9-7" /> },
    ],
  },
  {
    section: "Transaksi",
    items: [
      { href: "/admin/pembayaran", label: "Pembayaran", icon: <Icon d="M3 10h18 M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /> },
      { href: "/admin/tarif", label: "Tarif", icon: <Icon d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /> },
      {
        href: "/admin/pertemuan",
        label: "Jadwal & Pertemuan",
        icon: <Icon d="M9 17v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2z M15 11v-2a2 2 0 00-2-2H11a2 2 0 00-2 2v8a2 2 0 002 2h2a2 2 0 002-2v-4 M21 3v10a2 2 0 01-2 2h-2a2 2 0 01-2-2V3a2 2 0 012-2h2a2 2 0 012 2z" />,
      },
    ],
  },
  {
    section: "Akademik",
    items: [
      { href: "/admin/periode", label: "Periode Pendaftaran", icon: <Icon d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /> },
      {
        href: "/admin/nilai",
        label: "Nilai",
        icon: <Icon d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2z M15 13v-2a2 2 0 00-2-2H11a2 2 0 00-2 2v8a2 2 0 002 2h2a2 2 0 002-2v-2 M21 3v10a2 2 0 01-2 2h-2a2 2 0 01-2-2V3a2 2 0 012-2h2a2 2 0 012 2z" />,
      },
      {
        href: "/admin/sertifikat",
        label: "Sertifikat",
        icon: (
          <Icon d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
        ),
      },
      { href: "/admin/akun", label: "Kelola Akun", icon: <Icon d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /> },
    ],
  },
];

export default function AdminLayout() {
  return (
    <ToastProvider>
      <Shell title="Admin — LKP Palapa" navItems={navItems} roleName="Administrator" expectedRole="admin">
        <Outlet />
      </Shell>
    </ToastProvider>
  );
}
