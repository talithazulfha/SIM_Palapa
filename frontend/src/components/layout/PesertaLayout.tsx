import { Outlet } from "react-router-dom";
import { useEffect, useState, type JSX } from "react";
import Shell from "../../components/layout/Shell";
import { ToastProvider } from "../../components/ui/Toast";
import { akunApi, pendaftaranApi } from "../../lib/api";

function Icon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  dashboard: <Icon d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10" />,
  jadwal: <Icon d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />,
  materi: <Icon d="M12 2l9 7-9 7-9-7z M3 9l9 7 9-7 M3 15l9 7 9-7" />,
  absensi: <Icon d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2 M9 5a2 2 0 002 2h2a2 2 0 002-2M9 12h6M9 16h4" />,
  nilai: <Icon d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2z M15 13v-2a2 2 0 00-2-2H11a2 2 0 00-2 2v8a2 2 0 002 2h2a2 2 0 002-2v-2" />,
  pembayaran: <Icon d="M3 10h18 M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />,
  sertifikat: (
    <Icon d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
  ),
  profil: <Icon d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2 M12 11a4 4 0 100-8 4 4 0 000 8z" />,
};

const BASE_ITEMS = [
  { href: "/peserta/dashboard", label: "Dashboard", icon: ICONS.dashboard },
  { href: "/peserta/jadwal", label: "Jadwal", icon: ICONS.jadwal },
  { href: "/peserta/materi", label: "Materi", icon: ICONS.materi },
  { href: "/peserta/nilai", label: "Nilai", icon: ICONS.nilai },
  { href: "/peserta/pembayaran", label: "Pembayaran", icon: ICONS.pembayaran },
  { href: "/peserta/sertifikat", label: "Sertifikat", icon: ICONS.sertifikat },
  { href: "/peserta/profil", label: "Profil", icon: ICONS.profil },
];

function buildNav(program: string | null) {
  const items = [...BASE_ITEMS];
  if (program === "ppkt") {
    items.splice(2, 0, { href: "/peserta/absensi", label: "Absensi", icon: ICONS.absensi });
  }
  return [{ section: "Menu", items }];
}

export default function PesertaLayout() {
  const [navItems, setNavItems] = useState(buildNav(null));

  useEffect(() => {
    async function loadProgram() {
      try {
        const prof = await akunApi.profile();
        if (!prof?.peserta) return;
        const p = await pendaftaranApi.findByPeserta(prof.peserta.id_peserta);
        const list = Array.isArray(p) ? p : [];
        // peserta bisa punya >1 pendaftaran: utamakan yang aktif, lalu yang terbaru
        const utama = list.find((x: any) => x.status === "aktif") ?? list[0];
        const program = utama?.program ?? null;
        setNavItems(buildNav(program));
      } catch {}
    }
    loadProgram();
  }, []);

  return (
    <ToastProvider>
      <Shell title="Peserta — LKP Palapa" navItems={navItems} roleName="Peserta" expectedRole="peserta">
        <Outlet />
      </Shell>
    </ToastProvider>
  );
}
