import { Sun, Moon, Flame, Waves } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const ICONS = {
  light: Sun,
  dark: Moon,
  terracotta: Flame,
  ocean: Waves,
};

export default function ThemeSwitcher() {
  const { theme, setTheme, themes } = useTheme();

  return (
    <div className="theme-switcher" role="group" aria-label="Pilih tema warna">
      {themes.map((t) => {
        const Icon = ICONS[t.id] || Sun;
        const active = theme === t.id;
        return (
          <button
            key={t.id}
            type="button"
            className={`theme-btn ${active ? 'active' : ''}`}
            onClick={() => setTheme(t.id)}
            title={`Tema ${t.label}`}
            aria-label={`Tema ${t.label}`}
            aria-pressed={active}
          >
            <Icon size={15} strokeWidth={2.2} />
          </button>
        );
      })}
    </div>
  );
}
