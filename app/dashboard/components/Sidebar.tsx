'use client';
import { useState } from 'react';
import { Icon, type IconName } from '../../components/Icon';
import { BrandMark } from '../../components/BrandMark';
import { Sheet } from '../../components/Sheet';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  handleAdminLogout: () => void;
  badges?: Record<string, number>;
  onOpenSearch: () => void;
  sidebarBg: string;
  borderColor: string;
  textColor: string;
  inputBg: string;
  isMobile: boolean;
  // kept for backwards compatibility with older callers
  ordersCount?: number;
}

type NavItem = { id: string; label: string; icon: IconName; tone?: 'warn' | 'danger' };

const GROUPS: { title: string; items: NavItem[] }[] = [
  { title: 'Business', items: [
    { id: 'dashboard', label: 'Overview', icon: 'dashboard' },
    { id: 'live_orders', label: 'Orders', icon: 'orders' },
    { id: 'inventory', label: 'Inventory', icon: 'box', tone: 'danger' },
  ] },
  { title: 'Money', items: [
    { id: 'balance_due', label: 'Dues', icon: 'clock', tone: 'warn' },
    { id: 'payments', label: 'Payments', icon: 'card' },
    { id: 'expenses', label: 'Expenses', icon: 'wallet' },
    { id: 'product_analytics', label: 'Profitability', icon: 'flask' },
  ] },
  { title: 'People', items: [
    { id: 'salesmen', label: 'Salesmen', icon: 'users' },
    { id: 'customer_ledger', label: 'Customers', icon: 'book' },
  ] },
];

const MOBILE_MAIN: NavItem[] = [GROUPS[0].items[0], GROUPS[0].items[1], GROUPS[0].items[2], GROUPS[1].items[0]];
const MOBILE_MORE: NavItem[] = [GROUPS[1].items[1], GROUPS[1].items[2], GROUPS[1].items[3], GROUPS[2].items[0], GROUPS[2].items[1]];

