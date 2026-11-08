import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { serializeOrder } from '@/lib/serialize';
import { planReduction } from '@/lib/payments';
import { PAYMENT_METHODS, ORDER_STATUSES } from '@/lib/constants';
import {
  AppError, handleError, readJson, requireSession, requireAdmin,
  cleanText, parseMoney, toCents, fromCents, parseReceipt, parseTxField, assertTxUnique, writeAudit,
} from '@/lib/server';

export const dynamic = 'force-dynamic';

const ORDER_INCLUDE = {
  items: { include: { product: true } },
  salesman: { select: { id: true, name: true, email: true, phone: true } },
  payments: { orderBy: { createdAt: 'asc' as const } },
};

const PAYMENT_VALUES: string[] = Object.values(PAYMENT_METHODS);
const STATUS_VALUES: string[] = Object.values(ORDER_STATUSES);

function parsePaymentMethod(value: unknown, fallback: string = PAYMENT_METHODS.CASH): string {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string' || !PAYMENT_VALUES.includes(value)) {
    throw new AppError(`Invalid payment method. Allowed: ${PAYMENT_VALUES.join(', ')}`, 400);
  }
  return value;
}

// ───────────────────────────── GET ─────────────────────────────
export async function GET() {
  try {
    const session = await requireSession();
    const orders = await prisma.order.findMany({
      where: session.role === 'SALESMAN' ? { salesmanId: session.sub } : undefined,
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(orders.map((o) => serializeOrder(o, session.role)), { status: 200 });
  } catch (error) {
    return handleError(error, 'GET /api/orders');
  }
}

// ───────────────────────────── POST ─────────────────────────────
export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const body = await readJson(request);

    const customerName = cleanText(body.customerName, 'Customer name', 100, true);
    const contact = cleanText(body.contact, 'Contact', 40) || 'N/A';
    const paymentMethod = parsePaymentMethod(body.paymentMethod);
    const discountAmount = parseMoney(body.discount, 'Discount');
    const paidAmount = parseMoney(body.paid, 'Paid amount');
    
    // 👇 Extract TX ID and Account No for payment tracking
    const txId = parseTxField(body.txId, 'Transaction ID') ?? null;
    const accountNo = parseTxField(body.accountNo, 'Account number') ?? null;

    const receiptUrl = parseReceipt(body.receiptUrl);

    const salesmanId: string = session.role === 'SALESMAN' ? session.sub : String(body.salesmanId || '');
    if (!salesmanId) throw new AppError('salesmanId is required.', 400);

    if (!Array.isArray(body.items) || body.items.length === 0) throw new AppError('At least one item is required.', 400);
    if (body.items.length > 100) throw new AppError('Too many items in one order (max 100).', 400);

    const wanted = new Map<string, number>();
    for (const item of body.items) {
      const qty = Number(item?.qty);
      if (typeof item?.productId !== 'string' || !Number.isInteger(qty) || qty <= 0 || qty > 100000) {
        throw new AppError('Each item needs a productId and a whole-number quantity greater than 0.', 400);
      }
      wanted.set(item.productId, (wanted.get(item.productId) || 0) + qty);
    }

    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const order = await prisma.$transaction(async (tx) => {
          const salesman = await tx.user.findUnique({ where: { id: salesmanId }, select: { id: true, role: true } });
          if (!salesman || salesman.role !== 'SALESMAN') throw new AppError('Salesman account not found.', 400);

          const products = await tx.product.findMany({ where: { id: { in: [...wanted.keys()] } } });
          const byId = new Map(products.map((p) => [p.id, p]));

          let subtotalCents = 0;
          const lines: { productId: string; qty: number; price: any; cost: any }[] = [];

          for (const [productId, qty] of wanted) {
            const product = byId.get(productId);
            if (!product) throw new AppError('One of the selected products no longer exists.', 400);
            if (product.stock < qty) {
              throw new AppError(`Insufficient stock for ${product.name} (${product.size}). Available: ${product.stock}, requested: ${qty}.`, 409);
            }
            subtotalCents += toCents(Number(product.price)) * qty;
            lines.push({ productId, qty, price: product.price, cost: product.cost });
          }

          const discountCents = toCents(discountAmount);
          const paidCents = toCents(paidAmount);
          if (discountCents > subtotalCents) throw new AppError('Discount cannot exceed the order subtotal.', 400);

          const totalCents = subtotalCents - discountCents;
          if (paidCents > totalCents) throw new AppError('Paid amount cannot exceed the total bill amount.', 400);

          for (const line of lines) {
            const res = await tx.product.updateMany({
              where: { id: line.productId, stock: { gte: line.qty } },
              data: { stock: { decrement: line.qty } },
            });
            if (res.count === 0) throw new AppError('Stock changed while placing the order. Please review the cart and try again.', 409);
          }

          if (txId && paidCents > 0) await assertTxUnique(tx, txId);

          const orderNo = `ORD-${crypto.randomInt(10000000, 99999999)}`;

          const created = await tx.order.create({
            data: {
              orderNo,
              customerName,
              contact,
              subtotal: fromCents(subtotalCents),
              discount: fromCents(discountCents),
              total: fromCents(totalCents),
              paid: fromCents(paidCents),
              balanceDue: fromCents(totalCents - paidCents),
              paymentMethod,
              receiptUrl,
              status: ORDER_STATUSES.PENDING,
              salesmanId,
              items: { create: lines },
              payments: paidCents > 0 ? { create: { amount: fromCents(paidCents), method: paymentMethod, txId, accountNo } } : undefined,
            },
            include: ORDER_INCLUDE,
          });
          await writeAudit(tx, session, 'order.create', { id: created.id, orderNo: created.orderNo }, { total: Number(created.total), paid: Number(created.paid), method: paymentMethod, txId });
          return created;
        });

        return NextResponse.json({ success: true, order: serializeOrder(order, session.role) }, { status: 201 });
      } catch (e: any) {
        if (e?.code === 'P2002' && attempt < 3) continue;
        throw e;
      }
    }
    throw new AppError('Could not generate a unique order number. Please try again.', 500);
  } catch (error) {
    return handleError(error, 'POST /api/orders');
  }
}

