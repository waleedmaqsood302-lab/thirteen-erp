'use client';
import { useMemo } from 'react';
import { Icon } from '../../components/Icon';
import { money, formatDate, waLink, dueReminderText } from '@/lib/format';

interface BalanceDueTabProps {
  pendingBalanceDueOrders: any[];
  onClearDue: (orderId: string, totalAmount: number) => void;
  cardBg: string;
  borderColor: string;
  textColor: string;
  isMobile: boolean;
}

export default function BalanceDueTab({ pendingBalanceDueOrders, onClearDue, cardBg, borderColor, isMobile }: BalanceDueTabProps) {
  const groups = useMemo(() => {
    const map = new Map<string, { name: string; contact: string; due: number; orders: any[] }>();
    pendingBalanceDueOrders.forEach((o: any) => {
      const key = `${(o.customerName || '').trim().toLowerCase()}|${o.contact || ''}`;
      const g: { name: string; contact: string; due: number; orders: any[] } = map.get(key) || { name: o.customerName, contact: o.contact, due: 0, orders: [] as any[] };
      g.due += Math.max(0, o.total - (o.paid || 0));
      g.orders.push(o);
      map.set(key, g);
    });
    return [...map.values()].sort((a, b) => b.due - a.due);
  }, [pendingBalanceDueOrders]);

  const totalDue = groups.reduce((s, g) => s + g.due, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: isMobile ? 24 : 28, fontWeight: 700 }}>Dues</h2>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 15 }}>{groups.length} customer{groups.length === 1 ? '' : 's'} still owe you.</p>
        </div>
        <div className="display" style={{ fontSize: 28, fontWeight: 700, color: 'var(--warn)' }}><span style={{ fontSize: 14, color: 'var(--muted)', fontWeight: 600, marginRight: 6 }}>Total</span>PKR {money(totalDue)}</div>
      </div>

      {groups.length === 0 ? (
        <div style={{ background: cardBg, border: `1px dashed ${borderColor}`, borderRadius: 24, padding: '48px 20px', textAlign: 'center', color: 'var(--muted)' }}>
          <span style={{ width: 48, height: 48, borderRadius: 16, background: 'var(--ok-soft)', color: 'var(--ok)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={24} /></span>
          <p style={{ margin: '12px 0 0', fontSize: 16 }}>All clear. No pending balances.</p>
        </div>
      ) : groups.map((g) => {
        const link = waLink(g.contact, dueReminderText(g.name, g.due, g.orders.map((o) => o.orderNo)));
        return (
          <section key={g.name + g.contact} className="rise" style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 24, padding: isMobile ? 16 : 22, boxShadow: 'var(--shadow)', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 18 }}>{g.name}</div>
                <div style={{ fontSize: 14, color: 'var(--muted)' }}>{g.contact || 'No phone'} · {g.orders.length} open order{g.orders.length > 1 ? 's' : ''}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="display" style={{ fontSize: 24, fontWeight: 700, color: 'var(--warn)' }}>PKR {money(g.due)}</span>
                {link
                  ? <a href={link} target="_blank" rel="noopener noreferrer" style={{ minHeight: 44, padding: '0 14px', borderRadius: 12, border: `1px solid ${borderColor}`, color: 'var(--ok)', fontWeight: 700, fontSize: 14, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="whatsapp" size={16} />Remind</a>
                  : <span title="Add a valid phone number to this order to send reminders" style={{ fontSize: 13, color: 'var(--muted)' }}>No valid phone</span>}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {g.orders.map((o) => (
                <div key={o.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', background: 'var(--input)', border: `1px solid ${borderColor}`, borderRadius: 14, padding: '10px 14px' }}>
                  <div>
                    <span style={{ fontWeight: 700, color: 'var(--accent-text)' }}>{o.orderNo}</span>
                    <span style={{ color: 'var(--muted)', fontSize: 13 }}> · {formatDate(o.createdAt)} · {o.salesman?.name ?? ''}</span>
                    <div style={{ fontSize: 14 }}>Total {money(o.total)} · Paid <span style={{ color: 'var(--ok)' }}>{money(o.paid)}</span> · Due <b style={{ color: 'var(--warn)' }}>{money(o.total - (o.paid || 0))}</b></div>
                  </div>
                  <button type="button" onClick={() => onClearDue(o.id, o.total)} style={{ minHeight: 44, padding: '0 16px', borderRadius: 12, border: 'none', background: 'var(--accent)', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>Mark paid in full</button>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
