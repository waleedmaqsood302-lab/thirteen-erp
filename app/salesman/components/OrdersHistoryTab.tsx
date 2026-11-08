'use client';
import { useState } from 'react';

interface OrdersHistoryTabProps {
  myOrders: any[];
  products: any[];
  currentSalesman: any;
  cardBg: string;
  borderColor: string;
  textColor: string;
  inputBg: string;
  isMobile: boolean;
}

// Safe HTML Escape helper function to prevent XSS
const escapeHtml = (str: string) => {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

export default function OrdersHistoryTab({
  myOrders,
  products,
  currentSalesman,
  cardBg,
  borderColor,
  textColor,
  inputBg,
  isMobile,
}: OrdersHistoryTabProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOrders = myOrders.filter(o => 
    o.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    o.orderNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (o.contact && o.contact.includes(searchQuery))
  );

  function handlePrintInvoice(order: any) {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const prevBalance = myOrders
      .filter(o => 
        o.customerName.trim().toLowerCase() === order.customerName.trim().toLowerCase() &&
        new Date(o.createdAt).getTime() < new Date(order.createdAt || Date.now()).getTime()
      )
      .reduce((sum, o) => sum + Math.max(0, o.total - (o.paid || 0)), 0);

    const totalReceivables = order.total + prevBalance;
    const balanceDue = Math.max(0, totalReceivables - (order.paid || 0));

    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice - ${escapeHtml(order.orderNo)}</title>
          <style>
            @page { size: A4 portrait; margin: 10mm; }
            html, body { height: 100%; margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 12px; color: #111; background: #fff; -webkit-print-color-adjust: exact; }
            .invoice-box { box-sizing: border-box; min-height: 265mm; height: 100%; display: flex; flex-direction: column; justify-content: space-between; padding: 10px; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111; padding-bottom: 12px; margin-bottom: 15px; }
            .brand { font-size: 24px; font-weight: 900; letter-spacing: -0.5px; text-transform: uppercase; color: #000; }
            .brand-sub { font-size: 10px; font-weight: 600; color: #555; text-transform: uppercase; letter-spacing: 2px; margin-top: 2px; }
            .meta { text-align: right; font-size: 12px; color: #333; line-height: 1.5; }
            .client-section { display: flex; justify-content: space-between; margin-bottom: 20px; background: #f8fafc; padding: 12px 16px; border-radius: 6px; border: 1px solid #e2e8f0; }
            .bill-to-title { font-weight: 800; text-transform: uppercase; color: #64748b; font-size: 10px; letter-spacing: 0.5px; margin-bottom: 4px; }
            .main-content { flex: 1; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th { background: #f1f5f9; color: #334155; text-align: left; padding: 10px 10px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 2px solid #cbd5e1; }
            th.right, td.right { text-align: right; }
            td { padding: 10px 10px; border-bottom: 1px solid #e2e8f0; font-size: 12px; color: #1e293b; }
            .bottom-section { margin-top: auto; }
            .totals-container { display: flex; justify-content: flex-end; margin-bottom: 20px; }
            .totals { width: 320px; font-size: 12px; }
            .totals-row { display: flex; justify-content: space-between; padding: 6px 0; color: #475569; }
            .totals-row.bold { font-weight: 800; font-size: 14px; color: #0f172a; border-top: 2px solid #0f172a; border-bottom: 2px solid #0f172a; padding: 8px 0; margin-top: 4px; }
            .footer { text-align: center; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; margin-top: 10px; }
          </style>
        </head>
        <body>
          <div class="invoice-box">
            <div class="main-content">
              <div class="header">
                <div>
                  <div class="brand">THIRTEEN</div>
                  <div class="brand-sub">Cleaning Solutions</div>
                  <div style="font-size: 11px; color: #475569; margin-top: 6px; line-height: 1.4;">
                    <div>📍 Islamabad / Rawalpindi, Pakistan</div>
                    <div>📞 +92 346 0500536</div>
                    <div>✉️ thirteencleaningsolutions13@gmail.com</div>
                  </div>
                </div>
                <div class="meta">
                  <div><strong>NUMBER:</strong> ${escapeHtml(order.orderNo)}</div>
                  <div><strong>DATE:</strong> ${escapeHtml(new Date(order.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }))}</div>
                </div>
              </div>

              <div class="client-section">
                <div>
                  <div class="bill-to-title">Bill To:</div>
                  <div style="font-weight: 800; font-size: 15px; color: #0f172a; margin-bottom: 2px;">${escapeHtml(order.customerName)}</div>
                  <div style="color: #475569; font-size: 12px;">Phone: ${escapeHtml(order.contact || 'N/A')}</div>
                </div>
                <div style="text-align: right;">
                  <div class="bill-to-title">Salesman Assigned:</div>
                  <div style="font-weight: 700; font-size: 12px; color: #0f172a;">${escapeHtml(currentSalesman?.name || 'Authorized Representative')}</div>
                </div>
              </div>

              <table>
                <thead>
                  <tr>
                    <th>Description</th>
                    <th class="right">Quantity</th>
                    <th class="right">Unit Price</th>
                    <th class="right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  ${(order.items || []).map((i: any) => {
                    const matchedProd = products.find((p: any) => p.id === i.productId);
                    const prodName = matchedProd ? `${matchedProd.name} (${matchedProd.size})` : `Product Item`;
                    return `
                      <tr>
                        <td style="font-weight: 600;">${escapeHtml(prodName)}</td>
                        <td class="right">${escapeHtml(String(i.qty))}</td>
                        <td class="right">Rs ${Number(i.price).toLocaleString()}</td>
                        <td class="right" style="font-weight: 700;">Rs ${(i.qty * i.price).toLocaleString()}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>

            <div class="bottom-section">
              <div class="totals-container">
                <div class="totals">
                  <div class="totals-row">
                    <span>SUBTOTAL:</span>
                    <span style="font-weight: 700;">Rs ${Number(order.subtotal || order.total).toLocaleString()}</span>
                  </div>
                  ${order.discount > 0 ? `
                    <div class="totals-row" style="color: #d97706;">
                      <span>DISCOUNT:</span>
                      <span>- Rs ${Number(order.discount).toLocaleString()}</span>
                    </div>
                  ` : ''}
                  <div class="totals-row">
                    <span>CURRENT BILL TOTAL:</span>
                    <span style="font-weight: 700;">Rs ${Number(order.total).toLocaleString()}</span>
                  </div>
                  ${prevBalance > 0 ? `
                    <div class="totals-row" style="color: #d97706; font-weight: 700;">
                      <span>OUTSTANDING BALANCE:</span>
                      <span>Rs ${Number(prevBalance).toLocaleString()}</span>
                    </div>
                  ` : ''}
                  <div class="totals-row bold">
                    <span>TOTAL RECEIVABLES:</span>
                    <span>Rs ${Number(totalReceivables).toLocaleString()}</span>
                  </div>
                  <div class="totals-row" style="margin-top: 6px;">
                    <span>PAID NOW:</span>
                    <span style="font-weight: 700; color: #059669;">Rs ${Number(order.paid || 0).toLocaleString()}</span>
                  </div>
                  ${balanceDue > 0 ? `
                    <div class="totals-row" style="font-weight: 800; color: #d97706; font-size: 13px; border-top: 1px dashed #cbd5e1; padding-top: 6px; margin-top: 4px;">
                      <span>BALANCE DUE:</span>
                      <span>Rs ${Number(balanceDue).toLocaleString()}</span>
                    </div>
                  ` : ''}
                </div>
              </div>

              <div class="footer">
                Thank you for your business!
              </div>
            </div>
          </div>

          <script>window.onload = function() { window.print(); window.close(); }</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  }

  return (
    <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: isMobile ? '16px' : '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', gap: '12px', borderBottom: `1px solid ${borderColor}`, paddingBottom: '14px' }}>
        <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '800' }}>Booked Orders & Receipts</h3>
        <input 
          type="text" 
          value={searchQuery} 
          onChange={e => setSearchQuery(e.target.value)} 
          placeholder="Search orders..." 
          style={{ minHeight: '44px', padding: '10px 14px', borderRadius: '12px', border: `1px solid ${borderColor}`, backgroundColor: inputBg, color: textColor, fontSize: '14px', width: isMobile ? '100%' : '240px', boxSizing: 'border-box' }}
        />
      </div>

      {filteredOrders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '30px', color: 'var(--muted)', fontWeight: 'bold', fontSize: '14px' }}>
          No orders found.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', textAlign: 'left', minWidth: '550px' }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${borderColor}`, color: 'var(--muted)', fontSize: '13px' }}>
                <th style={{ padding: '12px' }}>Order #</th>
                <th style={{ padding: '12px' }}>Customer</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Total</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Balance Due</th>
                <th style={{ padding: '12px', textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map(o => {
                const due = Math.max(0, o.total - (o.paid || 0));
                return (
                  <tr key={o.id} style={{ borderBottom: `1px solid ${borderColor}` }}>
                    <td style={{ padding: '12px', fontWeight: 'bold', color: 'var(--accent-text)' }}>{o.orderNo}</td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontWeight: 'bold' }}>{o.customerName}</div>
                      <div style={{ fontSize: '13px', color: 'var(--muted)' }}>{o.contact}</div>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right', fontWeight: '800' }}>PKR {o.total.toLocaleString()}</td>
                    <td style={{ padding: '12px', textAlign: 'right', fontWeight: '800', color: 'var(--warn)' }}>PKR {due.toLocaleString()}</td>
                    <td style={{ padding: '12px', textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => handlePrintInvoice(o)}
                        style={{ backgroundColor: 'var(--input)', color: 'var(--text)', border: '1px solid var(--border)', minHeight: '40px', padding: '0 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}
                      >
                        🖨️ Receipt
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}