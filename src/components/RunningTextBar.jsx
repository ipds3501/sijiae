import { useState } from 'react';
import { ChevronDown, ChevronUp, Megaphone } from 'lucide-react';
import { usePortalData } from '../context/PortalDataContext';

const RT_STORAGE_KEY = 'sijiae_rt_collapsed';

export default function RunningTextBar() {
  const { runningTexts } = usePortalData();
  const [collapsed, setCollapsed] = useState(() => sessionStorage.getItem(RT_STORAGE_KEY) === '1');
  const activeItems = (runningTexts || []).filter((item) => item.is_active !== false);

  if (activeItems.length === 0) return null;

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      sessionStorage.setItem(RT_STORAGE_KEY, next ? '1' : '0');
      return next;
    });
  };

  if (collapsed) {
    return (
      <div className="running-text-bar is-collapsed" role="region" aria-label="Pengumuman tersembunyi">
        <button
          type="button"
          className="running-text-toggle-btn"
          onClick={toggleCollapsed}
          title="Tampilkan Running Text"
          aria-label="Tampilkan Running Text"
        >
          <Megaphone size={12} strokeWidth={2.4} />
          <ChevronDown size={13} strokeWidth={2.5} />
        </button>
      </div>
    );
  }

  // Duplicate list for seamless infinite loop
  const looped = [...activeItems, ...activeItems];

  return (
    <div className="running-text-bar" role="region" aria-label="Pengumuman berjalan">
      <div className="running-text-inner">
        <div className="running-text-label">
          <Megaphone size={13} strokeWidth={2.5} />
          <span>INFO</span>
        </div>

        <div className="marquee-viewport">
          <div className="marquee-track">
            {looped.map((item, idx) => {
              const inner = (
                <>
                  <span className="marquee-badge">{item.badge || 'INFO'}</span>
                  <span>{item.content}</span>
                </>
              );
              return item.link_url ? (
                <a
                  key={`${item.id}-${idx}`}
                  href={item.link_url}
                  target="_blank"
                  rel="noreferrer"
                  className="marquee-item"
                >
                  {inner}
                </a>
              ) : (
                <span key={`${item.id}-${idx}`} className="marquee-item">
                  {inner}
                </span>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className="running-text-toggle-btn"
          onClick={toggleCollapsed}
          title="Sembunyikan Running Text"
          aria-label="Sembunyikan Running Text"
        >
          <ChevronUp size={14} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
