import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { handleError, requireAdmin } from '@/lib/server';

export const dynamic = 'force-dynamic';

// Admin only. ?orderId=... limits to one order. Newest first, max 100.
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const url = new URL(request.url);
    const orderId = url.searchParams.get('orderId');
    const rows = await prisma.auditLog.findMany({
      where: orderId ? { orderId } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return NextResponse.json(rows, { status: 200 });
  } catch (error) {
    return handleError(error, 'GET /api/audit');
  }
}
