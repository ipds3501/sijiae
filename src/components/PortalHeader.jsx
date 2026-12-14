import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, LayoutGrid, Download, Share, LogOut, ShieldCheck } from 'lucide-react';
import ThemeSwitcher from './ThemeSwitcher';
import RunningTextBar from './RunningTextBar';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useEmployeeAuth } from '../context/EmployeeAuthContext';

export default function PortalHeader({ hideRunningText = false }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { canInstall, isIOS, promptInstall } = usePWAInstall();
  const { isAdmin, isLoggedIn, logoutEmployee, logoutAdmin } = useEmployeeAuth();
  const [showIOSHint, setShowIOSHint] = useState(false);

  const navItems = [{ to: '/', label: 'Beranda', icon: Home }];
  if (isLoggedIn) {
    navItems.push({ to: '/dashboard', label: 'E-Office', icon: LayoutGrid });
  }
  if (isAdmin) {
    navItems.push({ to: '/admin', label: 'Panel Admin', icon: ShieldCheck });
  }

  const handleLogout = async () => {
    logoutEmployee();
    if (isAdmin) {
      await logoutAdmin();
    }
    navigate('/');
  };

  return (
    <>
      <div className="portal-sticky-top">
        <header className="portal-header anim-fade-down">
          <div className="portal-header-inner">
            <Link to="/" className="brand-link">
              <img src="/Logo.png" alt="Logo SIJI AE" className="brand-logo-img" />
              <div className="brand-text-wrap">
                <span className="brand-title">SIJI AE</span>
              </div>
            </Link>

            <nav className="header-nav-links" aria-label="Navigasi utama">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`nav-pill ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={15} strokeWidth={2.2} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="header-actions">
              {canInstall && (
                <button
                  type="button"
                  className="install-pwa-icon-btn"
                  onClick={promptInstall}
                  title="Install Aplikasi SIJI AE"
                  aria-label="Install Aplikasi SIJI AE"
                >
                  <Download size={16} strokeWidth={2.3} />
                </button>
              )}
              {!canInstall && isIOS && (
                <button
                  type="button"
                  className="install-pwa-icon-btn"
                  onClick={() => setShowIOSHint((v) => !v)}
                  title="Install Aplikasi di iPhone / iPad"
                  aria-label="Install Aplikasi di iPhone / iPad"
                >
                  <Share size={16} strokeWidth={2.3} />
                </button>
              )}
              <ThemeSwitcher />
              {isLoggedIn && (
                <button
                  type="button"
                  className="header-logout-btn"
                  onClick={handleLogout}
                  title="Keluar dari sesi"
                >
                  <LogOut size={14} strokeWidth={2.3} />
                  <span className="logout-label">Keluar</span>
                </button>
              )}
            </div>
          </div>

          {showIOSHint && (
            <div
              style={{
                padding: '0.6rem 1.25rem',
                background: 'var(--bg-surface-alt)',
                borderTop: '1px solid var(--border-color)',
                fontSize: '0.8rem',
                textAlign: 'center',
                color: 'var(--text-primary)',
              }}
            >
              Untuk install di iPhone/iPad: ketuk tombol <strong>Share</strong> di Safari lalu pilih{' '}
              <strong>&ldquo;Add to Home Screen&rdquo;</strong>.
            </div>
          )}
        </header>

        {!hideRunningText && <RunningTextBar />}
      </div>

      {/* Mobile Bottom Navigation (hanya tampil bila sudah login / ada >1 menu) */}
      {(navItems.length > 1 || isLoggedIn) && (
        <nav className="mobile-bottom-nav" aria-label="Navigasi mobile">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`mobile-nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} strokeWidth={2.2} />
                <span>{item.label}</span>
              </Link>
            );
          })}
          {isLoggedIn && (
            <button
              type="button"
              className="mobile-nav-item"
              style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
              onClick={handleLogout}
            >
              <LogOut size={18} strokeWidth={2.2} />
              <span>Keluar</span>
            </button>
          )}
        </nav>
      )}
    </>
  );
}
