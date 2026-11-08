// lib/server.ts  -- shared helpers for API route handlers
import { NextResponse } from 'next/server';
import { getSession, type Session } from '@/lib/session';

/** Error whose message is safe to show to the client. */
export class AppError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status = 400, code?: string) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) throw new AppError('Unauthorized access. Please login.', 401);
  return session;
}

export async function requireAdmin(): Promise<Session> {
  const session = await requireSession();
  if (session.role !== 'ADMIN') throw new AppError('Admin access required.', 403);
  return session;
}

/** Converts any thrown value into a JSON response. Only AppError messages reach the client. */
export function handleError(error: unknown, context: string): NextResponse {
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message, ...(error.code ? { code: error.code } : {}) }, { status: error.status });
  }
  console.error(`API Error (${context}):`, error);
  return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
}

export async function readJson(request: Request): Promise<any> {
  try {
    const body = await request.json();
    if (body === null || typeof body !== 'object') throw new Error('bad');
    return body;
  } catch {
    throw new AppError('Invalid JSON body.', 400);
  }
}

// ---- money helpers: do the maths in integer paisa to avoid float drift ----
export const toCents = (n: number) => Math.round(n * 100);
export const fromCents = (c: number) => c / 100;

/** Parses an optional money value. Missing -> fallback. Present but invalid -> AppError. */
export function parseMoney(value: unknown, label: string, fallback = 0): number {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw new AppError(`${label} must be a valid non-negative number.`, 400);
  return fromCents(toCents(n));
}

export function clientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim() || 'unknown';
  return request.headers.get('x-real-ip') || 'unknown';
}

export function cleanText(value: unknown, label: string, max: number, required = false): string {
  const s = typeof value === 'string' ? value.trim() : '';
  if (required && !s) throw new AppError(`${label} is required.`, 400);
  if (s.length > max) throw new AppError(`${label} is too long (max ${max} characters).`, 400);
  return s;
}

/** Accepts null/'' (no receipt), a small image data-URL, or an https URL. Anything else is rejected. */
export function parseReceipt(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw new AppError('Invalid receipt.', 400);
  if (value.startsWith('data:')) {
    if (value.length > 700_000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) {
      throw new AppError('Receipt image is invalid or too large. Please choose a smaller image.', 400);
    }
    return value;
  }
  if (value.length <= 500 && /^https:\/\/\S+$/.test(value)) return value;
  throw new AppError('Receipt must be an image upload.', 400);
}

/** Turns a stored receipt value into an HTTP response (decodes data-URLs, redirects https links). */
export function receiptResponse(stored: string | null): Response {
  if (!stored) return new Response('No receipt', { status: 404 });
  if (stored.startsWith('https://')) return Response.redirect(stored, 302);
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(stored);
  if (!m) return new Response('Bad receipt', { status: 404 });
  return new Response(Buffer.from(m[2], 'base64'), {
    headers: { 'Content-Type': m[1], 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' },
  });
}


/** Optional text field: undefined = not sent, null = cleared, string = trimmed, spaces removed, upper-case. */
export function parseTxField(value: unknown, label: string, max = 100): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const s = cleanText(value, label, max);
  return s ? s.replace(/\s+/g, '').toUpperCase() : null;
}

/** Rejects a transaction ID that is already recorded on another payment (same screenshot reused / double counting). */
export async function assertTxUnique(db: any, txId: string, excludePaymentId?: string): Promise<void> {
  const dup = await db.payment.findFirst({
    where: { txId, ...(excludePaymentId ? { id: { not: excludePaymentId } } : {}) },
    select: { order: { select: { orderNo: true } } },
  });
  if (dup) throw new AppError(`Transaction ID ${txId} is already recorded on order ${dup.order.orderNo}.`, 409, 'DUPLICATE_TX');
}

/** Append-only activity log entry. Pass the transaction client so it commits/rolls back with the change. */
export async function writeAudit(db: any, session: { sub: string; role: string }, action: string, order: { id?: string; orderNo?: string } | null, detail?: Record<string, unknown>): Promise<void> {
  await db.auditLog.create({
    data: {
      actor: session.role === 'ADMIN' ? 'ADMIN' : `SALESMAN:${session.sub}`,
      action,
      orderId: order?.id ?? null,
      orderNo: order?.orderNo ?? null,
      detail: detail ? JSON.stringify(detail).slice(0, 2000) : null,
    },
  });
}
