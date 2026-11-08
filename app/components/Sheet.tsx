'use client';
import { useEffect } from 'react';
import { Icon } from './Icon';

/** Modal that becomes a bottom sheet on phones. Closes on Esc / backdrop click. */
export function Sheet({ open, onClose, title, children, maxWidth = 560 }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; maxWidth?: number }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{ position: 'fixed', inset: 0, zIndex: 9000, background: 'var(--overlay)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div role="dialog" aria-modal="true" aria-label={title}
        style={{ width: '100%', maxWidth, maxHeight: '88vh', display: 'flex', flexDirection: 'column', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '24px 24px 0 0', boxShadow: 'var(--shadow)', animation: 'sheetIn .22s ease-out', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px 10px' }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close" style={{ minHeight: 40, minWidth: 40, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--input)', color: 'var(--text)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="close" /></button>
        </div>
        <div style={{ overflowY: 'auto', padding: '4px 18px 18px' }}>{children}</div>
      </div>
    </div>
  );
}
