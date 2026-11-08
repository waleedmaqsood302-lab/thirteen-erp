import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, destroySession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ authenticated: false }, { status: 401 });

    if (session.role === 'ADMIN') {
      return NextResponse.json({ authenticated: true, role: 'ADMIN' }, { status: 200 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.sub },
      select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
    });

    if (!user) {
      await destroySession(); // account was deleted
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    return NextResponse.json({ authenticated: true, role: user.role, user }, { status: 200 });
  } catch (error) {
    console.error('API Error (GET /api/auth/me):', error);
    return NextResponse.json({ authenticated: false }, { status: 500 });
  }
}