// ───────────────────────────── PATCH ─────────────────────────────
// Admin: status, edit customer, record / correct / reduce payments.
// Salesman: only collect more payment on their OWN orders and attach proof (receipt, TX ID, account).
// Every payment change is written to the audit log in the same transaction.
export async function PATCH(request: Request) {
  try {
    const session = await requireSession();
    const body = await readJson(request);
    const { orderId } = body;
    if (!orderId || typeof orderId !== 'string') throw new AppError('Order ID is required.', 400);

    const isAdmin = session.role === 'ADMIN';
    if (!isAdmin && body.status !== undefined) throw new AppError('Only an admin can change the order status.', 403);

    let newStatus: string | undefined;
    if (body.status !== undefined) {
      if (typeof body.status !== 'string' || !STATUS_VALUES.includes(body.status)) {
        throw new AppError(`Invalid order status. Allowed: ${STATUS_VALUES.join(', ')}`, 400);
      }
      newStatus = body.status;
    }

    const methodProvided = body.paymentMethod !== undefined;
    const method = parsePaymentMethod(body.paymentMethod);
    // undefined = "not sent": the stored value is left alone (never silently wiped)
    const txIdIn = parseTxField(body.txId, 'Transaction ID');
    const accountIn = parseTxField(body.accountNo, 'Account number');
    const allowDup = isAdmin && body.allowDuplicateTx === true;
    const requestedPaid = body.paid !== undefined ? parseMoney(body.paid, 'Paid amount') : undefined;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderId} FOR UPDATE`;

      const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true, payments: { orderBy: { createdAt: 'asc' } } } });
      if (!order || (!isAdmin && order.salesmanId !== session.sub)) throw new AppError('Order not found.', 404);

      const ref = { id: order.id, orderNo: order.orderNo };
      const data: any = {};
      const currentPaidCents = toCents(Number(order.paid));
      const totalCents = toCents(Number(order.total));
      const pays: { id: string; amount: number; method: string; txId: string | null; accountNo: string | null }[] =
        order.payments.map((p) => ({ id: p.id, amount: Number(p.amount), method: p.method, txId: p.txId, accountNo: p.accountNo }));

      // Legacy order (paid but no payment rows): make the history real before touching it.
      const backfillLegacy = async () => {
        if (pays.length === 0 && currentPaidCents > 0) {
          const row = await tx.payment.create({ data: { orderId, amount: fromCents(currentPaidCents), method: order.paymentMethod || PAYMENT_METHODS.CASH, createdAt: order.createdAt } });
          pays.push({ id: row.id, amount: Number(row.amount), method: row.method, txId: null, accountNo: null });
        }
      };

      // ---- customer details (admin) ----
      if (isAdmin && body.customerName !== undefined) {
        const v = cleanText(body.customerName, 'Customer name', 100, true);
        if (v !== order.customerName) { data.customerName = v; await writeAudit(tx, session, 'order.edit', ref, { field: 'customerName', from: order.customerName, to: v }); }
      }
      if (isAdmin && body.contact !== undefined) {
        const v = cleanText(body.contact, 'Contact', 40) || 'N/A';
        if (v !== order.contact) { data.contact = v; await writeAudit(tx, session, 'order.edit', ref, { field: 'contact', from: order.contact, to: v }); }
      }
      if (body.receiptUrl !== undefined) {
        data.receiptUrl = parseReceipt(body.receiptUrl);
        await writeAudit(tx, session, data.receiptUrl ? 'receipt.set' : 'receipt.remove', ref);
      }

      // ---- status (stock is returned once, on cancel) ----
      if (newStatus && newStatus !== order.status) {
        if (order.status === ORDER_STATUSES.CANCELLED) throw new AppError('A cancelled order cannot be reopened.', 400);
        if (newStatus === ORDER_STATUSES.CANCELLED) {
          for (const item of order.items) {
            await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.qty } } });
          }
        }
        data.status = newStatus;
        await writeAudit(tx, session, 'order.status', ref, { from: order.status, to: newStatus });
      }

      // ---- payment amount ----
      const newPaidCents = requestedPaid === undefined ? currentPaidCents : toCents(requestedPaid);
      let paymentRowChanged = false;

      if (newPaidCents !== currentPaidCents) {
        if (order.status === ORDER_STATUSES.CANCELLED) throw new AppError('Cannot change payments on a cancelled order.', 400);
        if (newPaidCents > totalCents) throw new AppError('Paid amount cannot exceed the total bill amount.', 400);

        if (newPaidCents < currentPaidCents) {
          // Reduction (admin correction): take the amount off the NEWEST payments first; older rows and their TX IDs stay intact.
          if (!isAdmin) throw new AppError('Only an admin can reduce recorded payments.', 403);
          await backfillLegacy();
          const plan = planReduction(pays, currentPaidCents - newPaidCents);
          if (plan.leftover > 0) throw new AppError('Recorded payments do not add up to the paid amount. Please contact support.', 409);
          for (const id of plan.del) await tx.payment.delete({ where: { id } });
          for (const u of plan.upd) await tx.payment.update({ where: { id: u.id }, data: { amount: u.amount } });
          for (const id of plan.del) pays.splice(pays.findIndex((x) => x.id === id), 1);
          for (const u of plan.upd) { const row = pays.find((x) => x.id === u.id); if (row) row.amount = u.amount; }
          await writeAudit(tx, session, 'payment.reduce', ref, { from: fromCents(currentPaidCents), to: fromCents(newPaidCents) });
        } else {
          await backfillLegacy();
          const diffCents = newPaidCents - currentPaidCents;
          const useMethod = methodProvided ? method : (order.paymentMethod || PAYMENT_METHODS.CASH);
          if (txIdIn && !allowDup) await assertTxUnique(tx, txIdIn);
          const row = await tx.payment.create({ data: { orderId, amount: fromCents(diffCents), method: useMethod, txId: txIdIn ?? null, accountNo: accountIn ?? null } });
          pays.push({ id: row.id, amount: Number(row.amount), method: row.method, txId: row.txId, accountNo: row.accountNo });
          await writeAudit(tx, session, 'payment.add', ref, { amount: fromCents(diffCents), method: useMethod, txId: txIdIn ?? null });
        }
        paymentRowChanged = true;
        data.paid = fromCents(newPaidCents);
        data.balanceDue = fromCents(totalCents - newPaidCents);
      }

      // ---- details / method of the LATEST payment (amount unchanged) ----
      const wantsDetails = txIdIn !== undefined || accountIn !== undefined || methodProvided;
      if (!paymentRowChanged && wantsDetails) {
        await backfillLegacy();
        const latest = pays[pays.length - 1];
        if (!latest) {
          if (txIdIn || accountIn) throw new AppError('Record a payment first, then add its transaction ID.', 400);
        } else {
          const upd: any = {};
          if (methodProvided && method !== latest.method) {
            if (!isAdmin) throw new AppError('Only an admin can correct a payment method.', 403);
            upd.method = method;
            await writeAudit(tx, session, 'payment.method', ref, { from: latest.method, to: method });
          }
          if (txIdIn !== undefined && txIdIn !== latest.txId) {
            if (!isAdmin && latest.txId) throw new AppError('Only an admin can change an existing transaction ID.', 403);
            if (txIdIn && !allowDup) await assertTxUnique(tx, txIdIn, latest.id);
            upd.txId = txIdIn;
            await writeAudit(tx, session, 'payment.txid', ref, { from: latest.txId, to: txIdIn });
          }
          if (accountIn !== undefined && accountIn !== latest.accountNo) {
            if (!isAdmin && latest.accountNo) throw new AppError('Only an admin can change an existing account number.', 403);
            upd.accountNo = accountIn;
          }
          if (Object.keys(upd).length > 0) {
            await tx.payment.update({ where: { id: latest.id }, data: upd });
            Object.assign(latest, upd);
          }
        }
      }

      // Order-level method label always mirrors the newest remaining payment.
      if (pays.length > 0) data.paymentMethod = pays[pays.length - 1].method;
      else if (methodProvided && order.paid.toString() === '0') data.paymentMethod = method;

      if (Object.keys(data).length > 0) await tx.order.update({ where: { id: orderId }, data });
      return tx.order.findUnique({ where: { id: orderId }, include: ORDER_INCLUDE });
    });

    return NextResponse.json(serializeOrder(updated, session.role), { status: 200 });
  } catch (error) {
    return handleError(error, 'PATCH /api/orders');
  }
}

// ───────────────────────────── DELETE ─────────────────────────────
export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const id = new URL(request.url).searchParams.get('id');
    if (!id) throw new AppError('Order ID is required.', 400);

    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${id} FOR UPDATE`;
      const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
      if (!order) throw new AppError('Order not found.', 404);

      if (order.status !== ORDER_STATUSES.CANCELLED) {
        for (const item of order.items) {
          await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.qty } } });
        }
      }
      await tx.order.delete({ where: { id } });
    });

    return NextResponse.json({ success: true, message: 'Order deleted successfully' }, { status: 200 });
  } catch (error) {
    return handleError(error, 'DELETE /api/orders');
  }
}