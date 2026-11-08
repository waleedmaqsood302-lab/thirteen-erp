'use client';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Wave } from '../../components/Wave';
import { Icon } from '../../components/Icon';
import { money, compact } from '@/lib/format';

interface Prev { revenue: number; expenses: number; netProfit: number; orders: number }

interface DashboardOverviewTabProps {
  totalSubtotal?: number;
  totalDiscounts?: number;
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  netCashFlow: number;
  totalOutstandingBalance: number;
  productAnalyticsList: any[];
  orders?: any[];
  expenseByCategory?: { [key: string]: number };
  totalCashPaid?: number;
  totalDigitalWalletPaid?: number;
  totalBankPaid?: number;
  lowStockProducts?: any[];
  prev?: Prev | null;
  rangeLabel?: string;
  onGoTo?: (tab: string) => void;
  cardBg: string;
  borderColor: string;
  textColor: string;
  isMobile: boolean;
}

const SLICES = ['var(--accent-text)', 'var(--info)', 'var(--warn)', 'var(--danger)', 'var(--ok)', '#a78bfa'];

const tooltipStyle = { backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 12, fontSize: 13, boxShadow: 'var(--shadow)' } as const;

function Delta({ cur, prev, goodWhenUp = true }: { cur: number; prev?: number; goodWhenUp?: boolean }) {
  if (prev === undefined || prev === 0) return null;
  const pct = ((cur - prev) / Math.abs(prev)) * 100;
  if (!Number.isFinite(pct) || Math.abs(pct) < 0.5) return <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>no change</span>;
  const up = pct > 0;
  const good = up === goodWhenUp;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: good ? 'var(--ok-soft)' : 'var(--danger-soft)', color: good ? 'var(--ok)' : 'var(--danger)' }}>
      {up ? '▲' : '▼'} {Math.abs(pct).toFixed(0)}%
    </span>
  );
}

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <section className="rise" style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 24, padding: 20, boxShadow: 'var(--shadow)', minWidth: 0, ...style }}>{children}</section>;
}

function Kpi({ label, value, tone, sub, delta }: { label: string; value: number; tone?: string; sub?: string; delta?: React.ReactNode }) {
  return (
    <Card style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 14, color: 'var(--muted)', fontWeight: 600 }}>{label}</span>
        {delta}
      </div>
      <div className="display" style={{ fontSize: 26, fontWeight: 700, color: tone || 'var(--text)', lineHeight: 1.1 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)', marginRight: 5 }}>PKR</span>{money(value)}
      </div>
      {sub && <span style={{ fontSize: 13, color: 'var(--muted)' }}>{sub}</span>}
    </Card>
  );
}

