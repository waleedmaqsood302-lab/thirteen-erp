// lib/receipt-parse.ts
// Pure text parser for payment-receipt OCR output (universal & dual-bank safe for Pakistan)

export interface ParsedReceipt {
  txId: string;
  accountNo: string; // last 4 digits of the SENDER account / mobile number, or ''
  amount: number | null;
}

const TX_LABEL = /(?:stan|reference\s*number\s*\(stan\)|transaction\s*(?:id|no\.?|number)|trx\s*(?:id|no\.?)?|txn\s*(?:id|no\.?)?|tx\s*id|tid|rrn|reference\s*(?:no\.?|number|id)?|ref\s*(?:no\.?|#)?|ref#)/i;
const SENDER_LABEL = /\b(?:from|sender|sent\s*by|paid\s*by|debit(?:ed)?)\b/i;
const GENERIC_ACCOUNT_LABEL = /\b(?:account|acct|a\/c|mobile|wallet)\b/i;
const RECEIVER_WORDS = /\b(?:to|benef\w*|receiver|merchant|payee)\b/i;

/** A transaction-id-looking token: 5-24 chars of letters/digits with digits. */
function pickTxToken(text: string): string {
  // Check for STAN or Reference number numbers first
  const matchNum = text.match(/\b([0-9]{5,15})\b/);
  if (matchNum) return matchNum[1];

  for (const raw of text.match(/[A-Za-z0-9][A-Za-z0-9-]{4,23}[A-Za-z0-9]/g) || []) {
    const token = raw.replace(/-/g, '');
    const digits = (token.match(/\d/g) || []).length;
    if (token.length >= 5 && digits >= 4) return token.toUpperCase();
  }
  return '';
}

function last4FromAccountText(text: string): string {
  // Handles 0300-XXXX-4521, 03001234567, XXXX4521, ****4521, or alphanumeric like AA4H1509
  const phone = text.match(/\b0?3\d{2}[\s\-xX*•.]*\d{3}[\s\-xX*•.]*(\d{4})\b/);
  if (phone) return phone[1];
  
  const masked = text.match(/[xX*•]{2,}[\s\-]*(\d{4})\b/);
  if (masked) return masked[1];

  // Handle alphanumeric bank formats like AA4H1509 -> grab last 4 digits
  const alphaNumMatch = text.match(/[a-zA-Z0-9]*([0-9]{4})\b/);
  if (alphaNumMatch) return alphaNumMatch[1];

  const long = text.match(/\b\d{6,}\b/);
  if (long) return long[0].slice(-4);
  
  return '';
}

export function parseReceiptText(rawText: string, opts: { ignoreAccounts?: string[] } = {}): ParsedReceipt {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const ignore = new Set((opts.ignoreAccounts || []).map((a) => a.trim()).filter(Boolean));
  // Always ensure our store account '6833' is ignored globally
  ignore.add('6833');

  // ── Transaction ID: labelled token on the same line, else on the next line ──
  let txId = '';
  for (let i = 0; i < lines.length && !txId; i++) {
    const m = TX_LABEL.exec(lines[i]);
    if (!m) continue;
    txId = pickTxToken(lines[i].slice(m.index + m[0].length)) || pickTxToken(lines[i + 1] || '');
  }
  if (!txId) {
    for (const l of lines) {
      if (/(?:pkr|rs\.?|amount|total|balance|fee|charges)/i.test(l) || /date|time/i.test(l)) continue;
      const m = l.match(/\b\d{6,14}\b/);
      if (m && !/^0?3\d{9}$/.test(m[0])) { txId = m[0]; break; }
    }
  }

  // ── Sender account (last 4): Check labelled lines, then fallback to any valid unmasked/masked line ──
  const candidateLines = (pred: (l: string) => boolean) => lines.map((l, i) => ({ l, next: lines[i + 1] || '' })).filter(({ l }) => pred(l));
  const tryExtract = (cands: { l: string; next: string }[]) => {
    for (const { l, next } of cands) {
      for (const text of [l, `${l} ${next}`]) {
        const d = last4FromAccountText(text);
        if (d && !ignore.has(d) && d !== txId.slice(-4) && d !== '2026') return d;
      }
    }
    return '';
  };

  let accountNo = tryExtract(candidateLines((l) => SENDER_LABEL.test(l)));
  if (!accountNo) accountNo = tryExtract(candidateLines((l) => GENERIC_ACCOUNT_LABEL.test(l) && !RECEIVER_WORDS.test(l)));

  // Universal Fallback for Meezan/HabibMetro if labels didn't match perfectly
  if (!accountNo) {
    for (const l of lines) {
      if (RECEIVER_WORDS.test(l)) continue; // Skip beneficiary lines
      const d = last4FromAccountText(l);
      if (d && !ignore.has(d) && d !== txId.slice(-4) && d !== '2026' && d !== '1350') {
        accountNo = d;
      }
    }
  }

  // ── Amount ──
  let amount: number | null = null;
  const am = rawText.match(/(?:pkr|rs\.?|amount|total)\s*[:#]?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i) || rawText.match(/\b([0-9]{1,3}(?:,[0-9]{3})+(?:\.[0-9]{1,2})?)\b/);
  if (am) {
    const n = Number(am[1].replace(/,/g, ''));
    if (Number.isFinite(n) && n > 0 && n < 100_000_000) amount = n;
  }

  return { txId, accountNo, amount };
}