// lib/rate-limit.ts
// Database-backed login throttling. Works on serverless / multi-instance deployments,
// unlike the previous in-memory Map.
import { prisma } from '@/lib/prisma';
import { AppError } from '@/lib/server';

const MAX_ATTEMPTS = 5;
const LOCK_MS = 5 * 60 * 1000;      // 5 minutes
const WINDOW_MS = 15 * 60 * 1000;   // failures older than this are forgotten

/** Throws 429 if the key is currently locked. */
export async function assertNotLocked(key: string): Promise<void> {
  const rec = await prisma.loginAttempt.findUnique({ where: { key } });
  if (rec?.lockedUntil && rec.lockedUntil.getTime() > Date.now()) {
    const secs = Math.ceil((rec.lockedUntil.getTime() - Date.now()) / 1000);
    throw new AppError(`Too many failed attempts. Try again in ${secs} seconds.`, 429);
  }
}

/** Records a failure; returns how many attempts are left before lockout. */
export async function recordFailure(key: string): Promise<number> {
  const now = Date.now();
  const rec = await prisma.loginAttempt.findUnique({ where: { key } });

  const stale = !rec || now - rec.updatedAt.getTime() > WINDOW_MS || (rec.lockedUntil && rec.lockedUntil.getTime() <= now);
  const attempts = stale ? 1 : rec!.attempts + 1;
  const lockedUntil = attempts >= MAX_ATTEMPTS ? new Date(now + LOCK_MS) : null;

  await prisma.loginAttempt.upsert({
    where: { key },
    create: { key, attempts: lockedUntil ? 0 : attempts, lockedUntil },
    update: { attempts: lockedUntil ? 0 : attempts, lockedUntil },
  });

  return Math.max(0, MAX_ATTEMPTS - attempts);
}

export async function clearAttempts(key: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({ where: { key } });
}
