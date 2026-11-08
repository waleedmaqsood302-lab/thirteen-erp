'use client';
import { useState } from 'react';
import { compressImage, money } from '@/lib/format';
import { scanReceipt } from '@/lib/receipt-ocr';
import type { ParsedReceipt } from '@/lib/receipt-parse';
import { Icon } from './Icon';

interface ReceiptFieldProps {
  receipt: string | undefined;                 // newly chosen (compressed) image, if any
  onReceipt: (v: string | undefined) => void;
  txId: string;
  onTxId: (v: string) => void;
  accountNo: string;
  onAccountNo: (v: string) => void;
  /** amount this payment should be; used only to WARN when the receipt shows a different figure */
  expectedAmount?: number;
  /** order already has a stored image */
  hasExisting?: boolean;
  onViewExisting?: () => void;
  removeExisting?: boolean;
  onRemoveExisting?: (v: boolean) => void;
  label?: string;
  hint?: string;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
  borderColor: string;
  inputBg: string;
  textColor: string;
}

type ScanState = { status: 'idle' } | { status: 'scanning' } | { status: 'done'; parsed: ParsedReceipt } | { status: 'failed' };

/** Screenshot picker with local OCR. OCR only SUGGESTS values: it never changes an amount on its own. */
export function ReceiptField(p: ReceiptFieldProps) {
  const [scan, setScan] = useState<ScanState>({ status: 'idle' });
  const field: React.CSSProperties = { width: '100%', minHeight: 46, padding: '10px 14px', backgroundColor: p.inputBg, border: `1px solid ${p.borderColor}`, borderRadius: 12, color: p.textColor, fontSize: 15 };
  const label: React.CSSProperties = { display: 'block', fontSize: 14, color: 'var(--muted)', fontWeight: 600, marginBottom: 6 };
  const ghost: React.CSSProperties = { minHeight: 40, padding: '0 14px', borderRadius: 12, border: `1px solid ${p.borderColor}`, background: p.inputBg, color: p.textColor, fontWeight: 600, fontSize: 14, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 };

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    let compressed: string;
    try {
      compressed = await compressImage(file);
    } catch (err: any) {
      p.notify('Error: ' + err.message, 'error');
      return;
    }
    p.onReceipt(compressed);
    p.onRemoveExisting?.(false);
    setScan({ status: 'scanning' });
    try {
      const parsed = await scanReceipt(compressed);
      setScan({ status: 'done', parsed });
      // Fill only EMPTY boxes automatically; anything already typed is left for the user to decide.
      if (parsed.txId && !p.txId) p.onTxId(parsed.txId);
      if (parsed.accountNo && !p.accountNo) p.onAccountNo(parsed.accountNo);
    } catch {
      setScan({ status: 'failed' });
    }
  }

  const parsed = scan.status === 'done' ? scan.parsed : null;
  const foundAny = !!parsed && (parsed.txId || parsed.accountNo || parsed.amount);
  const differs = !!parsed && ((parsed.txId && parsed.txId !== p.txId) || (parsed.accountNo && parsed.accountNo !== p.accountNo));
  const mismatch = !!parsed?.amount && p.expectedAmount !== undefined && p.expectedAmount > 0 && Math.abs(parsed.amount - p.expectedAmount) > 0.5;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <label style={label} htmlFor="rf-file">{p.label ?? 'Payment screenshot'}</label>
        {p.hasExisting && !p.removeExisting && !p.receipt && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
            {p.onViewExisting && <button type="button" onClick={p.onViewExisting} style={ghost}><Icon name="image" size={16} />View current</button>}
            {p.onRemoveExisting && <button type="button" onClick={() => p.onRemoveExisting?.(true)} style={{ ...ghost, color: 'var(--danger)' }}>Remove</button>}
          </div>
        )}
        {p.removeExisting && <p style={{ margin: '0 0 8px', fontSize: 14, color: 'var(--danger)' }}>The current screenshot will be removed when you save.</p>}
        <input id="rf-file" type="file" accept="image/*" onChange={onFile} style={{ ...field, padding: 8, fontSize: 14 }} />
        {p.hint && <span style={{ display: 'block', fontSize: 13, color: 'var(--muted)', marginTop: 6 }}>{p.hint}</span>}

        {p.receipt && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.receipt} alt="Chosen screenshot" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 10, border: `1px solid ${p.borderColor}` }} />
            <span style={{ fontSize: 14, color: 'var(--ok)', flex: 1 }}>Screenshot ready (resized to save space)</span>
            <button type="button" onClick={() => { p.onReceipt(undefined); setScan({ status: 'idle' }); }} style={ghost}>Clear</button>
          </div>
        )}

        {scan.status === 'scanning' && <p role="status" style={{ margin: '8px 0 0', fontSize: 14, color: 'var(--info)', display: 'flex', alignItems: 'center', gap: 8 }}><span className="spinner" />Reading the screenshot on your device… (first scan downloads the reader, so it can take a few seconds)</p>}
        {scan.status === 'failed' && <p role="status" style={{ margin: '8px 0 0', fontSize: 14, color: 'var(--warn)' }}>Could not read this screenshot automatically. Please type the details below.</p>}
        {scan.status === 'done' && !foundAny && <p role="status" style={{ margin: '8px 0 0', fontSize: 14, color: 'var(--warn)' }}>Nothing could be read with confidence. Please type the details below.</p>}

        {foundAny && (
          <div role="status" style={{ marginTop: 8, padding: '10px 12px', borderRadius: 12, background: 'var(--info-soft)', color: 'var(--text)', fontSize: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span><b>Read from the screenshot:</b> {parsed!.txId ? `TX ${parsed!.txId}` : 'no TX ID'} · {parsed!.accountNo ? `Acc ••${parsed!.accountNo}` : 'no account'}{parsed!.amount ? ` · PKR ${money(parsed!.amount)}` : ''}. Please check it matches.</span>
            {differs && <button type="button" onClick={() => { if (parsed!.txId) p.onTxId(parsed!.txId); if (parsed!.accountNo) p.onAccountNo(parsed!.accountNo); }} style={{ ...ghost, alignSelf: 'flex-start', minHeight: 36 }}>Use these values</button>}
          </div>
        )}
        {mismatch && (
          <p role="alert" style={{ margin: '8px 0 0', padding: '10px 12px', borderRadius: 12, background: 'var(--warn-soft)', color: 'var(--warn)', fontSize: 14, fontWeight: 600 }}>
            The screenshot seems to show PKR {money(parsed!.amount)}, but this payment is PKR {money(p.expectedAmount)}. Double-check before saving.
          </p>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div>
          <label style={label} htmlFor="rf-tx">Transaction ID</label>
          <input id="rf-tx" value={p.txId} onChange={(e) => p.onTxId(e.target.value)} placeholder="Optional" autoComplete="off" style={field} />
        </div>
        <div>
          <label style={label} htmlFor="rf-acc">Sender account</label>
          <input id="rf-acc" value={p.accountNo} onChange={(e) => p.onAccountNo(e.target.value)} placeholder="Last 4 digits" autoComplete="off" style={field} />
        </div>
      </div>
    </div>
  );
}
