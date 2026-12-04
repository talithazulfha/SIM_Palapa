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
    section: "Menu",
    items: [
      { href: "/instruktur/dashboard", label: "Dashboard", icon: <Icon d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10" /> },
      { href: "/instruktur/peserta", label: "Peserta", icon: <Icon d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2 M9 11a4 4 0 100-8 4 4 0 000 8z" /> },
      { href: "/instruktur/jadwal", label: "Jadwal Saya", icon: <Icon d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /> },
      { href: "/instruktur/pertemuan", label: "Absensi Pertemuan", icon: <Icon d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2 M9 5a2 2 0 002 2h2a2 2 0 002-2M9 12h6M9 16h4" /> },
      {
        href: "/instruktur/nilai",
        label: "Nilai",
        icon: <Icon d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2z M15 13v-2a2 2 0 00-2-2H11a2 2 0 00-2 2v8a2 2 0 002 2h2a2 2 0 002-2v-2 M21 3v10a2 2 0 01-2 2h-2a2 2 0 01-2-2V3a2 2 0 012-2h2a2 2 0 012 2z" />,
      },
      { href: "/instruktur/materi", label: "Materi", icon: <Icon d="M12 2l9 7-9 7-9-7z M3 9l9 7 9-7 M3 15l9 7 9-7" /> },
    ],
  },
];

export default function InstrukturLayout() {
  return (
    <ToastProvider>
      <Shell title="Instruktur — LKP Palapa" navItems={navItems} roleName="Instruktur" expectedRole="instruktur">
        <Outlet />
      </Shell>
    </ToastProvider>
  );
}
