'use client';
import { useMemo, useState } from 'react';
import { Sheet } from '../../components/Sheet';
import { Icon } from '../../components/Icon';
import { money } from '@/lib/format';

interface ProductPickerProps {
  products: any[];
  value: string;
  onChange: (id: string) => void;
  /** product ids already in the cart (shown as "in cart" hint) */
  takenIds?: string[];
  borderColor: string;
  inputBg: string;
  cardBg: string;
  textColor: string;
}

/** Searchable product chooser (bottom sheet on phones). Replaces the long <select>. */
export function ProductPicker({ products, value, onChange, takenIds = [], borderColor, inputBg, cardBg, textColor }: ProductPickerProps) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const selected = products.find((p) => p.id === value);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products.filter((p) => !needle || `${p.name} ${p.size} ${p.category ?? ''}`.toLowerCase().includes(needle));
  }, [products, q]);

  return (
    <>
      <button type="button" onClick={() => { setQ(''); setOpen(true); }} aria-haspopup="dialog"
        style={{ width: '100%', minHeight: 48, padding: '8px 12px', borderRadius: 12, border: `1px solid ${borderColor}`, background: cardBg, color: textColor, textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, fontSize: 15 }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          {selected ? (
            <>
              <span style={{ fontWeight: 700, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selected.name}</span>
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>{selected.size} · PKR {money(selected.price)}</span>
            </>
          ) : <span style={{ color: 'var(--muted)' }}>Choose a product…</span>}
        </span>
        <Icon name="search" size={18} />
      </button>
      {/* keeps native "required" validation working */}
      <input tabIndex={-1} aria-hidden required value={value} onChange={() => {}} style={{ position: 'absolute', opacity: 0, height: 0, width: 0, pointerEvents: 'none' }} />

      <Sheet open={open} onClose={() => setOpen(false)} title="Choose a product" maxWidth={520}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ position: 'relative' }}>
            <span aria-hidden style={{ position: 'absolute', left: 14, top: 15, color: 'var(--muted)' }}><Icon name="search" size={18} /></span>
            <input autoFocus type="search" aria-label="Search products" placeholder="Search by name or size" value={q} onChange={(e) => setQ(e.target.value)}
              style={{ width: '100%', minHeight: 48, padding: '10px 14px 10px 42px', borderRadius: 12, border: `1px solid ${borderColor}`, background: inputBg, color: textColor, fontSize: 16 }} />
          </div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {list.length === 0 && <li style={{ textAlign: 'center', color: 'var(--muted)', padding: '24px 0' }}>No product matches “{q}”.</li>}
            {list.map((p) => {
              const out = p.stock <= 0;
              const low = !out && p.stock <= (p.minStock ?? 5);
              const active = p.id === value;
              return (
                <li key={p.id}>
                  <button type="button" disabled={out} onClick={() => { onChange(p.id); setOpen(false); }}
                    style={{ width: '100%', minHeight: 62, padding: '10px 14px', borderRadius: 16, textAlign: 'left', cursor: out ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 12, color: textColor, opacity: out ? 0.5 : 1,
                      border: `1px solid ${active ? 'var(--accent-border)' : borderColor}`, background: active ? 'var(--accent-soft)' : inputBg }}>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontWeight: 700, fontSize: 15 }}>{p.name}</span>
                      <span style={{ fontSize: 13, color: 'var(--muted)' }}>{p.size}{takenIds.includes(p.id) && p.id !== value ? ' · already in cart' : ''}</span>
                    </span>
                    <span style={{ textAlign: 'right' }}>
                      <span className="display" style={{ display: 'block', fontWeight: 700, fontSize: 16 }}>PKR {money(p.price)}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: out ? 'var(--danger-soft)' : low ? 'var(--warn-soft)' : 'var(--ok-soft)', color: out ? 'var(--danger)' : low ? 'var(--warn)' : 'var(--ok)' }}>
                        {out ? 'Out of stock' : `${p.stock} in stock`}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </Sheet>
    </>
  );
}

export function Stepper({ value, max, onChange, borderColor, inputBg, textColor }: { value: number; max?: number; onChange: (n: number) => void; borderColor: string; inputBg: string; textColor: string }) {
  const clamp = (n: number) => Math.max(1, Math.min(n, max && max > 0 ? max : 99999));
  const btn: React.CSSProperties = { width: 40, minHeight: 48, border: 'none', background: 'transparent', color: textColor, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' };
  return (
    <div style={{ display: 'flex', alignItems: 'center', border: `1px solid ${borderColor}`, borderRadius: 12, background: inputBg, overflow: 'hidden' }}>
      <button type="button" aria-label="Decrease quantity" onClick={() => onChange(clamp(value - 1))} style={btn}><Icon name="minus" size={16} /></button>
      <input aria-label="Quantity" type="number" inputMode="numeric" min={1} max={max} value={value}
        onChange={(e) => onChange(clamp(Math.floor(Number(e.target.value)) || 1))}
        style={{ width: 44, minHeight: 48, border: 'none', background: 'transparent', color: textColor, textAlign: 'center', fontWeight: 700, fontSize: 16, padding: 0 }} />
      <button type="button" aria-label="Increase quantity" onClick={() => onChange(clamp(value + 1))} style={btn}><Icon name="plus" size={16} /></button>
    </div>
  );
}
