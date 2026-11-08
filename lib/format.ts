// lib/format.ts -- small client-side helpers: money, WhatsApp links, CSV export, image compression

export const money = (n: number | undefined | null) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
export const compact = (n: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export function formatDate(d: string | Date, withTime = false): string {
  const date = new Date(d);
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) });
}

/** Normalises Pakistani numbers (0300..., +92 300..., 92300...) to wa.me format. Returns null if not usable. */
export function normalizePhonePK(raw: string | undefined | null): string | null {
  let digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = '92' + digits.slice(1);
  if (digits.length === 10 && digits.startsWith('3')) digits = '92' + digits;
  return digits.length >= 11 && digits.length <= 15 ? digits : null;
}

export function waLink(phone: string | undefined | null, text: string): string | null {
  const num = normalizePhonePK(phone);
  return num ? `https://wa.me/${num}?text=${encodeURIComponent(text)}` : null;
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    let s = v === null || v === undefined ? '' : String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\r\n');
}

export function downloadCsv(filename: string, rows: Record<string, unknown>[]): boolean {
  if (rows.length === 0) return false;
  const blob = new Blob(['\uFEFF' + toCsv(rows)], { type: 'text/csv;charset=utf-8' }); // BOM so Excel reads UTF-8
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/** Shrinks a photo/screenshot to a small JPEG data URL (phone screenshots are several MB otherwise). */
export function compressImage(file: File, maxDim = 1280, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file.'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) { URL.revokeObjectURL(url); return reject(new Error('Image processing is not supported on this device.')); }
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      let out = canvas.toDataURL('image/jpeg', quality);
      if (out.length > 600_000) out = canvas.toDataURL('image/jpeg', 0.5);
      resolve(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read this image.')); };
    img.src = url;
  });
}

// ── WhatsApp message builders (English with a Roman-Urdu greeting) ──
export function orderSummaryText(o: any): string {
  const lines = (o.items || []).map((i: any) => `• ${i.product?.name ?? 'Item'}${i.product?.size ? ' ' + i.product.size : ''} x ${i.qty} = PKR ${money(Number(i.price) * i.qty)}`);
  const due = Math.max(0, Number(o.total) - Number(o.paid || 0));
  return [
    `Assalam o Alaikum ${o.customerName},`,
    `Your order ${o.orderNo} (${formatDate(o.createdAt)}) from Thirteen:`,
    ...lines,
    o.discount > 0 ? `Discount: PKR ${money(o.discount)}` : '',
    `Total: PKR ${money(o.total)}`,
    `Paid: PKR ${money(o.paid)}`,
    due > 0 ? `Balance due: PKR ${money(due)}` : 'Fully paid. Thank you!',
  ].filter(Boolean).join('\n');
}

export function dueReminderText(customerName: string, dueTotal: number, orderNos: string[]): string {
  return `Assalam o Alaikum ${customerName},\nFriendly reminder: PKR ${money(dueTotal)} is pending${orderNos.length ? ` against ${orderNos.join(', ')}` : ''}. Please clear it at your earliest convenience. Thank you, Thirteen.`;
}
