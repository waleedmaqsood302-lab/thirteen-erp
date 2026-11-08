// One-off: creates a Payment row for old orders that have `paid > 0` but no payment history.
// Run once after `prisma db push`:   npm run db:backfill
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const orders = await prisma.order.findMany({
  where: { paid: { gt: 0 }, payments: { none: {} } },
  select: { id: true, paid: true, paymentMethod: true, createdAt: true },
});

for (const o of orders) {
  await prisma.payment.create({
    data: { orderId: o.id, amount: o.paid, method: o.paymentMethod || 'Cash', createdAt: o.createdAt },
  });
}
console.log(`Backfilled ${orders.length} order(s).`);
await prisma.$disconnect();
