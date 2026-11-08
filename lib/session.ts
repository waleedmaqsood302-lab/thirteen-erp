// lib/session.ts
// Signed (JWT / HS256) session cookie. Unlike the old "cookie exists" check, a forged
// cookie value can NOT pass verification without knowing SESSION_SECRET.
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import type { Role } from '@/lib/constants';

export const SESSION_COOKIE = 'thirteen_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface Session {
  sub: string; // user id ('admin' for the env-password admin)
  role: Role;
}

function getSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SESSION_SECRET is missing or shorter than 32 characters.');
    }
    console.warn('[session] SESSION_SECRET not set (min 32 chars). Using an insecure DEV-ONLY secret.');
    return new TextEncoder().encode('dev-only-insecure-secret-do-not-use-in-production!!');
  }
  return new TextEncoder().encode(secret);
}

export async function createSession(session: Session): Promise<void> {
  const token = await new SignJWT({ role: session.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(session.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecret());

  const cookieStore = await cookies();
  cookieStore.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function getSession(): Promise<Session | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ['HS256'] });
    const role = payload.role;
    if (!payload.sub || (role !== 'ADMIN' && role !== 'SALESMAN')) return null;

    return { sub: payload.sub, role };
  } catch {
    return null; // bad signature / expired / malformed
  }
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set({
    name: SESSION_COOKIE,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
