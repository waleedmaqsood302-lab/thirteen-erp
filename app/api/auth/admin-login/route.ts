import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createSession } from '@/lib/session';
import { assertNotLocked, recordFailure, clearAttempts } from '@/lib/rate-limit';
import { AppError, handleError, readJson, clientIp } from '@/lib/server';

export const dynamic = 'force-dynamic';

function safeEqual(a: string, b: string): boolean {
  // Hash first so lengths always match (no length leak) and compare in constant time.
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export async function POST(request: Request) {
  try {
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminPassword) throw new AppError('Server is not configured: ADMIN_PASSWORD missing.', 500);

    const key = `admin:${clientIp(request)}`;
    await assertNotLocked(key);

    const { password } = await readJson(request);
    if (typeof password !== 'string' || !password) throw new AppError('Password is required.', 400);

    if (!safeEqual(password, adminPassword)) {
      const left = await recordFailure(key);
      throw new AppError(
        left > 0 ? `Invalid admin password. ${left} attempt(s) remaining.` : 'Too many failed attempts. Locked for 5 minutes.',
        401
      );
    }

    await clearAttempts(key);
    await createSession({ sub: 'admin', role: 'ADMIN' });
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    return handleError(error, 'POST /api/auth/admin-login');
  }
}
