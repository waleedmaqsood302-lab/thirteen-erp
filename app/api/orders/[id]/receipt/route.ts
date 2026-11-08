import { prisma } from '@/lib/prisma';
import { AppError, handleError, requireSession, receiptResponse } from '@/lib/server';

export const dynamic = 'force-dynamic';

// Streams one order's receipt image. Admin: any order. Salesman: only their own.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const { id } = await ctx.params;
    const order = await prisma.order.findUnique({ where: { id }, select: { receiptUrl: true, salesmanId: true } });
    if (!order || (session.role !== 'ADMIN' && order.salesmanId !== session.sub)) throw new AppError('Receipt not found.', 404);
    return receiptResponse(order.receiptUrl);
  } catch (error) {
    return handleError(error, 'GET /api/orders/[id]/receipt');
  }
}
