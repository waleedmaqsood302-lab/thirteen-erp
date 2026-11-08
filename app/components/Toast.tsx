'use client';
import { createContext, useCallback, useContext, useRef, useState } from 'react';

export type ToastType = 'success' | 'error' | 'info';
interface ToastItem { id: number; message: string; type: ToastType }
type NotifyFn = (message: string, type?: ToastType) => void;

const ToastContext = createContext<NotifyFn>(() => {});

/** Fallback for legacy call sites that only pass a string. Prefer passing an explicit type. */
function inferType(message: string): ToastType {
  return /\b(error|failed|cannot|can't|invalid|insufficient|unauthori[sz]ed|too many|not found|required|denied|disabled|expired)\b/i.test(message)
    ? 'error'
    : 'success';
}

const STYLES: Record<ToastType, { bar: string; icon: string; label: string }> = {
  success: { bar: '#10b981', icon: '✓', label: 'Success' },
  error: { bar: '#ef4444', icon: '!', label: 'Error' },
  info: { bar: '#6366f1', icon: 'i', label: 'Info' },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const notify = useCallback<NotifyFn>((message, type) => {
    const id = nextId.current++;
    const finalType = type ?? inferType(message);
    setToasts((t) => [...t.slice(-3), { id, message, type: finalType }]);
    setTimeout(() => dismiss(id), finalType === 'error' ? 7000 : 4000);
  }, [dismiss]);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div
        aria-live="polite"
        style={{
          position: 'fixed', zIndex: 10000, left: 0, right: 0, bottom: 'calc(16px + env(safe-area-inset-bottom))',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '0 12px', pointerEvents: 'none',
        }}
      >
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onClose={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, onClose }: { toast: ToastItem; onClose: () => void }) {
  const s = STYLES[toast.type];
  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      style={{
        pointerEvents: 'auto', width: '100%', maxWidth: '440px', display: 'flex', alignItems: 'flex-start', gap: '12px',
        padding: '12px 14px', borderRadius: '14px', background: 'var(--surface)', color: 'var(--text)',
        border: '1px solid var(--border)', borderLeft: `4px solid ${s.bar}`, boxShadow: 'var(--shadow)',
        animation: 'toastIn .22s ease-out',
      }}
    >
      <span
        aria-hidden
        style={{
          flex: '0 0 auto', width: '22px', height: '22px', borderRadius: '50%', background: s.bar, color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: 800, marginTop: '1px',
        }}
      >
        {s.icon}
      </span>
      <div style={{ flex: 1, fontSize: '14px', lineHeight: 1.4, wordBreak: 'break-word' }}>
        <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{s.label}: </span>
        {toast.message}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        style={{ flex: '0 0 auto', background: 'transparent', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: '16px', lineHeight: 1, padding: '2px 4px' }}
      >
        ✕
      </button>
    </div>
  );
}

/** const notify = useToast(); notify('Saved', 'success') */
export function useToast(): NotifyFn {
  return useContext(ToastContext);
}
