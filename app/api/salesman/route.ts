import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/session';
import { assertNotLocked, recordFailure } from '@/lib/rate-limit';
import { AppError, handleError, readJson, requireAdmin, cleanText, clientIp } from '@/lib/server';

export const dynamic = 'force-dynamic';

const SAFE_SELECT = { id: true, name: true, email: true, phone: true, role: true, createdAt: true } as const;

function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function generateTempPassword(): string {
  // 10 chars, no look-alike characters
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 10 }, () => alphabet[crypto.randomInt(alphabet.length)]).join('');
}

export async function GET() {
  try {
    await requireAdmin();
    const salesmen = await prisma.user.findMany({
      where: { role: 'SALESMAN' },
      select: SAFE_SELECT,
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(salesmen, { status: 200 });
  } catch (error) {
    return handleError(error, 'GET /api/salesman');
  }
}

/**
 * Create a salesman account.
 *  - Admin session: allowed. If no password is supplied a random temporary one is returned ONCE.
 *  - No session (self-registration): allowed only when SALESMAN_INVITE_CODE is set in .env
 *    and the correct inviteCode is sent. If the env var is unset, public sign-up is disabled.
 */
export async function POST(request: Request) {
  try {
    const session = await getSession();
    const isAdmin = session?.role === 'ADMIN';
    const body = await readJson(request);

    if (!isAdmin) {
      const inviteSecret = process.env.SALESMAN_INVITE_CODE;
      if (!inviteSecret) throw new AppError('Self-registration is disabled. Ask the admin to create your account.', 403);

      const key = `register:${clientIp(request)}`;
      await assertNotLocked(key);
      if (typeof body.inviteCode !== 'string' || !safeEqual(body.inviteCode, inviteSecret)) {
        await recordFailure(key);
        throw new AppError('Invalid invite code.', 403);
      }
    }

    const name = cleanText(body.name, 'Name', 80, true);
    const email = cleanText(body.email, 'Email', 120, true).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError('Please enter a valid email address.', 400);
    const phone = cleanText(body.phone, 'Phone', 30) || null;

    let rawPassword = typeof body.password === 'string' ? body.password : '';
    let generated = false;
    if (!rawPassword) {
      if (!isAdmin) throw new AppError('Password is required.', 400);
      rawPassword = generateTempPassword();
      generated = true;
    }
    if (rawPassword.length < 8) throw new AppError('Password must be at least 8 characters.', 400);

    try {
      const salesman = await prisma.user.create({
        data: { name, email, phone, role: 'SALESMAN', password: await bcrypt.hash(rawPassword, 10) },
        select: SAFE_SELECT,
      });
      return NextResponse.json(generated ? { ...salesman, temporaryPassword: rawPassword } : salesman, { status: 201 });
    } catch (e: any) {
      if (e?.code === 'P2002') throw new AppError('Email already exists. Please use a different email.', 409);
      throw e;
    }
  } catch (error) {
    return handleError(error, 'POST /api/salesman');
  }
}
