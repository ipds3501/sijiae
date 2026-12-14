import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ExternalLink,
  LayoutGrid,
  Lightbulb,
  LogIn,
  Quote,
} from 'lucide-react';
import gedungBps from './assets/gedung_bps.svg';
import PortalHeader from './components/PortalHeader';
import PortalFooter from './components/PortalFooter';
import { usePortalData } from './context/PortalDataContext';
import { useEmployeeAuth } from './context/EmployeeAuthContext';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import './styles/beranda.css';

export default function App() {
  const [searchParams] = useSearchParams();
  const { isLoggedIn, loginEmployee } = useEmployeeAuth();
  const [showLogin, setShowLogin] = useState(
    () => !isLoggedIn && searchParams.get('login') === '1'
  );
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [infoIndex, setInfoIndex] = useState(0);
  const navigate = useNavigate();

  const { categories, links, infoCards } = usePortalData();
  const activeCards = (infoCards || []).filter((c) => c.is_active !== false);
  const activeLinksCount = (links || []).filter((l) => l.is_active !== false).length;
  const activeCatCount = (categories || []).filter((c) => c.is_active !== false).length;

  useEffect(() => {
    if (activeCards.length <= 1) return;
    const interval = setInterval(() => {
      setInfoIndex((prev) => (prev + 1) % activeCards.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [activeCards.length]);

  const currentInfo = activeCards[infoIndex % Math.max(activeCards.length, 1)];

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const rawUser = username.trim();
    const cleanUser = rawUser.split('@')[0];
    if (!cleanUser || !password.trim()) {
      setLoginError('Masukkan Username dan Kata Sandi terlebih dahulu.');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setLoginError('Layanan autentikasi belum siap. Hubungi Administrator.');
      return;
    }

    setLoginError('');
    setLoginBusy(true);
    try {
      // Tahap 1: Cek apakah akun merupakan Administrator
      let adminEmail = rawUser.includes('@') ? rawUser : null;
      if (!adminEmail) {
        const { data: resolvedEmail } = await supabase.rpc('resolve_admin_email', {
          p_username: cleanUser,
        });
        adminEmail = resolvedEmail || null;
      }

      if (adminEmail) {
        const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
          email: adminEmail,
          password,
        });
        if (!authErr && authData?.session) {
          navigate('/dashboard');
          return;
        }
      }

      // Tahap 2: Cek akun Pegawai di portal_users
      const { data, error } = await supabase.rpc('verify_portal_login', {
        p_username: cleanUser,
        p_password: password,
      });

      if (error) {
        setLoginError('Gagal memverifikasi akun. Pastikan skema database sudah dijalankan.');
        return;
      }

      if (!data?.has_users) {
        setLoginError('Belum ada akun pegawai terdaftar. Hubungi Administrator.');
        return;
      }

      if (!data?.ok) {
        setLoginError('Username atau kata sandi salah.');
        return;
      }

      loginEmployee(data.username, data.full_name || '');
      navigate('/dashboard');
    } catch {
      setLoginError('Terjadi kesalahan saat memverifikasi login.');
    } finally {
      setLoginBusy(false);
    }
  };

  return (
    <div className={`beranda-page ${showLogin && !isLoggedIn ? 'is-login-open' : ''}`}>
      <PortalHeader />

      <main className="beranda-main">
        <div className="beranda-bg-layer" aria-hidden="true">
          <div className="hero-glow-orb" />
          {(!showLogin || isLoggedIn) && (
            <img
              src={gedungBps}
              alt="Gedung BPS Kabupaten Pacitan"
              className="hero-building-img"
            />
          )}
        </div>

        {/* KIRI: Logo Besar + Typography + CTA */}
        <section className="hero-left anim-fade-up">
          <div className="hero-brand-lockup">
            <img src="/Logo.png" alt="Logo SIJI AE" className="hero-big-logo" />
            <h1 className="hero-title">
              PORTAL <br />
              INTERNAL <span className="hero-title-accent">3501</span>
            </h1>
          </div>

          <p className="hero-desc">
            <strong>SIJI AE</strong> merupakan portal terintegrasi untuk memudahkan akses seluruh
            aplikasi kerja, E-Office, dan inovasi bagi pegawai BPS Kabupaten Pacitan.
          </p>

          <div className="hero-cta-group">
            {isLoggedIn ? (
              <button
                type="button"
                className="btn-primary-siji"
                onClick={() => navigate('/dashboard')}
              >
                <LayoutGrid size={18} />
                <span>Buka E-Office</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary-siji"
                onClick={() => setShowLogin((v) => !v)}
              >
                <LogIn size={18} />
                <span>{showLogin ? 'Lihat Spotlight' : 'Login Pegawai'}</span>
              </button>
            )}
          </div>

          <div className="hero-stats-row">
            <div className="hero-stat-item">
              <span className="hero-stat-value">{activeLinksCount}+</span>
              <span className="hero-stat-label">Aplikasi &amp; Tautan</span>
            </div>
            <div className="hero-stat-item">
              <span className="hero-stat-value">{activeCatCount}</span>
              <span className="hero-stat-label">Kategori Layanan</span>
            </div>
          </div>
        </section>

        {/* KANAN: Spotlight Card di Kanan Atas / Login Form */}
        <section className="hero-right">
          {!showLogin || isLoggedIn ? (
            <>
              {currentInfo && (
                <div key={currentInfo.id || infoIndex} className="spotlight-card anim-fade-up">
                  <div className="spotlight-top">
                    <span className="spotlight-badge">
                      {currentInfo.type === 'inovasi' ? (
                        <Lightbulb size={13} />
                      ) : (
                        <Quote size={13} />
                      )}
                      {currentInfo.badge}
                    </span>
                    {currentInfo.date_label && (
                      <span className="spotlight-date">{currentInfo.date_label}</span>
                    )}
                  </div>

                  <div>
                    {currentInfo.title && (
                      <h3 className="spotlight-title">{currentInfo.title}</h3>
                    )}

                    <p className="spotlight-text">{currentInfo.content}</p>

                    {currentInfo.author && (
                      <p className="spotlight-author">— {currentInfo.author}</p>
                    )}

                    {currentInfo.link_url && (
                      <a
                        href={
                          currentInfo.link_url.startsWith('http')
                            ? currentInfo.link_url
                            : `https://${currentInfo.link_url}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="spotlight-link"
                      >
                        <span>Buka Tautan</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>

                  {activeCards.length > 1 && (
                    <div className="spotlight-dots" aria-label="Pilih kartu informasi">
                      {activeCards.map((c, idx) => (
                        <button
                          key={c.id || idx}
                          type="button"
                          className={`spotlight-dot ${idx === infoIndex ? 'active' : ''}`}
                          onClick={() => setInfoIndex(idx)}
                          aria-label={`Info ${idx + 1}`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="login-card-panel anim-scale-in">
              <button
                type="button"
                className="login-back-btn"
                onClick={() => {
                  setLoginError('');
                  setShowLogin(false);
                }}
              >
                <ChevronLeft size={16} />
                <span>Kembali</span>
              </button>

              <h2 className="login-card-title">Login Pegawai</h2>
              <p className="login-card-sub">Masuk untuk mengakses daftar aplikasi E-Office</p>

              {loginError && <p className="login-error-msg">{loginError}</p>}

              <form onSubmit={handleLoginSubmit}>
                <div className="siji-field">
                  <label htmlFor="username-input">Username</label>
                  <input
                    id="username-input"
                    type="text"
                    required
                    className="siji-input"
                    placeholder="Masukkan username (tanpa @email)"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>

                <div className="siji-field">
                  <label htmlFor="pass-input">Kata Sandi</label>
                  <input
                    id="pass-input"
                    type="password"
                    required
                    className="siji-input"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="btn-primary-siji"
                  disabled={loginBusy}
                  style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}
                >
                  <span>{loginBusy ? 'Memverifikasi...' : 'Masuk ke E-Office'}</span>
                  <ArrowRight size={17} />
                </button>
              </form>
            </div>
          )}
        </section>
      </main>

      <PortalFooter />
    </div>
  );
}
