'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { palette, readTheme, applyTheme, type ThemeName } from '@/lib/theme';
import { useToast } from '../components/Toast';
import { PageSkeleton } from '../components/Skeleton';
import { Icon, type IconName } from '../components/Icon';
import { BrandMark } from '../components/BrandMark';
import SalesmanAuthForm from './components/SalesmanAuthForm';
import SalesmanAnalyticsTab from './components/SalesmanAnalyticsTab';
import POSOrderTab from './components/POSOrderTab';
import OrdersHistoryTab from './components/OrdersHistoryTab';
import BalanceDueTab from './components/BalanceDueTab';
import PaymentReceiptsTab from './components/PaymentReceiptsTab'; // Imported Payment Receipts Tab

type TabKey = 'dashboard' | 'pos' | 'orders' | 'balance_due' | 'receipts';
const REFRESH_MS = 30_000;

export default function SalesmanPortal() {
  const notify = useToast();

  const [authChecked, setAuthChecked] = useState(false);
  const [currentSalesman, setCurrentSalesman] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('pos');
  const [theme, setTheme] = useState<ThemeName>('dark');
  const [windowWidth, setWindowWidth] = useState(1024);
  const [products, setProducts] = useState<any[]>([]);
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const fetching = useRef(false);

  const isMobile = windowWidth <= 768;

  useEffect(() => {
    setTheme(readTheme());
    setWindowWidth(window.innerWidth);
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  function toggleTheme() {
    const next: ThemeName = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyTheme(next);
  }

  const handleLogout = useCallback(async () => {
    setCurrentSalesman(null);
    setMyOrders([]);
    setProducts([]);
    try { await fetch('/api/auth/logout', { method: 'POST' }); } catch { /* cookie expires anyway */ }
  }, []);

  const authedFetch = useCallback(async (url: string) => {
    const res = await fetch(url);
    if (res.status === 401) {
      handleLogout();
      throw new Error('SESSION_EXPIRED');
    }
    return res;
  }, [handleLogout]);

  // The server only returns THIS salesman's orders, so no client-side filtering is needed.
  const fetchSalesmanData = useCallback(async (opts: { silent?: boolean } = {}) => {
    if (fetching.current) return;
    fetching.current = true;
    try {
      const [pRes, oRes] = await Promise.all([authedFetch('/api/products'), authedFetch('/api/orders')]);
      const [pData, oData] = await Promise.all([pRes.json(), oRes.json()]);
      if (Array.isArray(pData)) setProducts(pData);
      if (Array.isArray(oData)) setMyOrders(oData);
      if (!(pRes.ok && oRes.ok) && !opts.silent) notify('Could not load the latest data. Please try again.', 'error');
    } catch (e: any) {
      if (e?.message !== 'SESSION_EXPIRED' && !opts.silent) notify('Connection problem: could not load data.', 'error');
    } finally {
      fetching.current = false;
      setLoading(false);
    }
  }, [authedFetch, notify]);

  // Session is verified by the server (httpOnly cookie), not by anything stored in the browser.
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/auth/me');
        const data = res.ok ? await res.json() : null;
        if (data?.authenticated && data.role === 'SALESMAN') setCurrentSalesman(data.user);
      } catch { /* show sign-in form */ }
      setAuthChecked(true);
    })();
  }, []);

  useEffect(() => {
    if (!currentSalesman) return;
    setLoading(true);
    fetchSalesmanData();
    const tick = () => { if (document.visibilityState === 'visible') fetchSalesmanData({ silent: true }); };
    const id = setInterval(tick, REFRESH_MS);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [currentSalesman, fetchSalesmanData]);

  const setSuccessModalMsg = (msg: string) => notify(msg);

  const myTotalSales = myOrders.reduce((sum, o) => sum + o.total, 0);
  const myTotalDues = myOrders.reduce((sum, o) => sum + Math.max(0, o.total - (o.paid || 0)), 0);
  const pendingBalanceDueOrders = myOrders.filter((o) => o.status !== 'CANCELLED' && o.total > (o.paid || 0));

  const bgMain = palette.bg;
  const cardBg = palette.surface;
  const textColor = palette.text;
  const borderColor = palette.border;
  const inputBg = palette.input;

  if (!authChecked) {
    return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: palette.muted }}><span className="spinner" aria-label="Loading" /></div>;
  }

  if (!currentSalesman) {
    return (
      <SalesmanAuthForm
        onLoginSuccess={(user) => { setCurrentSalesman(user); setActiveTab('pos'); }}
        theme={theme}
        toggleTheme={toggleTheme}
        cardBg={cardBg}
        borderColor={borderColor}
        textColor={textColor}
        inputBg={inputBg}
      />
    );
  }

  const tabs: { key: TabKey; label: string; icon: IconName; badge?: number }[] = [
    { key: 'pos', label: 'New order', icon: 'plus' },
    { key: 'orders', label: 'Orders', icon: 'orders' },
    { key: 'receipts', label: 'Receipts', icon: 'image' }, // New Payment Receipts Tab
    { key: 'balance_due', label: 'Dues', icon: 'clock', badge: pendingBalanceDueOrders.length },
    { key: 'dashboard', label: 'Summary', icon: 'chart' },
  ];

  const tabBar = (
    <nav
      aria-label="Sections"
      style={isMobile
        ? { position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 40, display: 'flex', backgroundColor: cardBg, borderTop: `1px solid ${borderColor}`, padding: '6px 6px calc(6px + env(safe-area-inset-bottom))', boxShadow: '0 -8px 24px -12px rgba(0,0,0,.45)', overflowX: 'auto' }
        : { display: 'flex', gap: '6px', backgroundColor: cardBg, padding: '6px', borderRadius: '16px', border: `1px solid ${borderColor}` }}
    >
      {tabs.map((t) => {
        const active = activeTab === t.key;
        return (
          <button
            key={t.key}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => setActiveTab(t.key)}
            style={{ flex: 1, minHeight: '52px', display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: isMobile ? '2px' : '8px', fontSize: isMobile ? '11px' : '14px', fontWeight: 700, borderRadius: '12px', border: 'none', cursor: 'pointer', backgroundColor: active ? 'var(--accent-soft)' : 'transparent', color: active ? 'var(--ok)' : palette.muted, position: 'relative', whiteSpace: 'nowrap', padding: isMobile ? '0 4px' : '0 12px' }}
          >
            <Icon name={t.icon} size={isMobile ? 21 : 18} />
            <span>{t.label}</span>
            {!!t.badge && (
              <span style={{ position: 'absolute', top: isMobile ? '4px' : '8px', right: isMobile ? 'calc(50% - 24px)' : '10px', minWidth: '18px', height: '18px', padding: '0 5px', borderRadius: '9px', backgroundColor: 'var(--warn-fill)', color: '#fff', fontSize: '13px', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{t.badge}</span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div style={{ minHeight: '100vh', backgroundColor: bgMain, color: textColor, padding: isMobile ? '12px 10px 96px' : '24px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ maxWidth: '850px', width: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <header style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, borderRadius: '20px', padding: isMobile ? '12px 14px' : '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', boxShadow: 'var(--shadow)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <BrandMark size={42} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '13px', color: palette.muted }}>Signed in as</div>
              <div style={{ fontSize: '16px', fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{currentSalesman.name}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '0 0 auto' }}>
            <button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} style={{ minHeight: '44px', minWidth: '44px', borderRadius: '12px', border: `1px solid ${borderColor}`, backgroundColor: inputBg, color: textColor, fontSize: '16px', cursor: 'pointer' }}>
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
            <button type="button" onClick={handleLogout} style={{ minHeight: '44px', padding: '0 14px', borderRadius: '12px', border: '1px solid var(--danger-border)', backgroundColor: 'var(--danger-soft)', color: 'var(--danger)', fontWeight: 700, fontSize: '14px', cursor: 'pointer' }}>
              <Icon name="logout" size={16} /> Log out
            </button>
          </div>
        </header>

        {!isMobile && tabBar}

        {loading ? (
          <PageSkeleton />
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <SalesmanAnalyticsTab orders={myOrders} myTotalSales={myTotalSales} myTotalDues={myTotalDues} totalOrdersCount={myOrders.length} pendingDuesCount={pendingBalanceDueOrders.length} cardBg={cardBg} borderColor={borderColor} textColor={textColor} inputBg={inputBg} isMobile={isMobile} />
            )}

            {activeTab === 'pos' && (
              <POSOrderTab
                products={products}
                myOrders={myOrders}
                currentSalesman={currentSalesman}
                onOrderSuccess={() => { fetchSalesmanData({ silent: true }); setActiveTab('orders'); }}
                cardBg={cardBg}
                borderColor={borderColor}
                textColor={textColor}
                inputBg={inputBg}
                isMobile={isMobile}
                setSuccessModalMsg={setSuccessModalMsg}
              />
            )}

            {activeTab === 'orders' && (
              <OrdersHistoryTab myOrders={myOrders} products={products} currentSalesman={currentSalesman} cardBg={cardBg} borderColor={borderColor} textColor={textColor} inputBg={inputBg} isMobile={isMobile} />
            )}

            {/* Payment Receipts Tab Render */}
            {activeTab === 'receipts' && (
              <PaymentReceiptsTab
                orders={myOrders}
                onOrderUpdated={() => fetchSalesmanData({ silent: true })}
                cardBg={cardBg}
                borderColor={borderColor}
                textColor={textColor}
                inputBg={inputBg}
                isMobile={isMobile}
                setSuccessModalMsg={setSuccessModalMsg}
              />
            )}

            {activeTab === 'balance_due' && (
              <BalanceDueTab pendingBalanceDueOrders={pendingBalanceDueOrders} currentSalesman={currentSalesman} onPaymentCollected={() => fetchSalesmanData({ silent: true })} cardBg={cardBg} borderColor={borderColor} textColor={textColor} inputBg={inputBg} isMobile={isMobile} setSuccessModalMsg={setSuccessModalMsg} />
            )}
          </>
        )}
      </div>

      {isMobile && tabBar}
    </div>
  );
}