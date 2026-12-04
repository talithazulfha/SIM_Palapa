import { Outlet } from 'react-router-dom';
import Shell from '../../components/layout/Shell';
import { ToastProvider } from '../../components/ui/Toast';

function Icon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d={d} />
    </svg>
  );
}

const navItems = [
  {
    section: 'Menu',
    items: [
      { href: '/pimpinan/dashboard', label: 'Dashboard',  icon: <Icon d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10" /> },
      { href: '/pimpinan/laporan',   label: 'Laporan',    icon: <Icon d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /> },
    ],
  },
];

export default function PimpinanLayout() {
  return (
    <ToastProvider>
      <Shell title="Pimpinan — LKP Palapa" navItems={navItems} roleName="Pimpinan" expectedRole="pimpinan">
        <Outlet />
      </Shell>
    </ToastProvider>
  );
}