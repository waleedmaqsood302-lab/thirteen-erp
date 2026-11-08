import { prisma } from '@/lib/prisma';
import { AppError, handleError, requireAdmin, receiptResponse } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await ctx.params;
    const expense = await prisma.expense.findUnique({ where: { id }, select: { receiptUrl: true } });
    if (!expense) throw new AppError('Receipt not found.', 404);
    return receiptResponse(expense.receiptUrl);
  } catch (error) {
    return handleError(error, 'GET /api/expenses/[id]/receipt');
  }
}
