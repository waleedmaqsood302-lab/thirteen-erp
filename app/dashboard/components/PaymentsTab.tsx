'use client';
import { useMemo, useState } from 'react';
import { Icon, type IconName } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { money, formatDate, downloadCsv } from '@/lib/format';

interface PaymentItem {
  id: string;
  orderNo?: string;
  customerName?: string;
  amount: number;
  method: string;
  txId?: string;
  accountNo?: string;
  createdAt: string;
}

interface PaymentsTabProps {
  totalCashPaid: number;
  totalDigitalWalletPaid: number;
  totalBankPaid: number;
  payments?: PaymentItem[];           // already limited to the selected date range
  duplicateTxIds?: string[];          // TX IDs that appear on more than one payment (all time)
  rangeLabel?: string;
  cardBg: string;
  borderColor: string;
  textColor: string;
  inputBg: string;
  isMobile: boolean;
}

const PAGE_SIZE = 15;

export default function PaymentsTab({ totalCashPaid, totalDigitalWalletPaid, totalBankPaid, payments = [], duplicateTxIds = [], rangeLabel = 'this period', borderColor, inputBg, textColor, isMobile }: PaymentsTabProps) {
  const notify = useToast();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [onlyDuplicates, setOnlyDuplicates] = useState(false);

  const total = totalCashPaid + totalDigitalWalletPaid + totalBankPaid;
  const dupSet = useMemo(() => new Set(duplicateTxIds), [duplicateTxIds]);

  const rows: { label: string; value: number; icon: IconName; tone: string }[] = [
    { label: 'Cash', value: totalCashPaid, icon: 'wallet', tone: 'var(--ok)' },
    { label: 'Digital wallets', value: totalDigitalWalletPaid, icon: 'card', tone: 'var(--accent-text)' },
    { label: 'Bank transfers', value: totalBankPaid, icon: 'book', tone: 'var(--info)' },
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return payments.filter((p) => {
      if (onlyDuplicates && !(p.txId && dupSet.has(p.txId))) return false;
      if (!q) return true;
      return [p.customerName, p.orderNo, p.txId, p.accountNo, p.method].some((v) => (v || '').toLowerCase().includes(q));
    });
  }, [payments, query, onlyDuplicates, dupSet]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const dupCount = payments.filter((p) => p.txId && dupSet.has(p.txId)).length;

  function exportCsv() {
    const data = filtered.map((p) => ({
      'Payment ID': p.id, 'Order No': p.orderNo ?? '', Customer: p.customerName ?? '', 'Amount (PKR)': p.amount, Method: p.method,
      'Transaction ID': p.txId ?? '', 'Account (last digits)': p.accountNo ?? '', 'Repeated TX ID': p.txId && dupSet.has(p.txId) ? 'YES' : '', Date: formatDate(p.createdAt, true),
    }));
    if (!downloadCsv(`payments-${new Date().toISOString().slice(0, 10)}.csv`, data)) notify('There are no payments to export for these filters.', 'info');
  }

  const ghost: React.CSSProperties = { minHeight: 40, padding: '0 14px', borderRadius: 12, border: `1px solid ${borderColor}`, background: inputBg, color: textColor, fontWeight: 600, fontSize: 14, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: isMobile ? 24 : 28, fontWeight: 700 }}>Payments</h2>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 15 }}>Money actually collected, split by how it was paid.</p>
        </div>
        <button type="button" onClick={exportCsv} style={ghost}><Icon name="download" size={16} />Export CSV</button>
      </div>

      <section className="rise" style={{ background: 'var(--surface)', border: `1px solid ${borderColor}`, borderRadius: 24, padding: isMobile ? 18 : 24, boxShadow: 'var(--shadow)' }}>
        <div style={{ fontSize: 14, color: 'var(--muted)', fontWeight: 600 }}>Total collected</div>
        <div className="display" style={{ fontSize: isMobile ? 34 : 44, fontWeight: 700, margin: '4px 0 18px' }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--muted)', marginRight: 8 }}>PKR</span>{money(total)}
        </div>
        <div role="img" aria-label="Share of each payment method" style={{ display: 'flex', height: 12, borderRadius: 8, overflow: 'hidden', background: inputBg, gap: 2 }}>
          {rows.map((r) => r.value > 0 && <div key={r.label} style={{ width: `${(r.value / total) * 100}%`, background: r.tone }} />)}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 14, marginTop: 20 }}>
          {rows.map((r) => (
            <div key={r.label} style={{ background: inputBg, border: `1px solid ${borderColor}`, borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: r.tone, fontWeight: 700 }}><Icon name={r.icon} size={18} />{r.label}</span>
              <span className="display" style={{ fontSize: 24, fontWeight: 700 }}>PKR {money(r.value)}</span>
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>{total > 0 ? Math.round((r.value / total) * 100) : 0}% of collections</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rise" style={{ background: 'var(--surface)', border: `1px solid ${borderColor}`, borderRadius: 24, padding: isMobile ? 16 : 24, boxShadow: 'var(--shadow)', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Transactions <span style={{ color: 'var(--muted)', fontWeight: 500, fontSize: 14 }}>({filtered.length}, {rangeLabel})</span></h3>
          {dupCount > 0 && (
            <button type="button" aria-pressed={onlyDuplicates} onClick={() => { setOnlyDuplicates((v) => !v); setPage(1); }}
              style={{ ...ghost, background: onlyDuplicates ? 'var(--warn-soft)' : inputBg, color: 'var(--warn)', borderColor: 'var(--warn)' }}>
              <Icon name="alert" size={16} />{dupCount} repeated TX ID{dupCount > 1 ? 's' : ''}
            </button>
          )}
        </div>

        <div style={{ position: 'relative' }}>
          <span aria-hidden style={{ position: 'absolute', left: 14, top: 14, color: 'var(--muted)' }}><Icon name="search" size={18} /></span>
          <input type="search" aria-label="Search transactions" placeholder="Search customer, order no, TX ID or account" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            style={{ width: '100%', minHeight: 46, padding: '10px 14px 10px 42px', background: inputBg, border: `1px solid ${borderColor}`, borderRadius: 12, color: textColor, fontSize: 15 }} />
        </div>

        {visible.length === 0 ? (
          <p style={{ color: 'var(--muted)', fontSize: 15, margin: '18px 0', textAlign: 'center' }}>{payments.length === 0 ? `No payments recorded ${rangeLabel}.` : 'No payments match your search.'}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {visible.map((p) => {
              const dup = !!p.txId && dupSet.has(p.txId);
              return (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: '12px 14px', background: inputBg, border: `1px solid ${dup ? 'var(--warn)' : borderColor}`, borderRadius: 14 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{p.customerName || 'Walk-in customer'} <span style={{ color: 'var(--muted)', fontWeight: 500, fontSize: 13 }}>{p.orderNo || ''}</span></div>
                    <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2, wordBreak: 'break-word' }}>
                      {p.method}{p.txId ? ` · TX ${p.txId}` : ''}{p.accountNo ? ` · Acc ••${p.accountNo}` : ''} · {formatDate(p.createdAt, true)}
                    </div>
                    {dup && <div style={{ fontSize: 13, color: 'var(--warn)', fontWeight: 700, marginTop: 4 }}>This TX ID appears on more than one payment. Check for a reused screenshot.</div>}
                  </div>
                  <div className="display" style={{ fontWeight: 700, fontSize: 17, color: 'var(--ok)' }}>+ PKR {money(p.amount)}</div>
                </div>
              );
            })}
          </div>
        )}

        {pages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 14, color: 'var(--muted)' }}>Page {current} of {pages}</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} style={{ ...ghost, opacity: current === 1 ? 0.5 : 1 }}>Previous</button>
              <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} style={{ ...ghost, opacity: current === pages ? 0.5 : 1 }}>Next</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
