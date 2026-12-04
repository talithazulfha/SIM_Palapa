import { NavLink, useNavigate } from 'react-router-dom';
import { getNama, getRole, clearAuth } from '../../lib/auth';

type NavItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
};

type SidebarProps = {
  open: boolean;
  onClose: () => void;
  navItems: { section: string; items: NavItem[] }[];
  roleName: string;
};

function Icon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d={d} />
    </svg>
  );
}

export default function Sidebar({ open, onClose, navItems, roleName }: SidebarProps) {
  const navigate = useNavigate();
  const nama = getNama() || '—';
  const role = getRole() || '';

  function handleLogout() {
    clearAuth();
    navigate('/login');
  }

  return (
    <>
      {/* Overlay */}
      <div className={`sidebar-overlay ${open ? 'open' : ''}`} onClick={onClose} />

      {/* Sidebar */}
      <nav className={`sidebar ${open ? 'open' : ''}`}>
        {/* Brand */}
        <div className="sb-brand">
          <div className="sb-brand-name">LKP Palapa Computer</div>
          <div className="sb-brand-sub">Sistem Informasi Kursus</div>
          <div className="sb-role-badge">
            <span className="sb-role-dot" />
            {roleName}
          </div>
        </div>

        {/* Nav */}
        {navItems.map((section) => (
          <div className="sb-section" key={section.section}>
            <div className="sb-section-label">{section.section}</div>
            {section.items.map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                className={({ isActive }) => `sb-item${isActive ? ' active' : ''}`}
                onClick={onClose}
              >
                {item.icon}
                {item.label}
              </NavLink>
            ))}
          </div>
        ))}

        {/* Bottom */}
        <div className="sb-bottom">
          <div className="sb-user">
            <div className="sb-avatar">{nama.charAt(0).toUpperCase()}</div>
            <div>
              <div className="sb-user-name">{nama}</div>
              <div className="sb-user-role">{role}</div>
            </div>
          </div>
          <button
            className="sb-item"
            style={{ marginTop: '8px', color: 'rgba(255,255,255,.4)' }}
            onClick={handleLogout}
          >
            <Icon d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            Keluar
          </button>
        </div>
      </nav>
    </>
  );
}