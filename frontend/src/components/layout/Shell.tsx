import { useState, useEffect} from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { isLoggedIn, getRole, isWajibGantiPassword } from '../../lib/auth';
import Sidebar from './Sidebar';

type NavItem = { href: string; label: string; icon: ReactNode };
type NavSection = { section: string; items: NavItem[] };

type ShellProps = {
  title: string;
  navItems: NavSection[];
  roleName: string;
  expectedRole: string;
  children: ReactNode;
};

export default function Shell({ title, navItems, roleName, expectedRole, children }: ShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/login', { replace: true });
      return;
    }
    const role = getRole();
    if (role !== expectedRole && !(expectedRole === 'admin' && role === 'pimpinan')) {
      navigate('/login', { replace: true });
      return;
    }
    if (isWajibGantiPassword()) {
      navigate('/ganti-password-wajib', { replace: true });
    }
  }, [navigate, expectedRole]);

  return (
    <div className="shell">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        navItems={navItems}
        roleName={roleName}
      />

      <div className="main">
        <div className="topbar">
          <button className="btn-menu" onClick={() => setSidebarOpen(true)} aria-label="Menu">
            <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" viewBox="0 0 24 24">
              <path d="M3 12h18M3 6h18M3 18h18"/>
            </svg>
          </button>
          <span className="topbar-title">{title}</span>
          <div className="topbar-right">
            <span style={{ fontSize: '.75rem', color: 'var(--text3)' }}>
              {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
            </span>
          </div>
        </div>

        <div className="content">
          {children}
        </div>
      </div>
    </div>
  );
}