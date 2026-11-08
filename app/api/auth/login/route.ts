import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/session';
import { assertNotLocked, recordFailure, clearAttempts } from '@/lib/rate-limit';
import { AppError, handleError, readJson, clientIp } from '@/lib/server';

export const dynamic = 'force-dynamic';

// Real bcrypt hash, so a missing user costs the same time as a wrong password.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

export async function POST(request: Request) {
  try {
    const { email, password } = await readJson(request);
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const identifier = email.toLowerCase().trim();
    const key = `user:${identifier}:${clientIp(request)}`;
    await assertNotLocked(key);

    const user = await prisma.user.findUnique({ where: { email: identifier } });
    const ok = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);

    if (!user || !ok) {
      await recordFailure(key);
      throw new AppError('Invalid email or password.', 401);
    }

    await clearAttempts(key);
    await createSession({ sub: user.id, role: user.role });

    const { password: _pw, ...safeUser } = user;
    return NextResponse.json({ message: 'Login successful', user: safeUser }, { status: 200 });
  } catch (error) {
    return handleError(error, 'POST /api/auth/login');
  }
}
