'use client';
import { useState, useMemo } from 'react';
import { ReceiptField } from '../../components/ReceiptField';

interface PaymentReceiptsTabProps {
  orders: any[];
  onOrderUpdated: () => void;
  cardBg: string;
  borderColor: string;
  textColor: string;
  inputBg: string;
  isMobile: boolean;
  setSuccessModalMsg: (msg: string) => void;
}

export default function PaymentReceiptsTab({
  orders,
  onOrderUpdated,
  cardBg,
  borderColor,
  textColor,
  inputBg,
  isMobile,
  setSuccessModalMsg,
}: PaymentReceiptsTabProps) {
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [receiptUrl, setReceiptUrl] = useState<string | undefined>(undefined);
  const [txId, setTxId] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Filter orders (only show pending or active orders where salesman can attach payment proof)
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const matchesSearch = 
        (o.orderNo || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (o.customerName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (o.contact || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [orders, searchQuery]);

  async function handleUploadReceipt(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOrder) {
      setSuccessModalMsg('Please select an order first.');
      return;
    }
    if (!receiptUrl) {
      setSuccessModalMsg('Please select or upload a payment screenshot.');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`/api/orders`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          orderId: selectedOrder.id,
          receiptUrl,
          // sent only when filled in, so nothing already stored is ever wiped
          ...(txId.trim() ? { txId } : {}),
          ...(accountNo.trim() ? { accountNo } : {}),
        }),
      });

      if (res.ok) {
        setSuccessModalMsg('Payment Receipt Uploaded Successfully!');
        setSelectedOrder(null);
        setReceiptUrl(undefined);
        setTxId('');
        setAccountNo('');
        onOrderUpdated();
      } else {
        const errData = await res.json().catch(() => ({}));
        setSuccessModalMsg(errData.error || 'Failed to upload receipt');
      }
    } catch (err: any) {
      setSuccessModalMsg('Connection error: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1.5fr', gap: '16px' }}>
      
      {/* Upload Form Section */}
      <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', height: 'fit-content' }}>
        <h3 style={{ margin: 0, fontSize: '17px', color: 'var(--text)', fontWeight: '700' }}>Upload Payment Receipt</h3>
        
        <form onSubmit={handleUploadReceipt} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Selected Order</label>
            <input 
              type="text" 
              value={selectedOrder ? `${selectedOrder.orderNo} - ${selectedOrder.customerName}` : 'No order selected (Click order from list )'} 
              readOnly 
              style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: selectedOrder ? textColor : 'var(--muted)', fontSize: '14px', boxSizing: 'border-box' }} 
            />
          </div>

          <ReceiptField
            receipt={receiptUrl}
            onReceipt={setReceiptUrl}
            txId={txId}
            onTxId={setTxId}
            accountNo={accountNo}
            onAccountNo={setAccountNo}
            expectedAmount={selectedOrder?.payments?.[selectedOrder.payments.length - 1]?.amount}
            label="Online payment screenshot"
            hint="The transaction ID is read from the screenshot. Please check it before submitting."
            notify={(m) => setSuccessModalMsg(m)}
            borderColor={borderColor} inputBg={inputBg} textColor={textColor}
          />

          <button 
            type="submit" 
            disabled={loading || !selectedOrder}
            style={{ width: '100%', minHeight: '44px', padding: '12px', backgroundColor: !selectedOrder ? 'var(--border)' : 'var(--accent)', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '800', cursor: !selectedOrder ? 'not-allowed' : 'pointer', fontSize: '14px', marginTop: '6px', opacity: !selectedOrder ? 0.5 : 1 }}
          >
            {loading ? 'Uploading...' : 'Submit Receipt to Admin'}
          </button>
        </form>
      </div>

      {/* Orders List for Selection */}
      <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', overflowX: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '17px', color: 'var(--text)', fontWeight: '700' }}>Select Order</h3>
          <span style={{ fontSize: '13px', color: 'var(--accent-text)', fontWeight: 'bold' }}>Total Orders: {filteredOrders.length}</span>
        </div>

        <input 
          type="text" 
          placeholder="Search order by #, customer name..." 
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          style={{ width: '100%', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', outline: 'none', boxSizing: 'border-box' }}
        />

        <div style={{ maxHeight: '400px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {filteredOrders.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--muted)', fontSize: '14px' }}>No orders found.</div>
          ) : (
            filteredOrders.map(o => {
              const isSelected = selectedOrder?.id === o.id;
              return (
                <div 
                  key={o.id}
                  onClick={() => setSelectedOrder(o)}
                  style={{ 
                    padding: '12px 16px', 
                    backgroundColor: isSelected ? 'var(--accent-soft)' : inputBg, 
                    border: `1px solid ${isSelected ? 'var(--accent-text)' : borderColor}`, 
                    borderRadius: '14px', 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span style={{ color: 'var(--accent-text)', fontWeight: 'bold', fontSize: '14px' }}>{o.orderNo}</span>
                      <span style={{ fontSize: '13px', color: 'var(--info)' }}>({o.paymentMethod || 'Cash'})</span>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', color: textColor }}>{o.customerName}</div>
                    <div style={{ fontSize: '13px', color: 'var(--muted)' }}>Amount: PKR {o.total.toLocaleString()}</div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                    {o.hasReceipt ? (
                      <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setPreviewImageUrl(`/api/orders/${o.id}/receipt`); }}
                        style={{ background: 'none', border: 'none', color: 'var(--ok)', fontSize: '13px', fontWeight: 'bold', textDecoration: 'underline', cursor: 'pointer' }}
                      >
                        View Slip
                      </button>
                    ) : (
                      <span style={{ fontSize: '13px', color: 'var(--danger)' }}>No Proof Yet</span>
                    )}
                    <span style={{ fontSize: '13px', padding: '2px 8px', backgroundColor: isSelected ? 'var(--accent)' : 'var(--border)', color: '#fff', borderRadius: '6px', fontWeight: 'bold' }}>
                      {isSelected ? 'Selected' : 'Select'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Lightbox Image Preview Modal */}
      {previewImageUrl && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--overlay)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100, padding: '24px' }}>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: '20px', maxWidth: '600px', width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, fontSize: '15px', color: textColor, fontWeight: '800' }}>Payment Receipt Preview</h4>
              <button onClick={() => setPreviewImageUrl(null)} style={{ background: 'none', border: 'none', color: textColor, fontSize: '18px', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#ffffff', borderRadius: '12px', padding: '8px', overflow: 'hidden', maxHeight: '70vh' }}>
              <img src={previewImageUrl} alt="Receipt Proof" style={{ maxWidth: '100%', maxHeight: '65vh', objectFit: 'contain', borderRadius: '8px' }} />
            </div>
            <button onClick={() => setPreviewImageUrl(null)} style={{ width: '100%', minHeight: '40px', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>Close Preview</button>
          </div>
        </div>
      )}

    </div>
  );
}