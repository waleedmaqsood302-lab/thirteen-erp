'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, type IconName } from './Icon';

export interface PaletteItem {
  id: string;
  label: string;
  hint?: string;
  icon: IconName;
  group: string;
  run: () => void;
}

/** Ctrl/Cmd+K quick jump: tabs, quick actions and order search. */
export function CommandPalette({ open, onClose, items }: { open: boolean; onClose: () => void; items: PaletteItem[] }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = needle ? items.filter((i) => (i.label + ' ' + (i.hint || '') + ' ' + i.group).toLowerCase().includes(needle)) : items;
    return list.slice(0, 30);
  }, [q, items]);

  useEffect(() => { setActive(0); }, [q, open]);
  useEffect(() => { if (open) { setQ(''); setTimeout(() => inputRef.current?.focus(), 20); } }, [open]);

  if (!open) return null;

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); const it = results[active]; if (it) { onClose(); it.run(); } }
    else if (e.key === 'Escape') { onClose(); }
  }

  return (
    <div onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{ position: 'fixed', inset: 0, zIndex: 9500, background: 'var(--overlay)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '10vh 14px 0' }}>
      <div role="dialog" aria-modal="true" aria-label="Search and quick actions" onKeyDown={onKeyDown}
        style={{ width: '100%', maxWidth: 560, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 22, boxShadow: 'var(--shadow)', overflow: 'hidden', animation: 'fadeIn .15s ease-out' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderBottom: '1px solid var(--border)', color: 'var(--muted)' }}>
          <Icon name="search" />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search orders, customers, or jump to a section…" aria-label="Search"
            style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: 'var(--text)', fontSize: 16, minHeight: 32 }} />
        </div>
        <div role="listbox" style={{ maxHeight: '52vh', overflowY: 'auto', padding: 8 }}>
          {results.length === 0 && <div style={{ padding: '28px 12px', textAlign: 'center', color: 'var(--muted)', fontSize: 15 }}>Nothing found for “{q}”.</div>}
          {results.map((it, i) => (
            <button key={it.id} type="button" role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)} onClick={() => { onClose(); it.run(); }}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, minHeight: 48, padding: '0 12px', borderRadius: 12, border: 'none', cursor: 'pointer', textAlign: 'left', background: i === active ? 'var(--accent-soft)' : 'transparent', color: i === active ? 'var(--accent-text)' : 'var(--text)', fontSize: 15, fontWeight: 600 }}>
              <Icon name={it.icon} />
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.label}{it.hint && <span style={{ color: 'var(--muted)', fontWeight: 500 }}> · {it.hint}</span>}</span>
              <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 500 }}>{it.group}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
