import { useEffect, useState } from 'react';

export default function IntroSplash() {
  const [visible, setVisible] = useState(() => !sessionStorage.getItem('sijiae_intro_seen'));
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const leaveTimer = setTimeout(() => setLeaving(true), 1750);
    const hideTimer = setTimeout(() => {
      sessionStorage.setItem('sijiae_intro_seen', '1');
      setVisible(false);
    }, 2250);

    return () => {
      clearTimeout(leaveTimer);
      clearTimeout(hideTimer);
    };
  }, [visible]);

  if (!visible) return null;

  const skipIntro = () => {
    setLeaving(true);
    setTimeout(() => {
      sessionStorage.setItem('sijiae_intro_seen', '1');
      setVisible(false);
    }, 300);
  };

  return (
    <div
      className={`intro-splash ${leaving ? 'is-leaving' : ''}`}
      onClick={skipIntro}
      role="status"
      aria-label="Memuat SIJI AE"
    >
      <div className="intro-glow" />
      <div className="intro-content">
        <img src="/Logo.png" alt="Logo SIJI AE" className="intro-logo" />
        <h1 className="intro-title">SIJI AE</h1>
        <p className="intro-expansion">
          Sistem Informasi Jaringan Integrasi Aplikasi Elektronik
        </p>
        <div className="intro-bar">
          <div className="intro-bar-fill" />
        </div>
      </div>
    </div>
  );
}
