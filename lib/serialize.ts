// lib/serialize.ts -- Prisma Decimal -> number, and role-based field stripping
import { PAYMENT_METHODS } from '@/lib/constants';
import type { Role } from '@/lib/constants';

export function serializeProduct(p: any, role: Role) {
  const out: any = { ...p, price: Number(p.price), cost: Number(p.cost) };
  if (role !== 'ADMIN') delete out.cost; // salesmen must never see cost / margin data
  return out;
}

export function serializeOrder(order: any, role: Role) {
  let payments: any[] = order.payments || [];

  // Legacy orders (created before the Payment table): synthesise a single payment row.
  if (payments.length === 0 && Number(order.paid) > 0) {
    payments = [{
      id: `legacy-${order.id}`,
      orderId: order.id,
      amount: order.paid,
      method: order.paymentMethod || PAYMENT_METHODS.CASH,
      createdAt: order.createdAt,
    }];
  }

  const effectiveMethod = payments.length > 0 ? payments[payments.length - 1].method : (order.paymentMethod || PAYMENT_METHODS.CASH);

  const { receiptUrl, ...rest } = order;

  return {
    ...rest,
    hasReceipt: Boolean(receiptUrl),
    paymentMethod: effectiveMethod,
    subtotal: Number(order.subtotal),
    discount: Number(order.discount),
    total: Number(order.total),
    paid: Number(order.paid),
    balanceDue: Number(order.balanceDue),
    payments: payments.map((p: any) => ({ ...p, amount: Number(p.amount) })),
    items: (order.items || []).map((item: any) => {
      const outItem: any = {
        ...item,
        price: Number(item.price),
        cost: Number(item.cost),
        product: item.product ? { ...item.product, price: Number(item.product.price), cost: Number(item.product.cost) } : null,
      };
      if (role !== 'ADMIN') {
        delete outItem.cost;
        if (outItem.product) delete outItem.product.cost;
      }
      return outItem;
    }),
  };
}
