'use client';
import { useState, useMemo } from 'react';

interface ProductAnalyticsTabProps {
  productAnalyticsList: any[];
  cardBg: string;
  borderColor: string;
  textColor: string;
  isMobile: boolean;
}

export default function ProductAnalyticsTab({
  productAnalyticsList,
  cardBg,
  borderColor,
  textColor,
  isMobile,
}: ProductAnalyticsTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'revenue' | 'profit' | 'units' | 'margin'>('revenue');

  const totalUnitsSold = productAnalyticsList.reduce((s: number, p: any) => s + p.unitsSold, 0);
  const totalRevenueAll = productAnalyticsList.reduce((s: number, p: any) => s + p.totalRevenue, 0);
  const totalProfitAll = productAnalyticsList.reduce((s: number, p: any) => s + p.totalProfit, 0);

  // Filter and Sort products
  const filteredProducts = useMemo(() => {
    return productAnalyticsList
      .filter((p: any) => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        (p.size && p.size.toLowerCase().includes(searchQuery.toLowerCase()))
      )
      .sort((a: any, b: any) => {
        if (sortBy === 'revenue') return b.totalRevenue - a.totalRevenue;
        if (sortBy === 'profit') return b.totalProfit - a.totalProfit;
        if (sortBy === 'units') return b.unitsSold - a.unitsSold;
        if (sortBy === 'margin') return b.profitMargin - a.profitMargin;
        return 0;
      });
  }, [productAnalyticsList, searchQuery, sortBy]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header & Stats Summary Cards */}
      <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: isMobile ? '20px' : '22px', fontWeight: '800', color: textColor }}>Product Profitability & Analytics</h2>
          <p style={{ fontSize: '13px', color: 'var(--muted)', margin: '4px 0 0 0' }}>Detailed breakdown of sales volume, net earnings, and profit margins across your inventory.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', padding: '10px 16px', borderRadius: '12px' }}>
            <span style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: '800', display: 'block' }}>Total Units Sold</span>
            <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--info)' }}>{totalUnitsSold} units</span>
          </div>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', padding: '10px 16px', borderRadius: '12px' }}>
            <span style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: '800', display: 'block' }}>Total Catalog Revenue</span>
            <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--ok)' }}>PKR {totalRevenueAll.toLocaleString()}</span>
          </div>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', padding: '10px 16px', borderRadius: '12px' }}>
            <span style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: '800', display: 'block' }}>Total Catalog Profit</span>
            <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--accent-text)' }}>PKR {totalProfitAll.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Search & Sort Controls Toolbar */}
      <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '16px', padding: '14px 18px', display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <input
          type="text"
          placeholder="Search products by name or size..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ width: isMobile ? '100%' : '320px', padding: '10px 14px', backgroundColor: 'var(--input)', border: `1px solid ${borderColor}`, borderRadius: '10px', color: textColor, fontSize: '14px', outline: 'none' }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: isMobile ? '100%' : 'auto', overflowX: 'auto' }}>
          <span style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: '700', whiteSpace: 'nowrap' }}>Sort By:</span>
          {[
            { key: 'revenue', label: 'Revenue' },
            { key: 'profit', label: 'Net Profit' },
            { key: 'units', label: 'Units Sold' },
            { key: 'margin', label: 'Margin %' },
          ].map((s) => (
            <button
              key={s.key}
              onClick={() => setSortBy(s.key as any)}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: 'bold',
                backgroundColor: sortBy === s.key ? 'var(--accent)' : 'transparent',
                color: sortBy === s.key ? '#fff' : 'var(--muted)',
                whiteSpace: 'nowrap',
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Product Analytics Table */}
      <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: isMobile ? '16px' : '24px', overflowX: 'auto' }}>
        {filteredProducts.length === 0 ? (
          <p style={{ fontSize: '14px', color: 'var(--muted)', textAlign: 'center', margin: '30px 0' }}>No matching products found.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', minWidth: '780px' }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${borderColor}`, textAlign: 'left', color: 'var(--muted)', fontSize: '13px' }}>
                <th style={{ padding: '12px' }}>Product Name</th>
                <th style={{ padding: '12px' }}>Size / Packing</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Repeat Orders</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Units Sold</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Total Sales (PKR)</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Net Profit (PKR)</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Profit Margin</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p: any, idx: number) => (
                <tr key={idx} style={{ borderBottom: `1px solid ${borderColor}` }}>
                  <td style={{ padding: '14px 12px', fontWeight: 'bold', color: textColor }}>{p.name}</td>
                  <td style={{ padding: '14px 12px', color: 'var(--muted)' }}>{p.size || 'N/A'}</td>
                  <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: 'bold', color: 'var(--warn)' }}>{p.repeatOrders || 0} orders</td>
                  <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: 'bold', color: 'var(--info)' }}>{p.unitsSold} units</td>
                  <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: '800', color: 'var(--ok)' }}>PKR {p.totalRevenue.toLocaleString()}</td>
                  <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: '800', color: 'var(--accent-text)' }}>PKR {p.totalProfit.toLocaleString()}</td>
                  <td style={{ padding: '14px 12px', textAlign: 'right' }}>
                    <span style={{ 
                      padding: '4px 10px', 
                      borderRadius: '20px', 
                      fontSize: '13px', 
                      fontWeight: 'bold',
                      backgroundColor: (p.profitMargin || 0) >= 40 ? 'rgba(52, 211, 153, 0.15)' : (p.profitMargin || 0) >= 20 ? 'rgba(251, 191, 36, 0.15)' : 'rgba(248, 113, 113, 0.15)',
                      color: (p.profitMargin || 0) >= 40 ? 'var(--ok)' : (p.profitMargin || 0) >= 20 ? 'var(--warn)' : 'var(--danger)'
                    }}>
                      {p.profitMargin || 0}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}