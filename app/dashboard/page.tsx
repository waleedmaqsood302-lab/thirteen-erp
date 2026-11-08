'use client';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { calculateFinancials } from '@/lib/calculations';
import { palette, readTheme, applyTheme, type ThemeName } from '@/lib/theme';
import { useToast } from '../components/Toast';
import { PageSkeleton } from '../components/Skeleton';
import { AuthShell } from '../components/AuthShell';
import { CommandPalette, type PaletteItem } from '../components/CommandPalette';
import { downloadCsv, formatDate } from '@/lib/format';
import { normalizePaymentMethod, PAYMENT_METHODS } from '@/lib/constants';
import Sidebar from './components/Sidebar';
import DashboardOverviewTab from './components/DashboardOverviewTab';
import ProductAnalyticsTab from './components/ProductAnalyticsTab';
import LiveOrdersTab from './components/LiveOrdersTab';
import InventoryTab from './components/InventoryTab';
import ExpenseTab from './components/ExpenseTab';
import BalanceDueTab from './components/BalanceDueTab';
import PaymentsTab from './components/PaymentsTab';
import SalesmenTab from './components/SalesmenTab';
import CustomerLedgerTab from './components/CustomerLedgerTab';

type TabKey = 'dashboard' | 'product_analytics' | 'live_orders' | 'inventory' | 'expenses' | 'balance_due' | 'payments' | 'salesmen' | 'customer_ledger';
type RangeKey = 'today' | '7d' | '30d' | 'all';

const RANGES: { key: RangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: 'all', label: 'All time' },
];

const REFRESH_MS = 30_000;

function rangeStart(range: RangeKey): number {
  const now = new Date();
  if (range === 'today') return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (range === '7d') return now.getTime() - 7 * 86_400_000;
  if (range === '30d') return now.getTime() - 30 * 86_400_000;
  return 0;
}

