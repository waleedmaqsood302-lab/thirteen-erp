'use client';
import { useState, useMemo } from 'react';

interface CustomerLedgerTabProps {
  orders: any[];
  cardBg: string;
  borderColor: string;
  textColor: string;
  inputBg: string;
  isMobile: boolean;
}

export default function CustomerLedgerTab({
  orders,
  cardBg,
  borderColor,
  textColor,
  inputBg,
  isMobile,
}: CustomerLedgerTabProps) {
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [selectedCustomerName, setSelectedCustomerName] = useState<string | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Customer Ledger Aggregation
  const customerMap: { [key: string]: { name: string; contact: string; totalOrders: number; totalSales: number; totalPaid: number; totalDue: number; orders: any[] } } = {};

  orders.forEach(o => {
    const cName = (o.customerName || 'Walk-in Customer').trim();
    const cKey = cName.toLowerCase();
    if (!customerMap[cKey]) {
      customerMap[cKey] = {
        name: cName,
        contact: o.contact || 'N/A',
        totalOrders: 0,
        totalSales: 0,
        totalPaid: 0,
        totalDue: 0,
        orders: []
      };
    }
    customerMap[cKey].totalOrders += 1;
    customerMap[cKey].orders.push(o);
    customerMap[cKey].totalSales += (o.total || 0);
    customerMap[cKey].totalPaid += (o.paid || 0);
    customerMap[cKey].totalDue += Math.max(0, (o.total || 0) - (o.paid || 0));
    if (o.contact && customerMap[cKey].contact === 'N/A') {
      customerMap[cKey].contact = o.contact;
    }
  });

  const customerList = Object.values(customerMap);
  const filteredCustomers = customerList.filter(c =>
    c.name.toLowerCase().includes(customerSearchQuery.toLowerCase()) ||
    c.contact.includes(customerSearchQuery)
  );

  // Pagination calculations
  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage) || 1;
  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredCustomers.slice(start, start + itemsPerPage);
  }, [filteredCustomers, currentPage]);

  return (
    <>
      <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: isMobile ? '16px' : '24px', display: 'flex', flexDirection: 'column', gap: '16px', overflowX: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h3 style={{ margin: 0, fontSize: '17px', color: 'var(--text)', fontWeight: '700' }}>Customer Ledger & Khata History (Click to View)</h3>
          <span style={{ fontSize: '14px', color: 'var(--accent-text)', fontWeight: 'bold' }}>Total Customers: {filteredCustomers.length}</span>
        </div>

        <div>
          <input 
            type="text" 
            value={customerSearchQuery} 
            onChange={e => { setCustomerSearchQuery(e.target.value); setCurrentPage(1); }} 
            placeholder="Search customer name or phone..." 
            style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box', outline: 'none' }} 
          />
        </div>

        {paginatedCustomers.length === 0 ? (
          <p style={{ fontSize: '14px', color: 'var(--muted)', textAlign: 'center', margin: '20px 0' }}>No customer records found.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', minWidth: '600px' }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${borderColor}`, textAlign: 'left', color: 'var(--muted)', fontSize: '13px' }}>
                <th style={{ padding: '12px' }}>Customer / Store Name</th>
                <th style={{ padding: '12px' }}>Contact</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Total Orders</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Total Business</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Balance Due</th>
              </tr>
            </thead>
            <tbody>
              {paginatedCustomers.map((c, idx) => (
                <tr 
                  key={idx} 
                  onClick={() => setSelectedCustomerName(c.name)}
                  style={{ borderBottom: `1px solid ${borderColor}`, cursor: 'pointer' }}
                >
                  <td style={{ padding: '14px 12px', fontWeight: 'bold', color: 'var(--accent-text)', textDecoration: 'underline' }}>{c.name}</td>
                  <td style={{ padding: '14px 12px', color: 'var(--muted)' }}>{c.contact}</td>
                  <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: 'bold' }}>{c.totalOrders}</td>
                  <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: '800', color: 'var(--ok)' }}>PKR {c.totalSales.toLocaleString()}</td>
                  <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: '800', color: c.totalDue > 0 ? 'var(--warn)' : 'var(--ok)' }}>PKR {c.totalDue.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', paddingTop: '12px', borderTop: `1px solid ${borderColor}` }}>
            <span style={{ fontSize: '13px', color: 'var(--muted)' }}>Page {currentPage} of {totalPages}</span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                style={{ padding: '8px 14px', backgroundColor: currentPage === 1 ? 'var(--input)' : 'var(--accent)', color: currentPage === 1 ? 'var(--muted)' : '#fff', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 'bold', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', opacity: currentPage === 1 ? 0.5 : 1 }}
              >
                Previous
              </button>
              <button 
                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                style={{ padding: '8px 14px', backgroundColor: currentPage === totalPages ? 'var(--input)' : 'var(--accent)', color: currentPage === totalPages ? 'var(--muted)' : '#fff', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 'bold', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer', opacity: currentPage === totalPages ? 0.5 : 1 }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Customer Ledger Detail Modal */}
      {selectedCustomerName && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--overlay)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50, padding: '16px' }}>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: '24px', width: '100%', maxWidth: '750px', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${borderColor}`, paddingBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: textColor }}>Customer Ledger: {selectedCustomerName}</h3>
                <span style={{ fontSize: '13px', color: 'var(--muted)' }}>Complete purchase and payment history breakdown</span>
              </div>
              <button onClick={() => setSelectedCustomerName(null)} style={{ backgroundColor: inputBg, color: textColor, border: `1px solid ${borderColor}`, borderRadius: '50%', width: '36px', height: '36px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
            </div>

            {(() => {
              const cData = customerMap[selectedCustomerName.toLowerCase()];
              if (!cData) return null;
              return (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                    <div style={{ backgroundColor: inputBg, border: `1px solid ${borderColor}`, padding: '14px', borderRadius: '14px' }}>
                      <span style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold' }}>TOTAL ORDERS</span>
                      <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--accent-text)', marginTop: '4px' }}>{cData.totalOrders}</div>
                    </div>
                    <div style={{ backgroundColor: inputBg, border: `1px solid ${borderColor}`, padding: '14px', borderRadius: '14px' }}>
                      <span style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold' }}>TOTAL BUSINESS</span>
                      <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--ok)', marginTop: '4px' }}>PKR {cData.totalSales.toLocaleString()}</div>
                    </div>
                    <div style={{ backgroundColor: inputBg, border: `1px solid ${borderColor}`, padding: '14px', borderRadius: '14px' }}>
                      <span style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold' }}>BALANCE DUE</span>
                      <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--warn)', marginTop: '4px' }}>PKR {cData.totalDue.toLocaleString()}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '8px' }}>
                    <h4 style={{ fontSize: '13px', fontWeight: '800', color: 'var(--muted)', margin: 0 }}>Orders & Payment Breakdown</h4>
                    
                    {cData.orders.map((o: any) => {
                      const due = Math.max(0, o.total - (o.paid || 0));
                      return (
                        <div key={o.id} style={{ backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '16px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                            <div>
                              <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--accent-text)' }}>{o.orderNo}</span>
                              <span style={{ fontSize: '13px', color: 'var(--muted)', marginLeft: '10px' }}>{new Date(o.createdAt || Date.now()).toLocaleDateString()}</span>
                            </div>
                            <div style={{ display: 'flex', gap: '12px', fontSize: '13px' }}>
                              <span>Total: <strong>PKR {o.total.toLocaleString()}</strong></span>
                              <span style={{ color: 'var(--ok)' }}>Paid: <strong>PKR {(o.paid || 0).toLocaleString()}</strong></span>
                              <span style={{ color: due > 0 ? 'var(--warn)' : 'var(--ok)' }}>Due: <strong>PKR {due.toLocaleString()}</strong></span>
                            </div>
                          </div>

                          {/* Payment Transactions Breakdown List */}
                          <div style={{ backgroundColor: cardBg, borderRadius: '10px', padding: '10px', border: `1px solid ${borderColor}` }}>
                            <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--muted)', display: 'block', marginBottom: '6px' }}>Payment History Entries:</span>
                            {o.payments && o.payments.length > 0 ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {o.payments.map((p: any, pIdx: number) => (
                                  <div key={p.id || pIdx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', borderBottom: pIdx < o.payments.length - 1 ? `1px dashed ${borderColor}` : 'none', paddingBottom: '4px' }}>
                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                      <span style={{ backgroundColor: 'var(--accent)', color: '#fff', fontSize: '13px', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>{p.method}</span>
                                      <span style={{ color: 'var(--muted)', fontSize: '13px' }}>{new Date(p.createdAt).toLocaleDateString()} {new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    </div>
                                    <strong style={{ color: 'var(--ok)' }}>+ PKR {p.amount.toLocaleString()}</strong>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span style={{ fontSize: '13px', color: 'var(--muted)', fontStyle: 'italic' }}>No payment entries recorded.</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </>
  );
}