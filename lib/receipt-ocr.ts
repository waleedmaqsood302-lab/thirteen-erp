// lib/receipt-ocr.ts -- browser-only. Tesseract is loaded lazily, only when a receipt is actually scanned.
import { parseReceiptText, type ParsedReceipt } from './receipt-parse';

/** Optional: NEXT_PUBLIC_MERCHANT_ACCOUNT_SUFFIXES="6833,1509" = your own account endings, ignored as "sender". */
function merchantSuffixes(): string[] {
  return (process.env.NEXT_PUBLIC_MERCHANT_ACCOUNT_SUFFIXES || '').split(',').map((s) => s.trim()).filter(Boolean);
}

/** `image` should be the already-compressed data URL (small and fast to read). */
export async function scanReceipt(image: string): Promise<ParsedReceipt> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    const { data } = await worker.recognize(image);
    return parseReceiptText(data.text || '', { ignoreAccounts: merchantSuffixes() });
  } finally {
    await worker.terminate();
  }
}