export default function ThirteenERP() {
  const notify = useToast();

  const [authChecked, setAuthChecked] = useState(false);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [range, setRange] = useState<RangeKey>('30d');
  const [theme, setTheme] = useState<ThemeName>('dark');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');

  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [salesmanList, setSalesmanList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [windowWidth, setWindowWidth] = useState(1024);
  const isMobile = windowWidth <= 768;

  const knownOrderIds = useRef<Set<string> | null>(null);
  const fetching = useRef(false);

  useEffect(() => {
    setTheme(readTheme());
    setWindowWidth(window.innerWidth);
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaletteOpen((v) => !v); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function toggleTheme() {
    const next: ThemeName = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyTheme(next);
  }

  const handleAdminLogout = useCallback(async () => {
    setIsAdminLoggedIn(false);
    knownOrderIds.current = null;
    try { await fetch('/api/auth/logout', { method: 'POST' }); } catch { /* cookie expires anyway */ }
  }, []);

  const authedFetch = useCallback(async (url: string, options?: RequestInit) => {
    const res = await fetch(url, options);
    if (res.status === 401) {
      handleAdminLogout();
      throw new Error('SESSION_EXPIRED');
    }
    return res;
  }, [handleAdminLogout]);

  const fetchData = useCallback(async (opts: { silent?: boolean } = {}) => {
    if (fetching.current) return;
    fetching.current = true;
    try {
      const [pRes, oRes, eRes, sRes] = await Promise.all([
        authedFetch('/api/products'),
        authedFetch('/api/orders'),
        authedFetch('/api/expenses'),
        authedFetch('/api/salesman'),
      ]);
      const [pData, oData, eData, sData] = await Promise.all([pRes.json(), oRes.json(), eRes.json(), sRes.json()]);

      if (Array.isArray(pData)) setProducts(pData);
      if (Array.isArray(eData)) setExpenses(eData);
      if (Array.isArray(sData)) setSalesmanList(sData);
      if (Array.isArray(oData)) {
        if (knownOrderIds.current) {
          const fresh = oData.filter((o: any) => !knownOrderIds.current!.has(o.id));
          if (fresh.length === 1) notify(`New order ${fresh[0].orderNo} from ${fresh[0].salesman?.name ?? 'a salesman'}: PKR ${Number(fresh[0].total).toLocaleString()}`, 'info');
          else if (fresh.length > 1) notify(`${fresh.length} new orders received`, 'info');
        }
        knownOrderIds.current = new Set(oData.map((o: any) => o.id));
        setOrders(oData);
      }
      if (![pRes, oRes, eRes, sRes].every((r) => r.ok) && !opts.silent) notify('Some data could not be loaded.', 'error');
    } catch (e: any) {
      if (e?.message !== 'SESSION_EXPIRED' && !opts.silent) notify('Connection problem.', 'error');
    } finally {
      fetching.current = false;
      setLoading(false);
    }
  }, [authedFetch, notify]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/auth/me');
        const data = res.ok ? await res.json() : null;
        if (data?.authenticated && data.role === 'ADMIN') setIsAdminLoggedIn(true);
      } catch { /* show login */ }
      setAuthChecked(true);
    })();
  }, []);

  useEffect(() => {
    if (!isAdminLoggedIn) return;
    setLoading(true);
    fetchData();
    const tick = () => { if (document.visibilityState === 'visible') fetchData({ silent: true }); };
    const id = setInterval(tick, REFRESH_MS);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [isAdminLoggedIn, fetchData]);

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    if (loggingIn) return;
    setLoggingIn(true);
    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPasswordInput }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setAdminPasswordInput('');
        setIsAdminLoggedIn(true);
      } else {
        notify(data.error || 'Incorrect admin password.', 'error');
      }
    } catch (err: any) {
      notify('Connection error: ' + err.message, 'error');
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleClearDuePayment(orderId: string, totalAmount: number) {
    try {
      const res = await authedFetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, paid: totalAmount }),
      });
      if (res.ok) {
        notify('Payment cleared.', 'success');
        fetchData({ silent: true });
      } else {
        const errData = await res.json().catch(() => ({}));
        notify(errData.error || 'Failed to clear payment', 'error');
      }
    } catch (err: any) {
      if (err?.message !== 'SESSION_EXPIRED') notify('Connection error: ' + err.message, 'error');
    }
  }

  const ranged = useMemo(() => {
    const from = rangeStart(range);
    return {
      orders: orders.filter((o) => new Date(o.createdAt).getTime() >= from),
      expenses: expenses.filter((x) => new Date(x.date).getTime() >= from),
    };
  }, [orders, expenses, range]);

  const fin = useMemo(() => calculateFinancials(ranged.orders, ranged.expenses, products), [ranged, products]);
  const allFin = useMemo(() => calculateFinancials(orders, [], products), [orders, products]);

  // Payment log: only active (non-cancelled) orders, limited to the selected date range.
  const { allPayments, duplicateTxIds } = useMemo(() => {
    const from = rangeStart(range);
    const inRange: any[] = [];
    const seen = new Map<string, number>();
    for (const o of orders) {
      if (o.status === 'CANCELLED' || !Array.isArray(o.payments)) continue;
      for (const p of o.payments) {
        if (p.txId) seen.set(p.txId, (seen.get(p.txId) || 0) + 1); // duplicates are checked across ALL time
        const when = p.createdAt || o.createdAt;
        if (new Date(when).getTime() < from) continue;
        inRange.push({
          id: p.id, orderNo: o.orderNo, customerName: o.customerName, amount: Number(p.amount),
          method: p.method || o.paymentMethod || 'Cash', txId: p.txId || '', accountNo: p.accountNo || '', createdAt: when,
        });
      }
    }
    inRange.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return { allPayments: inRange, duplicateTxIds: [...seen.entries()].filter(([, n]) => n > 1).map(([id]) => id) };
  }, [orders, range]);

  // Channel totals follow the PAYMENT date (same basis as the transaction list), not the order date.
  const payTotals = useMemo(() => {
    const t = { cash: 0, wallet: 0, bank: 0 };
    for (const p of allPayments) {
      const m = normalizePaymentMethod(p.method);
      if (m === PAYMENT_METHODS.BANK_TRANSFER) t.bank += p.amount;
      else if (m === PAYMENT_METHODS.DIGITAL_WALLET) t.wallet += p.amount;
      else t.cash += p.amount;
    }
    return t;
  }, [allPayments]);

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= (p.minStock ?? 5)).sort((a, b) => a.stock - b.stock),
    [products]
  );
  const pendingOrdersCount = useMemo(() => orders.filter((o) => o.status === 'PENDING').length, [orders]);

  const prev = useMemo(() => {
    if (range === 'all') return null;
    const now = Date.now();
    const from = rangeStart(range);
    const len = range === 'today' ? 86_400_000 : now - from;
    const pf = from - len;
    const inWin = (d: string) => { const t = new Date(d).getTime(); return t >= pf && t < from; };
    const pfin = calculateFinancials(orders.filter((o) => inWin(o.createdAt)), expenses.filter((x) => inWin(x.date)), products);
    return { revenue: pfin.totalRevenue, expenses: pfin.totalExpenses, netProfit: pfin.netProfit, orders: 0 };
  }, [orders, expenses, products, range]);

  const rangeLabel = range === 'today' ? 'today' : range === '7d' ? 'last 7 days' : range === '30d' ? 'last 30 days' : 'all time';

  function exportOrdersCsv() {
    const rows = orders.map((o) => ({
      'Order No': o.orderNo, Date: formatDate(o.createdAt, true), Customer: o.customerName, Phone: o.contact,
      Salesman: o.salesman?.name ?? '', Status: o.status,
      Items: (o.items || []).map((i: any) => `${i.product?.name ?? 'Item'} x${i.qty}`).join('; '),
      Subtotal: o.subtotal, Discount: o.discount, Total: o.total, Paid: o.paid, 'Balance due': o.balanceDue, 'Payment method': o.paymentMethod,
    }));
    if (!downloadCsv(`orders-${new Date().toISOString().slice(0, 10)}.csv`, rows)) notify('There are no orders to export yet.', 'info');
  }

  function exportExpensesCsv() {
    const rows = expenses.map((e) => ({ Date: formatDate(e.date), Category: e.category, Description: e.desc, Amount: e.amount }));
    if (!downloadCsv(`expenses-${new Date().toISOString().slice(0, 10)}.csv`, rows)) notify('There are no expenses to export yet.', 'info');
  }

  const paletteItems = useMemo<PaletteItem[]>(() => {
    const go = (tab: TabKey) => () => setActiveTab(tab);
    const tabs: PaletteItem[] = [
      { id: 't-dash', label: 'Overview', icon: 'dashboard', group: 'Go to', run: go('dashboard') },
      { id: 't-orders', label: 'Orders', icon: 'orders', group: 'Go to', run: go('live_orders') },
      { id: 't-inv', label: 'Inventory', icon: 'box', group: 'Go to', run: go('inventory') },
      { id: 't-dues', label: 'Dues', icon: 'clock', group: 'Go to', run: go('balance_due') },
      { id: 't-pay', label: 'Payments', icon: 'card', group: 'Go to', run: go('payments') },
      { id: 't-exp', label: 'Expenses', icon: 'wallet', group: 'Go to', run: go('expenses') },
      { id: 't-prof', label: 'Profitability', icon: 'flask', group: 'Go to', run: go('product_analytics') },
      { id: 't-sales', label: 'Salesmen', icon: 'users', group: 'Go to', run: go('salesmen') },
      { id: 't-cust', label: 'Customers', icon: 'book', group: 'Go to', run: go('customer_ledger') },
    ];
    const actions: PaletteItem[] = [
      { id: 'a-theme', label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', icon: theme === 'dark' ? 'sun' : 'moon', group: 'Action', run: toggleTheme },
      { id: 'a-exp-o', label: 'Export orders as CSV', icon: 'download', group: 'Action', run: exportOrdersCsv },
      { id: 'a-exp-e', label: 'Export expenses as CSV', icon: 'download', group: 'Action', run: exportExpensesCsv },
      { id: 'a-out', label: 'Log out', icon: 'logout', group: 'Action', run: () => { handleAdminLogout(); } },
    ];
    const orderItems: PaletteItem[] = orders.slice(0, 200).map((o) => ({
      id: 'o-' + o.id, label: `${o.orderNo} · ${o.customerName}`, hint: `PKR ${Number(o.total).toLocaleString()}`, icon: 'orders', group: 'Order',
      run: () => { setOrderSearch(o.orderNo); setActiveTab('live_orders'); },
    }));
    const productItems: PaletteItem[] = products.map((p) => ({
      id: 'p-' + p.id, label: `${p.name} ${p.size}`, hint: `${p.stock} in stock`, icon: 'box', group: 'Product', run: go('inventory'),
    }));
    return [...tabs, ...actions, ...orderItems, ...productItems];
  }, [orders, products, theme, expenses, handleAdminLogout]);

  const setSuccessModalMsg = (msg: string) => notify(msg);

  const bgMain = palette.bg;
  const cardBg = palette.surface;
  const textColor = palette.text;
  const borderColor = palette.border;
  const inputBg = palette.input;

  if (!authChecked) {
    return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: palette.muted }}><span className="spinner" aria-label="Loading" /></div>;
  }

  if (!isAdminLoggedIn) {
    return (
      <AuthShell badge="Admin" title="Welcome back" subtitle="Sign in to see sales, stock and what customers still owe." theme={theme} toggleTheme={toggleTheme}>
        <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 14, fontWeight: 600, color: palette.muted, marginBottom: 6 }} htmlFor="admin-password">Admin password</label>
            <input id="admin-password" type="password" autoFocus autoComplete="current-password" value={adminPasswordInput} onChange={(e) => setAdminPasswordInput(e.target.value)} required
              style={{ width: '100%', minHeight: 50, padding: '12px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: 14, color: textColor, fontSize: 16 }} />
          </div>
          <button type="submit" disabled={loggingIn}
            style={{ minHeight: 50, background: 'var(--accent-grad)', color: '#fff', border: 'none', borderRadius: 14, fontWeight: 700, cursor: 'pointer', fontSize: 16, opacity: loggingIn ? 0.7 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            {loggingIn && <span className="spinner" />}{loggingIn ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </AuthShell>
    );
  }

  const showRange = activeTab === 'dashboard' || activeTab === 'product_analytics' || activeTab === 'payments';

  return (
    <div style={{ minHeight: '100vh', backgroundColor: bgMain, color: textColor, display: 'flex', flexDirection: isMobile ? 'column' : 'row' }}>
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        theme={theme}
        toggleTheme={toggleTheme}
        handleAdminLogout={handleAdminLogout}
        badges={{ live_orders: pendingOrdersCount, inventory: lowStockProducts.length, balance_due: allFin.pendingBalanceDueOrders.length }}
        onOpenSearch={() => setPaletteOpen(true)}
        sidebarBg={cardBg}
        borderColor={borderColor}
        textColor={textColor}
        inputBg={inputBg}
        isMobile={isMobile}
      />

      <main style={{ flex: 1, minWidth: 0, padding: isMobile ? '14px 14px 96px' : '28px 32px', width: '100%', maxWidth: 1400 }}>
        {showRange && (
          <div role="group" aria-label="Date range" style={{ display: 'inline-flex', gap: '4px', padding: '4px', marginBottom: '16px', backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '14px', maxWidth: '100%', overflowX: 'auto' }}>
            {RANGES.map((r) => {
              const active = range === r.key;
              return (
                <button
                  key={r.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRange(r.key)}
                  style={{ minHeight: '40px', padding: '0 16px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: 600, whiteSpace: 'nowrap', backgroundColor: active ? 'var(--accent)' : 'transparent', color: active ? '#fff' : palette.muted }}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        )}

        {loading ? (
          <PageSkeleton />
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardOverviewTab
                totalRevenue={fin.totalRevenue}
                totalDiscounts={fin.totalDiscounts}
                totalExpenses={fin.totalExpenses}
                netProfit={fin.netProfit}
                netCashFlow={fin.netCashFlow}
                totalOutstandingBalance={allFin.totalOutstandingBalance}
                productAnalyticsList={fin.productAnalyticsList}
                orders={ranged.orders}
                expenseByCategory={fin.expenseByCategory}
                lowStockProducts={lowStockProducts}
                prev={prev}
                rangeLabel={rangeLabel}
                onGoTo={(t) => setActiveTab(t as TabKey)}
                totalCashPaid={payTotals.cash}
                totalDigitalWalletPaid={payTotals.wallet}
                totalBankPaid={payTotals.bank}
                cardBg={cardBg}
                borderColor={borderColor}
                textColor={textColor}
                isMobile={isMobile}
              />
            )}

            {activeTab === 'product_analytics' && (
              <ProductAnalyticsTab
                productAnalyticsList={fin.productAnalyticsList}
                cardBg={cardBg}
                borderColor={borderColor}
                textColor={textColor}
                isMobile={isMobile}
              />
            )}

            {activeTab === 'live_orders' && (
              <LiveOrdersTab key={orderSearch} initialSearch={orderSearch} onExport={exportOrdersCsv} orders={orders} onOrderUpdated={() => fetchData({ silent: true })} cardBg={cardBg} borderColor={borderColor} textColor={textColor} inputBg={inputBg} isMobile={isMobile} setSuccessModalMsg={setSuccessModalMsg} />
            )}

            {activeTab === 'inventory' && (
              <InventoryTab products={products} onProductUpdated={() => fetchData({ silent: true })} cardBg={cardBg} borderColor={borderColor} textColor={textColor} inputBg={inputBg} isMobile={isMobile} setSuccessModalMsg={setSuccessModalMsg} />
            )}

            {activeTab === 'expenses' && (
              <ExpenseTab onExport={exportExpensesCsv} expenses={expenses} onExpenseAdded={() => fetchData({ silent: true })} cardBg={cardBg} borderColor={borderColor} textColor={textColor} inputBg={inputBg} isMobile={isMobile} setSuccessModalMsg={setSuccessModalMsg} />
            )}

            {activeTab === 'balance_due' && (
              <BalanceDueTab pendingBalanceDueOrders={allFin.pendingBalanceDueOrders} onClearDue={handleClearDuePayment} cardBg={cardBg} borderColor={borderColor} textColor={textColor} isMobile={isMobile} />
            )}

            {activeTab === 'payments' && (
              <PaymentsTab 
                totalCashPaid={payTotals.cash}
                totalDigitalWalletPaid={payTotals.wallet}
                totalBankPaid={payTotals.bank}
                payments={allPayments}
                duplicateTxIds={duplicateTxIds}
                rangeLabel={rangeLabel}
                cardBg={cardBg} 
                borderColor={borderColor} 
                textColor={textColor} 
                inputBg={inputBg} 
                isMobile={isMobile} 
              />
            )}

            {activeTab === 'salesmen' && (
              <SalesmenTab salesmanList={salesmanList} orders={orders} onSalesmanCreated={() => fetchData({ silent: true })} setSuccessModalMsg={setSuccessModalMsg} cardBg={cardBg} borderColor={borderColor} textColor={textColor} inputBg={inputBg} isMobile={isMobile} />
            )}

            {activeTab === 'customer_ledger' && (
  <CustomerLedgerTab orders={orders} cardBg={cardBg} borderColor={borderColor} textColor={textColor} inputBg={inputBg} isMobile={isMobile} />
)}
          </>
        )}
      </main>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} items={paletteItems} />
    </div>
  );
}