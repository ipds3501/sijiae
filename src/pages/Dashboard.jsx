import { useMemo, useState } from 'react';
import {
  AppWindow,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  ChevronUp,
  FolderKanban,
  Search,
  Users,
} from 'lucide-react';
import gedungBps from '../assets/gedung_bps.svg';
import PortalHeader from '../components/PortalHeader';
import PortalFooter from '../components/PortalFooter';
import { usePortalData } from '../context/PortalDataContext';
import { CATEGORY_META } from '../data/seedLinks';
import { getGoogleDriveThumbnailUrl, resolveIconUrl } from '../utils/imageUrl';
import '../styles/dashboard.css';

function AppTile({ item, index, catColorMap }) {
  const [imgStage, setImgStage] = useState(0);
  const color =
    item.accent_color ||
    catColorMap[item.category] ||
    CATEGORY_META[item.category]?.color ||
    '#3b82f6';

  const primarySrc = resolveIconUrl(item.ikon);
  const thumbFallback = getGoogleDriveThumbnailUrl(item.ikon);
  const activeSrc =
    imgStage === 0 ? primarySrc : imgStage === 1 && thumbFallback ? thumbFallback : '';

  const handleImgError = () => {
    if (imgStage === 0 && thumbFallback && thumbFallback !== primarySrc) {
      setImgStage(1);
    } else {
      setImgStage(2);
    }
  };

  return (
    <a
      href={item.url || '#'}
      target="_blank"
      rel="noreferrer"
      className="app-tile"
      style={{ animationDelay: `${Math.min(index, 12) * 0.035}s` }}
    >
      <div className="app-tile-main">
        <div className="app-squircle-icon" style={{ color }}>
          {activeSrc && imgStage < 2 ? (
            <img
              src={activeSrc}
              alt={item.nama}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={handleImgError}
            />
          ) : (
            <AppWindow size={25} />
          )}
        </div>

        <div className="app-tile-info">
          <div className="app-tile-title-row">
            <h3 className="app-tile-name">{item.nama}</h3>
            <ArrowUpRight size={15} className="app-tile-arrow" />
          </div>
          <p className="app-tile-desc">{item.description || 'Aplikasi kerja internal.'}</p>
        </div>
      </div>

      <div className="app-tile-badges">
        <span
          className="app-cat-pill"
          style={{
            backgroundColor: `${color}1a`,
            color: 'var(--text-primary)',
          }}
        >
          <span className="app-cat-dot" style={{ backgroundColor: color }} />
          <span>{item.category}</span>
        </span>

        {item.year && <span className="app-meta-pill">{item.year}</span>}
        {item.team && <span className="app-meta-pill">{item.team}</span>}
      </div>
    </a>
  );
}

