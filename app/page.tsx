import Link from 'next/link';
import { BrandMark } from './components/BrandMark';
import { Wave } from './components/Wave';
import { Icon } from './components/Icon';

const card: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 14, padding: '18px 20px', borderRadius: 20, textDecoration: 'none', border: '1px solid var(--border)', background: 'var(--input)', color: 'var(--text)', minHeight: 72 };

export default function Home() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}><Wave height={160} /></div>
      <main className="rise" style={{ position: 'relative', width: '100%', maxWidth: 460, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 28, padding: 30, boxShadow: 'var(--shadow)', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <BrandMark size={56} />
          <div>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>Thirteen</h1>
            <p style={{ margin: '2px 0 0', color: 'var(--muted)', fontSize: 15 }}>Cleaning solutions, sales and stock.</p>
          </div>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 12 }} aria-label="Portals">
          <Link href="/salesman" style={card}>
            <span style={{ width: 44, height: 44, borderRadius: 14, background: 'var(--accent-soft)', color: 'var(--accent-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="orders" size={22} /></span>
            <span style={{ flex: 1 }}><b style={{ display: 'block', fontSize: 17 }}>Salesman portal</b><span style={{ color: 'var(--muted)', fontSize: 14 }}>Book orders and collect dues</span></span>
          </Link>
          <Link href="/dashboard" style={card}>
            <span style={{ width: 44, height: 44, borderRadius: 14, background: 'var(--info-soft)', color: 'var(--info)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="dashboard" size={22} /></span>
            <span style={{ flex: 1 }}><b style={{ display: 'block', fontSize: 17 }}>Admin dashboard</b><span style={{ color: 'var(--muted)', fontSize: 14 }}>Sales, stock, expenses and dues</span></span>
          </Link>
        </nav>
      </main>
    </div>
  );
}
