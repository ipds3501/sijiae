import { useState, useEffect } from 'react';

export default function Navbar({ onSearch, onLogout }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`navbar-custom ${scrolled ? 'scrolled' : ''}`} id="mainNavbar">
      <div className="container d-flex justify-content-between align-items-center">
        <a className="navbar-brand" href="#">
          <span className="logo-text">SIJI AE</span>
        </a>
        <div className="d-flex align-items-center flex-grow-1 justify-content-center">
          <div className="nav-search-box d-none d-md-block">
            <i className="fas fa-search"></i>
            <input 
              type="text" 
              placeholder="Cari aplikasi atau sistem..." 
              onChange={(e) => onSearch(e.target.value)}
            />
          </div>
        </div>
        <button className="btn-exit-nav" onClick={onLogout}>
          <i className="fas fa-sign-out-alt me-2"></i>Keluar
        </button>
      </div>
    </nav>
  );
}