export default function Dashboard() {
  const { categories, links, loading } = usePortalData();
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [mrYear, setMrYear] = useState('Semua');
  const [heroCollapsed, setHeroCollapsed] = useState(false);

  const activeCategories = useMemo(
    () => (categories || []).filter((c) => c.is_active !== false),
    [categories]
  );

  const catNames = useMemo(() => activeCategories.map((c) => c.name), [activeCategories]);

  const catColorMap = useMemo(() => {
    const map = {};
    for (const c of activeCategories) {
      map[c.name] = c.color || '#3b82f6';
    }
    return map;
  }, [activeCategories]);

  const activeLinks = useMemo(
    () => (links || []).filter((item) => item.is_active !== false),
    [links]
  );

  const categoryCounts = useMemo(() => {
    const counts = { Semua: activeLinks.length };
    for (const name of catNames) {
      counts[name] = activeLinks.filter((l) => l.category === name).length;
    }
    return counts;
  }, [activeLinks, catNames]);

  const availableMrYears = useMemo(() => {
    const years = new Set(
      activeLinks
        .filter((l) => l.category === 'Manajemen Risiko' && l.year)
        .map((l) => String(l.year))
    );
    return ['Semua', ...Array.from(years).sort((a, b) => Number(b) - Number(a))];
  }, [activeLinks]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeLinks.filter((item) => {
      const matchCat = activeCategory === 'Semua' || item.category === activeCategory;
      const matchYear =
        activeCategory !== 'Manajemen Risiko' ||
        mrYear === 'Semua' ||
        String(item.year) === mrYear;
      const matchSearch =
        !q ||
        item.nama.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.team || '').toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchYear && matchSearch;
    });
  }, [activeLinks, activeCategory, mrYear, searchQuery]);

  const monitoringGroups = useMemo(() => {
    if (activeCategory !== 'Monitoring') return null;
    return filteredLinks.reduce((acc, item) => {
      const key = item.team || 'Tim Lainnya';
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    }, {});
  }, [activeCategory, filteredLinks]);

  return (
    <div className="dash-page">
      <PortalHeader />

      {/* HERO WRAPPER (Bisa di-collapse dengan tombol ikon di tengah bawah) */}
      <div className="dash-hero-wrap">
        {!heroCollapsed && (
          <section className="dash-hero-banner">
            <div className="dash-hero-bg-clip">
              <div className="dash-hero-glow" />
              <img src={gedungBps} alt="Gedung BPS" className="dash-hero-building" />
            </div>

            <div className="dash-hero-inner">
              <div className="dash-hero-left anim-fade-up">
                <h1 className="dash-hero-title">PORTAL INTERNAL 3501</h1>

                <p className="dash-hero-desc">
                  <strong>SIJI AE</strong> — Satu pintu untuk seluruh aplikasi E-Office,
                  administrasi, teknis survei, SDM, kehumasan, pelayanan statistik, dan inovasi.
                </p>
                <div className="dash-badges">
                  <span className="dash-badge-accent">Ber-AKHLAK</span>
                  <span className="dash-badge-secondary">#banggamelayanibangsa</span>
                </div>
              </div>

              <div className="dash-hero-right anim-scale-in">
                <div className="dash-floating-card">
                  <div className="dash-summary-head">
                    <h3>Ringkasan E-Office</h3>
                    <span className="dash-source-pill">Portal Aktif</span>
                  </div>
                  <div className="dash-summary-grid">
                    <div className="dash-summary-box">
                      <div className="dash-summary-num">{activeLinks.length}</div>
                      <div className="dash-summary-lbl">Tautan Aktif</div>
                    </div>
                    <div className="dash-summary-box">
                      <div className="dash-summary-num">{catNames.length}</div>
                      <div className="dash-summary-lbl">Kategori</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        <div className={`dash-hero-toggle-wrap ${heroCollapsed ? 'is-collapsed' : ''}`}>
          <button
            type="button"
            className="dash-collapse-icon-btn"
            onClick={() => setHeroCollapsed((v) => !v)}
            title={heroCollapsed ? 'Tampilkan Banner Atas' : 'Sembunyikan Banner Atas'}
            aria-label={heroCollapsed ? 'Tampilkan Banner Atas' : 'Sembunyikan Banner Atas'}
          >
            {heroCollapsed ? (
              <ChevronDown size={18} strokeWidth={2.5} />
            ) : (
              <ChevronUp size={18} strokeWidth={2.5} />
            )}
          </button>
        </div>
      </div>

      {/* MAIN E-OFFICE DIRECTORY */}
      <main className={`dash-main-section ${heroCollapsed ? 'hero-collapsed' : ''}`}>
        <div className="dash-section-top">
          <div>
            <h2 className="dash-section-title">Daftar Aplikasi &amp; E-Office</h2>
            <p className="dash-section-sub">
              Pilih kategori atau cari nama aplikasi untuk membuka layanan secara langsung.
            </p>
          </div>

          <div className="dash-search-wrap">
            <Search size={17} className="dash-search-icon" />
            <input
              type="text"
              className="dash-search-input"
              placeholder="Cari aplikasi, tim, atau deskripsi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Desktop & Tablet: Wrap Category Pills */}
        <div className="dash-cats-wrap" role="tablist" aria-label="Kategori E-Office">
          {['Semua', ...catNames].map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat}
              className={`dash-cat-tab ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => {
                setActiveCategory(cat);
                setMrYear('Semua');
              }}
            >
              <span>{cat}</span>
              <span className="dash-cat-count">{categoryCounts[cat] ?? 0}</span>
            </button>
          ))}
        </div>

        {/* Mobile: Dropdown Kategori */}
        <select
          className="dash-cat-mobile-select"
          aria-label="Pilih kategori E-Office"
          value={activeCategory}
          onChange={(e) => {
            setActiveCategory(e.target.value);
            setMrYear('Semua');
          }}
        >
          {['Semua', ...catNames].map((cat) => (
            <option key={cat} value={cat}>
              {cat} ({categoryCounts[cat] ?? 0})
            </option>
          ))}
        </select>

        {/* Subfilter Tahun untuk Manajemen Risiko */}
        {activeCategory === 'Manajemen Risiko' && availableMrYears.length > 1 && (
          <div className="dash-subfilter-bar">
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.82rem',
                fontWeight: 700,
              }}
            >
              <Calendar size={15} />
              Filter Tahun:
            </span>
            {availableMrYears.map((yr) => (
              <button
                key={yr}
                type="button"
                className={`dash-year-btn ${mrYear === yr ? 'active' : ''}`}
                onClick={() => setMrYear(yr)}
              >
                {yr === 'Semua' ? 'Semua Tahun' : `Tahun ${yr}`}
              </button>
            ))}
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="dash-empty-state">Memuat daftar aplikasi...</div>
        ) : filteredLinks.length === 0 ? (
          <div className="dash-empty-state">
            <FolderKanban size={36} style={{ marginBottom: '0.5rem', opacity: 0.6 }} />
            <p style={{ margin: 0, fontWeight: 600 }}>
              Tidak ada aplikasi ditemukan
              {searchQuery ? ` untuk "${searchQuery}"` : ''}.
            </p>
          </div>
        ) : monitoringGroups ? (
          Object.entries(monitoringGroups).map(([teamName, items]) => (
            <div key={teamName} className="team-group-section">
              <h3 className="team-group-heading">
                <Users size={16} />
                <span>{teamName}</span>
              </h3>
              <div className="dash-apps-grid">
                {items.map((item, idx) => (
                  <AppTile
                    key={`${item.id || idx}-${item.ikon || ''}`}
                    item={item}
                    index={idx}
                    catColorMap={catColorMap}
                  />
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="dash-apps-grid">
            {filteredLinks.map((item, idx) => (
              <AppTile
                key={`${item.id || idx}-${item.ikon || ''}`}
                item={item}
                index={idx}
                catColorMap={catColorMap}
              />
            ))}
          </div>
        )}
      </main>

      <PortalFooter />
    </div>
  );
}
