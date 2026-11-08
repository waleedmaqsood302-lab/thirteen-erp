'use client';
import { useMemo } from 'react';
import { Wave } from '../../components/Wave';
import { Icon } from '../../components/Icon';
import { money, waLink, dueReminderText } from '@/lib/format';

interface SalesmanAnalyticsTabProps {
  myTotalSales: number;
  myTotalDues: number;
  totalOrdersCount: number;
  pendingDuesCount: number;
  orders?: any[];
  cardBg: string;
  borderColor: string;
  textColor: string;
  inputBg: string;
  isMobile: boolean;
}

export default function SalesmanAnalyticsTab({ myTotalSales, myTotalDues, totalOrdersCount, pendingDuesCount, orders = [], cardBg, borderColor, inputBg, isMobile }: SalesmanAnalyticsTabProps) {
  const { today, month, owing } = useMemo(() => {
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    let t = 0, m = 0;
    const byCustomer = new Map<string, { name: string; contact: string; due: number; orders: string[] }>();
    orders.filter((o) => o.status !== 'CANCELLED').forEach((o) => {
      const ts = new Date(o.createdAt).getTime();
      if (ts >= startToday) t += o.total;
      if (ts >= startMonth) m += o.total;
      const due = o.total - (o.paid || 0);
      if (due > 0) {
        const key = (o.customerName || '').trim().toLowerCase();
        const cur: { name: string; contact: string; due: number; orders: string[] } = byCustomer.get(key) || { name: o.customerName, contact: o.contact, due: 0, orders: [] as string[] };
        cur.due += due; cur.orders.push(o.orderNo);
        byCustomer.set(key, cur);
      }
    });
    return { today: t, month: m, owing: [...byCustomer.values()].sort((a, b) => b.due - a.due).slice(0, 5) };
  }, [orders]);

  const tile: React.CSSProperties = { background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 22, padding: 18, boxShadow: 'var(--shadow)', display: 'flex', flexDirection: 'column', gap: 6 };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section className="rise" style={{ position: 'relative', overflow: 'hidden', borderRadius: 26, padding: isMobile ? 20 : 26, background: 'var(--accent-grad)', color: '#fff', minHeight: 170, boxShadow: 'var(--shadow)' }}>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 600, opacity: .92 }}>Sold today</div>
          <div className="display" style={{ fontSize: isMobile ? 38 : 46, fontWeight: 700, margin: '8px 0 10px', lineHeight: 1.05 }}>
            <span style={{ fontSize: 16, opacity: .85, marginRight: 8, fontWeight: 600 }}>PKR</span>{money(today)}
          </div>
          <div style={{ fontSize: 14, opacity: .95 }}>This month: <b>PKR {money(month)}</b></div>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}><Wave height={90} fill="rgba(255,255,255,.14)" /></div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 14 }}>
        <div style={tile}>
          <span style={{ fontSize: 14, color: 'var(--muted)', fontWeight: 600 }}>All-time sales</span>
          <span className="display" style={{ fontSize: 22, fontWeight: 700, color: 'var(--ok)' }}>PKR {money(myTotalSales)}</span>
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>{totalOrdersCount} orders</span>
        </div>
        <div style={tile}>
          <span style={{ fontSize: 14, color: 'var(--muted)', fontWeight: 600 }}>Still to collect</span>
          <span className="display" style={{ fontSize: 22, fontWeight: 700, color: 'var(--warn)' }}>PKR {money(myTotalDues)}</span>
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>{pendingDuesCount} open orders</span>
        </div>
      </div>

      <section style={{ ...tile, gap: 12 }}>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Who owes you most</h3>
        {owing.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: 15 }}>Nobody owes you anything. Nice work.</p>
        ) : owing.map((c) => {
          const link = waLink(c.contact, dueReminderText(c.name, c.due, c.orders));
          return (
            <div key={c.name} style={{ display: 'flex', alignItems: 'center', gap: 10, background: inputBg, border: `1px solid ${borderColor}`, borderRadius: 16, padding: '10px 14px' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
                <div style={{ fontSize: 13, color: 'var(--muted)' }}>{c.orders.length} order{c.orders.length > 1 ? 's' : ''}</div>
              </div>
              <div className="display" style={{ fontWeight: 700, color: 'var(--warn)' }}>PKR {money(c.due)}</div>
              {link && <a href={link} target="_blank" rel="noopener noreferrer" aria-label={`Remind ${c.name} on WhatsApp`} style={{ minHeight: 44, minWidth: 44, borderRadius: 12, border: `1px solid ${borderColor}`, color: 'var(--ok)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="whatsapp" size={18} /></a>}
            </div>
          );
        })}
      </section>
    </div>
  );
}
