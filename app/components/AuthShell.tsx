import { BrandMark } from './BrandMark';
import { Wave } from './Wave';
import { Icon } from './Icon';

interface AuthShellProps {
  title: string;
  subtitle: string;
  badge: string;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, badge, theme, toggleTheme, children }: AuthShellProps) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', position: 'relative', overflow: 'hidden' }}>
      <button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        style={{ position: 'absolute', top: 16, right: 16, minHeight: 44, minWidth: 44, borderRadius: 14, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>

      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <Wave height={140} />
      </div>

      <main className="rise" style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 420, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 28, padding: '30px 28px', boxShadow: 'var(--shadow)', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <BrandMark size={52} />
          <div style={{ minWidth: 0 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-text)', background: 'var(--accent-soft)', padding: '3px 9px', borderRadius: 999 }}>{badge}</span>
            <h1 style={{ fontSize: 24, fontWeight: 700, margin: '6px 0 0', lineHeight: 1.1 }}>{title}</h1>
          </div>
        </div>
        <p style={{ margin: '-6px 0 0', fontSize: 15, color: 'var(--muted)', lineHeight: 1.45 }}>{subtitle}</p>
        {children}
      </main>
    </div>
  );
}
