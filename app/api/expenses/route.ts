import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AppError, handleError, readJson, requireAdmin, cleanText, parseMoney, parseReceipt } from '@/lib/server';

export const dynamic = 'force-dynamic';

const fmt = (e: any) => {
  const { receiptUrl, ...rest } = e;
  return { ...rest, amount: Number(e.amount), hasReceipt: Boolean(receiptUrl) };
};

function parseDate(value: unknown): Date | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const d = new Date(value as string);
  if (isNaN(d.getTime())) throw new AppError('Invalid date.', 400);
  return d;
}

export async function GET() {
  try {
    await requireAdmin();
    const expenses = await prisma.expense.findMany({ orderBy: { date: 'desc' } });
    return NextResponse.json(expenses.map(fmt), { status: 200 });
  } catch (error) {
    return handleError(error, 'GET /api/expenses');
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await readJson(request);

    const desc = cleanText(body.desc ?? body.title, 'Description', 200);
    const category = cleanText(body.category, 'Category', 60) || 'Raw Materials';
    const amount = parseMoney(body.amount, 'Amount', NaN);
    if (!Number.isFinite(amount) || amount <= 0) throw new AppError('Amount must be greater than zero.', 400);
    
    // Receipt URL / Vendor bill file path support
    const receiptUrl = parseReceipt(body.receiptUrl);

    const created = await prisma.expense.create({
      data: { 
        desc, 
        amount, 
        category, 
        date: parseDate(body.date),
        receiptUrl 
      },
    });
    return NextResponse.json(fmt(created), { status: 201 });
  } catch (error) {
    return handleError(error, 'POST /api/expenses');
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await readJson(request);
    if (!body.id || typeof body.id !== 'string') throw new AppError('Expense ID is required.', 400);

    const data: any = {};
    if (body.desc !== undefined || body.title !== undefined) data.desc = cleanText(body.desc ?? body.title, 'Description', 200);
    if (body.category !== undefined) data.category = cleanText(body.category, 'Category', 60, true);
    if (body.amount !== undefined) {
      const amount = parseMoney(body.amount, 'Amount', NaN);
      if (!Number.isFinite(amount) || amount <= 0) throw new AppError('Amount must be greater than zero.', 400);
      data.amount = amount;
    }
    if (body.date !== undefined) data.date = parseDate(body.date);
    if (body.receiptUrl !== undefined) {
      data.receiptUrl = parseReceipt(body.receiptUrl);
    }

    const updated = await prisma.expense.update({ where: { id: body.id }, data });
    return NextResponse.json(fmt(updated), { status: 200 });
  } catch (error: any) {
    if (error?.code === 'P2025') return handleError(new AppError('Expense not found.', 404), 'PATCH /api/expenses');
    return handleError(error, 'PATCH /api/expenses');
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const id = new URL(request.url).searchParams.get('id');
    if (!id) throw new AppError('Expense ID is required.', 400);
    await prisma.expense.delete({ where: { id } });
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error: any) {
    if (error?.code === 'P2025') return handleError(new AppError('Expense not found.', 404), 'DELETE /api/expenses');
    return handleError(error, 'DELETE /api/expenses');
  }
}