function Badge({ n, tone }: { n: number; tone?: 'warn' | 'danger' }) {
  if (!n) return null;
  const bg = tone === 'danger' ? 'var(--danger-fill)' : tone === 'warn' ? 'var(--warn-fill)' : 'var(--accent)';
  return <span style={{ minWidth: 20, height: 20, padding: '0 6px', borderRadius: 10, background: bg, color: '#fff', fontSize: 12, fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{n > 99 ? '99+' : n}</span>;
}

export default function Sidebar({ activeTab, setActiveTab, theme, toggleTheme, handleAdminLogout, badges = {}, onOpenSearch, sidebarBg, borderColor, textColor, inputBg, isMobile }: SidebarProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const iconBtn: React.CSSProperties = { minHeight: 44, minWidth: 44, borderRadius: 14, border: `1px solid ${borderColor}`, background: inputBg, color: textColor, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' };

  if (isMobile) {
    const moreActive = MOBILE_MORE.some((i) => i.id === activeTab);
    const moreBadge = MOBILE_MORE.reduce((s, i) => s + (badges[i.id] || 0), 0);
    return (
      <>
        <header style={{ position: 'sticky', top: 0, zIndex: 40, background: sidebarBg, borderBottom: `1px solid ${borderColor}`, padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BrandMark size={36} />
            <div style={{ lineHeight: 1.15 }}>
              <div className="display" style={{ fontWeight: 700, fontSize: 17 }}>Thirteen</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Admin</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={onOpenSearch} aria-label="Search" style={iconBtn}><Icon name="search" /></button>
            <button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} style={iconBtn}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /></button>
            <button type="button" onClick={handleAdminLogout} aria-label="Log out" style={{ ...iconBtn, background: 'var(--danger-soft)', color: 'var(--danger)', borderColor: 'var(--danger-border)' }}><Icon name="logout" /></button>
          </div>
        </header>

        <nav aria-label="Sections" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 40, display: 'flex', background: sidebarBg, borderTop: `1px solid ${borderColor}`, padding: '6px 6px calc(6px + env(safe-area-inset-bottom))' }}>
          {MOBILE_MAIN.map((item) => {
            const active = activeTab === item.id;
            return (
              <button key={item.id} type="button" aria-current={active ? 'page' : undefined} onClick={() => setActiveTab(item.id)}
                style={{ flex: 1, minHeight: 54, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, border: 'none', borderRadius: 14, cursor: 'pointer', fontSize: 12, fontWeight: 700, background: active ? 'var(--accent-soft)' : 'transparent', color: active ? 'var(--accent-text)' : 'var(--muted)' }}>
                <Icon name={item.icon} size={20} />
                <span>{item.label}</span>
                {!!badges[item.id] && <span style={{ position: 'absolute', top: 4, left: 'calc(50% + 6px)' }}><Badge n={badges[item.id]} tone={item.tone} /></span>}
              </button>
            );
          })}
          <button type="button" onClick={() => setMoreOpen(true)} aria-haspopup="dialog"
            style={{ flex: 1, minHeight: 54, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, border: 'none', borderRadius: 14, cursor: 'pointer', fontSize: 12, fontWeight: 700, background: moreActive ? 'var(--accent-soft)' : 'transparent', color: moreActive ? 'var(--accent-text)' : 'var(--muted)' }}>
            <Icon name="more" size={20} /><span>More</span>
            {!!moreBadge && <span style={{ position: 'absolute', top: 4, left: 'calc(50% + 6px)' }}><Badge n={moreBadge} tone="warn" /></span>}
          </button>
        </nav>

        <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="More">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {MOBILE_MORE.map((item) => (
              <button key={item.id} type="button" onClick={() => { setActiveTab(item.id); setMoreOpen(false); }}
                style={{ minHeight: 76, borderRadius: 18, border: `1px solid ${activeTab === item.id ? 'var(--accent-border)' : borderColor}`, background: activeTab === item.id ? 'var(--accent-soft)' : inputBg, color: activeTab === item.id ? 'var(--accent-text)' : textColor, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center', gap: 8, padding: '0 16px', cursor: 'pointer', fontWeight: 700, fontSize: 15 }}>
                <Icon name={item.icon} size={22} />{item.label}
              </button>
            ))}
          </div>
        </Sheet>
      </>
    );
  }

  return (
    <aside style={{ width: 264, flex: '0 0 264px', position: 'sticky', top: 0, height: '100vh', background: sidebarBg, borderRight: `1px solid ${borderColor}`, padding: '20px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflowY: 'auto' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 6px' }}>
          <BrandMark size={42} />
          <div style={{ lineHeight: 1.15 }}>
            <div className="display" style={{ fontWeight: 700, fontSize: 20 }}>Thirteen</div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>Admin panel</div>
          </div>
        </div>

        <button type="button" onClick={onOpenSearch}
          style={{ minHeight: 44, borderRadius: 14, border: `1px solid ${borderColor}`, background: inputBg, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px', cursor: 'pointer', fontSize: 14, textAlign: 'left' }}>
          <Icon name="search" /><span style={{ flex: 1 }}>Search or jump to…</span>
          <kbd style={{ fontSize: 12, padding: '2px 7px', borderRadius: 8, border: `1px solid ${borderColor}`, color: 'var(--muted)', fontFamily: 'inherit' }}>Ctrl K</kbd>
        </button>

        <nav aria-label="Sections" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {GROUPS.map((g) => (
            <div key={g.title} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)', padding: '0 12px 4px' }}>{g.title}</div>
              {g.items.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button key={item.id} type="button" aria-current={active ? 'page' : undefined} onClick={() => setActiveTab(item.id)}
                    style={{ position: 'relative', minHeight: 44, display: 'flex', alignItems: 'center', gap: 12, padding: '0 12px', borderRadius: 12, border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: 15, fontWeight: active ? 700 : 600, background: active ? 'var(--accent-soft)' : 'transparent', color: active ? 'var(--accent-text)' : textColor }}>
                    {active && <span aria-hidden style={{ position: 'absolute', left: -14, top: 10, bottom: 10, width: 4, borderRadius: '0 4px 4px 0', background: 'var(--accent-text)' }} />}
                    <Icon name={item.icon} />
                    <span style={{ flex: 1 }}>{item.label}</span>
                    <Badge n={badges[item.id] || 0} tone={item.tone} />
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div style={{ display: 'flex', gap: 8, borderTop: `1px solid ${borderColor}`, paddingTop: 16, marginTop: 16 }}>
        <button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} style={{ ...iconBtn, flex: 1, gap: 8, fontWeight: 600, fontSize: 14 }}>
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} />{theme === 'dark' ? 'Light' : 'Dark'}
        </button>
        <button type="button" onClick={handleAdminLogout} aria-label="Log out" style={{ ...iconBtn, flex: 1, gap: 8, fontWeight: 600, fontSize: 14, background: 'var(--danger-soft)', color: 'var(--danger)', borderColor: 'var(--danger-border)' }}>
          <Icon name="logout" />Log out
        </button>
      </div>
    </aside>
  );
}
