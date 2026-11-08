import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { serializeProduct } from '@/lib/serialize';
import { AppError, handleError, readJson, requireAdmin, requireSession, cleanText, parseMoney } from '@/lib/server';

export const dynamic = 'force-dynamic';

function parseInt0(value: unknown, label: string, fallback = 0): number {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) throw new AppError(`${label} must be a non-negative whole number.`, 400);
  return n;
}

export async function GET() {
  try {
    const session = await requireSession();
    const products = await prisma.product.findMany({ orderBy: { name: 'asc' } });
    return NextResponse.json(products.map((p) => serializeProduct(p, session.role)), { status: 200 });
  } catch (error) {
    return handleError(error, 'GET /api/products');
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await readJson(request);

    const name = cleanText(body.name, 'Product name', 120, true);
    const size = cleanText(body.size, 'Size', 40) || '2.75L';
    const category = cleanText(body.category, 'Category', 60) || 'Cleaning Products';
    const price = parseMoney(body.price, 'Price', NaN);
    if (!Number.isFinite(price)) throw new AppError('Price is required.', 400);
    const cost = parseMoney(body.cost, 'Cost', 0);
    const stock = parseInt0(body.stock, 'Stock', 0);
    const minStock = parseInt0(body.minStock, 'Minimum stock', 5);

    const product = await prisma.product.create({
      data: {
        name, size, category, price, cost, stock, minStock,
        lastAddedQty: stock,
        lastRestockedAt: stock > 0 ? new Date() : null,
      },
    });
    return NextResponse.json(serializeProduct(product, 'ADMIN'), { status: 201 });
  } catch (error) {
    return handleError(error, 'POST /api/products');
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await readJson(request);
    const { id, addStock } = body;
    if (!id || typeof id !== 'string') throw new AppError('Product ID is required.', 400);

    const data: any = {};
    if (body.name !== undefined) data.name = cleanText(body.name, 'Product name', 120, true);
    if (body.size !== undefined) data.size = cleanText(body.size, 'Size', 40, true);
    if (body.price !== undefined) data.price = parseMoney(body.price, 'Price', NaN);
    if (body.cost !== undefined) data.cost = parseMoney(body.cost, 'Cost', NaN);
    if (body.minStock !== undefined) data.minStock = parseInt0(body.minStock, 'Minimum stock');
    if (body.stock !== undefined) data.stock = parseInt0(body.stock, 'Stock');

    const product = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({ where: { id } });
      if (!existing) throw new AppError('Product not found.', 404);

      if (addStock !== undefined) {
        const added = Number(addStock);
        if (!Number.isInteger(added) || added === 0) throw new AppError('Added stock must be a non-zero whole number.', 400);
        const base = data.stock !== undefined ? data.stock : existing.stock;
        if (base + added < 0) throw new AppError('Resulting stock cannot be negative.', 400);
        data.stock = base + added;
        if (added > 0) {
          data.lastAddedQty = added;
          data.lastRestockedAt = new Date();
        }
      }

      return tx.product.update({ where: { id }, data });
    });

    return NextResponse.json(serializeProduct(product, 'ADMIN'), { status: 200 });
  } catch (error) {
    return handleError(error, 'PATCH /api/products');
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const id = new URL(request.url).searchParams.get('id');
    if (!id) throw new AppError('Product ID is required.', 400);

    try {
      await prisma.product.delete({ where: { id } });
    } catch (e: any) {
      if (e?.code === 'P2003') throw new AppError('This product has sales history and cannot be deleted. Set its stock to 0 instead.', 409);
      if (e?.code === 'P2025') throw new AppError('Product not found.', 404);
      throw e;
    }
    return NextResponse.json({ message: 'Product deleted successfully' }, { status: 200 });
  } catch (error) {
    return handleError(error, 'DELETE /api/products');
  }
}
