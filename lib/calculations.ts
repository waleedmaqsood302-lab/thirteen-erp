// lib/calculations.ts
import { PAYMENT_METHODS, normalizePaymentMethod } from '@/lib/constants';

export function calculateFinancials(orders: any[], expenses: any[], products: any[]) {
  // 1. Basic Totals & Discount Metrics
  let totalSubtotal = 0;
  let totalDiscounts = 0;
  let totalRevenue = 0;
  let totalPaidRevenue = 0;
  let totalOutstandingBalance = 0;

  const pendingBalanceDueOrders: any[] = [];

  orders.forEach((o: any) => {
    const sub = Number(o.subtotal || 0);
    const disc = Number(o.discount || 0);
    const tot = Number(o.total || (sub - disc));
    const pd = Number(o.paid || 0);
    const due = Math.max(0, tot - pd);

    totalSubtotal += sub;
    totalDiscounts += disc;
    totalRevenue += tot;
    totalPaidRevenue += pd;
    
    if (due > 0) {
      totalOutstandingBalance += due;
      pendingBalanceDueOrders.push(o);
    }
  });

  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);

  // Expense Categorization Breakdown (Utilities, Raw Materials, Transport, etc.)
  const expenseByCategory: { [category: string]: number } = {};
  expenses.forEach((e: any) => {
    const cat = e.category || 'General / Other';
    const amt = Number(e.amount || 0);
    expenseByCategory[cat] = (expenseByCategory[cat] || 0) + amt;
  });

  // 2. Cost of Goods Sold (COGS) - Robust fallback to product catalog cost
  const totalCostOfGoods = orders.reduce((sum, o) => {
    const itemsCost = (o.items || []).reduce((itemSum: number, i: any) => {
      const matchedProd = products.find(p => p.id === i.productId);
      const c = Number(i.cost || matchedProd?.cost || 0);
      const q = Number(i.qty || 1);
      return itemSum + (c * q);
    }, 0);
    return sum + itemsCost;
  }, 0);

  // 3. Profit & Cash Flow
  const netProfit = totalRevenue - totalCostOfGoods - totalExpenses;
  const cashBasisProfit = totalPaidRevenue - totalCostOfGoods - totalExpenses;
  const netCashFlow = totalPaidRevenue - totalExpenses;

  // 4. Payment Channels Breakdown
  let totalCashPaid = 0;
  let totalDigitalWalletPaid = 0;
  let totalBankPaid = 0;

  const addToChannel = (methodRaw: unknown, amount: number) => {
    const m = normalizePaymentMethod(methodRaw);
    if (m === PAYMENT_METHODS.BANK_TRANSFER) totalBankPaid += amount;
    else if (m === PAYMENT_METHODS.DIGITAL_WALLET) totalDigitalWalletPaid += amount;
    else totalCashPaid += amount;
  };

  orders.forEach((o: any) => {
    if (Array.isArray(o.payments) && o.payments.length > 0) {
      o.payments.forEach((p: any) => addToChannel(p.method, Number(p.amount || 0)));
    } else {
      const pd = Number(o.paid || 0);
      if (pd > 0) addToChannel(o.paymentMethod, pd);
    }
  });

  // 5. Product Analytics Map with Profit Margin %
  const productSalesMap: { [key: string]: { name: string; size: string; unitsSold: number; totalRevenue: number; totalProfit: number; repeatOrders: number } } = {};

  orders.forEach(o => {
    (o.items || []).forEach((item: any) => {
      const prodId = item.productId;
      const matchedProd = products.find(p => p.id === prodId);

      const prodName = matchedProd ? matchedProd.name : (item.name || 'Unknown Product');
      const prodSize = matchedProd ? matchedProd.size : (item.size || '');

      const qty = Number(item.qty || 1);
      const unitPrice = Number(item.price || matchedProd?.price || 0);
      const unitCost = Number(item.cost || matchedProd?.cost || 0);

      const rev = unitPrice * qty;
      const profit = (unitPrice - unitCost) * qty;

      const mapKey = `${prodName}_${prodSize}`;

      if (!productSalesMap[mapKey]) {
        productSalesMap[mapKey] = {
          name: prodName,
          size: prodSize,
          unitsSold: 0,
          totalRevenue: 0,
          totalProfit: 0,
          repeatOrders: 0,
        };
      }
      productSalesMap[mapKey].unitsSold += qty;
      productSalesMap[mapKey].totalRevenue += rev;
      productSalesMap[mapKey].totalProfit += profit;
      productSalesMap[mapKey].repeatOrders += 1;
    });
  });

  // Calculate Profit Margin Percentage (%) for each product
  const productAnalyticsList = Object.values(productSalesMap).map(p => ({
    ...p,
    profitMargin: p.totalRevenue > 0 ? Number(((p.totalProfit / p.totalRevenue) * 100).toFixed(1)) : 0,
  }));

  return {
    totalSubtotal,
    totalDiscounts,
    totalRevenue,
    totalPaidRevenue,
    totalExpenses,
    totalCostOfGoods,
    netProfit,
    cashBasisProfit,
    netCashFlow,
    totalOutstandingBalance,
    pendingBalanceDueOrders,
    totalCashPaid,
    totalDigitalWalletPaid,
    totalBankPaid,
    expenseByCategory,
    productAnalyticsList,
  };
}