function Donut({ data, centerLabel }: { data: { name: string; value: number }[]; centerLabel: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total <= 0) return <p style={{ color: 'var(--muted)', fontSize: 15, textAlign: 'center', margin: '36px 0' }}>Nothing recorded in this period.</p>;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: 170, height: 170, flex: '0 0 auto' }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={56} outerRadius={82} paddingAngle={3} stroke="none">
              {data.map((_, i) => <Cell key={i} fill={SLICES[i % SLICES.length]} />)}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => `PKR ${money(Number(v))}`} />
          </PieChart>
        </ResponsiveContainer>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
          <span className="display" style={{ fontSize: 20, fontWeight: 700 }}>{compact(total)}</span>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>{centerLabel}</span>
        </div>
      </div>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, flex: 1, minWidth: 160, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {data.map((d, i) => (
          <li key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
            <span aria-hidden style={{ width: 10, height: 10, borderRadius: 4, background: SLICES[i % SLICES.length], flex: '0 0 auto' }} />
            <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
            <span style={{ fontWeight: 700 }}>{money(d.value)}</span>
            <span style={{ color: 'var(--muted)', width: 38, textAlign: 'right' }}>{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function DashboardOverviewTab({
  totalDiscounts = 0, totalRevenue, totalExpenses, netProfit, netCashFlow, totalOutstandingBalance,
  productAnalyticsList, orders = [], expenseByCategory = {}, totalCashPaid = 0, totalDigitalWalletPaid = 0, totalBankPaid = 0,
  lowStockProducts = [], prev, rangeLabel = 'selected period', onGoTo, isMobile,
}: DashboardOverviewTabProps) {
  const activeOrders = orders.filter((o: any) => o.status !== 'CANCELLED');

  const byDay: Record<string, { date: string; t: number; revenue: number }> = {};
  activeOrders.forEach((o: any) => {
    const d = new Date(o.createdAt || Date.now());
    const key = d.toISOString().slice(0, 10);
    byDay[key] ??= { date: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), t: new Date(key).getTime(), revenue: 0 };
    byDay[key].revenue += o.total || 0;
  });
  const trend = Object.values(byDay).sort((a, b) => a.t - b.t).slice(-30);

  const topProducts = [...productAnalyticsList].sort((a, b) => b.unitsSold - a.unitsSold).slice(0, 6)
    .map((p) => ({ name: p.name.length > 18 ? p.name.slice(0, 17) + '…' : p.name, units: p.unitsSold }));

  const expenseData = Object.entries(expenseByCategory).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  const channelData = [
    { name: 'Cash', value: totalCashPaid },
    { name: 'Digital wallet', value: totalDigitalWalletPaid },
    { name: 'Bank transfer', value: totalBankPaid },
  ].filter((d) => d.value > 0);

  const margin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
  const avgOrder = activeOrders.length ? totalRevenue / activeOrders.length : 0;
  const grid = (cols: string): React.CSSProperties => ({ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : cols, gap: 16 });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h2 style={{ margin: 0, fontSize: isMobile ? 24 : 28, fontWeight: 700 }}>Overview</h2>

      <div style={grid('5fr 7fr')}>
        {/* Hero */}
        <section className="rise" style={{ position: 'relative', overflow: 'hidden', borderRadius: 28, padding: isMobile ? 22 : 28, minHeight: isMobile ? 210 : 270, background: 'var(--accent-grad)', color: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: 'var(--shadow)' }}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 600, opacity: .92 }}>Net profit · {rangeLabel}</div>
            <div className="display" style={{ fontSize: isMobile ? 40 : 52, fontWeight: 700, lineHeight: 1.05, margin: '10px 0 14px' }}>
              <span style={{ fontSize: isMobile ? 16 : 20, fontWeight: 600, opacity: .85, marginRight: 8 }}>PKR</span>{netProfit < 0 ? '−' : ''}{money(Math.abs(netProfit))}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: 13, fontWeight: 700, background: 'rgba(255,255,255,.2)', padding: '4px 10px', borderRadius: 999 }}>{margin.toFixed(1)}% margin</span>
              {prev && prev.netProfit !== 0 && (
                <span style={{ fontSize: 13, fontWeight: 700, background: 'rgba(255,255,255,.2)', padding: '4px 10px', borderRadius: 999 }}>
                  {netProfit >= prev.netProfit ? '▲' : '▼'} {Math.abs(((netProfit - prev.netProfit) / Math.abs(prev.netProfit)) * 100).toFixed(0)}% vs previous
                </span>
              )}
            </div>
          </div>
          <div style={{ position: 'relative', zIndex: 1, fontSize: 14, opacity: .92, display: 'flex', gap: 18, flexWrap: 'wrap' }}>
            <span>Revenue <b>PKR {money(totalRevenue)}</b></span>
            <span>Expenses <b>PKR {money(totalExpenses)}</b></span>
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 0 }}><Wave height={120} fill="rgba(255,255,255,.13)" /></div>
        </section>

        {/* KPI tiles */}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr))', gap: 16 }}>
          <Kpi label="Revenue" value={totalRevenue} tone="var(--accent-text)" delta={<Delta cur={totalRevenue} prev={prev?.revenue} />} sub={`${activeOrders.length} orders · avg PKR ${money(avgOrder)}`} />
          <Kpi label="Cash in" value={netCashFlow} tone="var(--info)" sub="Collected minus expenses" />
          <Kpi label="Market dues" value={totalOutstandingBalance} tone="var(--warn)" sub="Customers still owe you" />
          <Kpi label="Expenses" value={totalExpenses} tone="var(--danger)" delta={<Delta cur={totalExpenses} prev={prev?.expenses} goodWhenUp={false} />} />
          <Kpi label="Discounts given" value={totalDiscounts} sub="Across all orders" />
          <button type="button" onClick={() => onGoTo?.('inventory')} className="rise"
            style={{ textAlign: 'left', cursor: onGoTo ? 'pointer' : 'default', color: 'inherit', background: lowStockProducts.length ? 'var(--danger-soft)' : 'var(--surface)', border: `1px solid ${lowStockProducts.length ? 'var(--danger-border)' : 'var(--border)'}`, borderRadius: 24, padding: 18, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8, boxShadow: 'var(--shadow)' }}>
            <span style={{ fontSize: 14, color: 'var(--muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}><Icon name="box" size={16} />Low stock</span>
            <span className="display" style={{ fontSize: 26, fontWeight: 700, color: lowStockProducts.length ? 'var(--danger)' : 'var(--ok)' }}>{lowStockProducts.length ? `${lowStockProducts.length} item${lowStockProducts.length > 1 ? 's' : ''}` : 'All good'}</span>
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>{lowStockProducts.length ? 'Needs restocking' : 'Nothing below minimum'}</span>
          </button>
        </div>
      </div>

      <div style={grid('8fr 4fr')}>
        <Card>
          <h3 style={{ margin: '0 0 14px', fontSize: 18, fontWeight: 700 }}>Revenue trend</h3>
          {trend.length === 0 ? <p style={{ color: 'var(--muted)', textAlign: 'center', margin: '60px 0' }}>No orders in this period.</p> : (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <AreaChart data={trend} margin={{ left: -10, right: 8, top: 6 }}>
                  <defs>
                    <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" style={{ stopColor: 'var(--accent-text)', stopOpacity: 0.32 }} />
                      <stop offset="100%" style={{ stopColor: 'var(--accent-text)', stopOpacity: 0 }} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 6" stroke="var(--border)" />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} minTickGap={24} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickFormatter={(v) => compact(Number(v))} width={56} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => [`PKR ${money(Number(v))}`, 'Revenue']} cursor={{ stroke: 'var(--border)' }} />
                  <Area type="monotone" dataKey="revenue" stroke="var(--accent-text)" strokeWidth={2.5} fill="url(#revFill)" dot={false} activeDot={{ r: 5 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h3 style={{ margin: '0 0 14px', fontSize: 18, fontWeight: 700 }}>Needs restocking</h3>
          {lowStockProducts.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '36px 0', color: 'var(--muted)' }}>
              <span style={{ width: 44, height: 44, borderRadius: 14, background: 'var(--ok-soft)', color: 'var(--ok)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={22} /></span>
              Every product is above its minimum.
            </div>
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 280, overflowY: 'auto' }}>
              {lowStockProducts.slice(0, 8).map((p: any) => (
                <li key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14 }}>
                    <span style={{ fontWeight: 600, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name} <span style={{ color: 'var(--muted)', fontWeight: 500 }}>{p.size}</span></span>
                    <span style={{ fontWeight: 700, color: p.stock === 0 ? 'var(--danger)' : 'var(--warn)' }}>{p.stock === 0 ? 'Out' : `${p.stock} left`}</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 6, background: 'var(--input)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${Math.min(100, (p.stock / Math.max(1, p.minStock)) * 100)}%`, background: p.stock === 0 ? 'var(--danger)' : 'var(--warn)', borderRadius: 6 }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div style={grid('1fr 1fr 1fr')}>
        <Card>
          <h3 style={{ margin: '0 0 14px', fontSize: 18, fontWeight: 700 }}>Best sellers</h3>
          {topProducts.length === 0 ? <p style={{ color: 'var(--muted)', textAlign: 'center', margin: '36px 0' }}>No sales yet.</p> : (
            <div style={{ width: '100%', height: 230 }}>
              <ResponsiveContainer>
                <BarChart data={topProducts} layout="vertical" margin={{ left: 0, right: 12 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={108} tickLine={false} axisLine={false} tick={{ fill: 'var(--text)', fontSize: 12 }} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => [`${v} units`, 'Sold']} cursor={{ fill: 'var(--accent-soft)' }} />
                  <Bar dataKey="units" fill="var(--accent-text)" radius={[0, 8, 8, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card>
          <h3 style={{ margin: '0 0 14px', fontSize: 18, fontWeight: 700 }}>Where money goes</h3>
          <Donut data={expenseData} centerLabel="expenses" />
        </Card>
        <Card>
          <h3 style={{ margin: '0 0 14px', fontSize: 18, fontWeight: 700 }}>How customers pay</h3>
          <Donut data={channelData} centerLabel="collected" />
        </Card>
      </div>
    </div>
  );
}
