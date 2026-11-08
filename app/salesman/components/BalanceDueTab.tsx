'use client';
import { useState, useEffect } from 'react';
import { ReceiptField } from '../../components/ReceiptField';
import { PAYMENT_METHOD_OPTIONS } from '@/lib/constants';

interface BalanceDueTabProps {
  pendingBalanceDueOrders: any[];
  currentSalesman: any;
  onPaymentCollected: () => void;
  cardBg: string;
  borderColor: string;
  textColor: string;
  inputBg: string;
  isMobile: boolean;
  setSuccessModalMsg: (msg: string) => void;
}

export default function BalanceDueTab({
  pendingBalanceDueOrders,
  currentSalesman,
  onPaymentCollected,
  cardBg,
  borderColor,
  textColor,
  inputBg,
  isMobile,
  setSuccessModalMsg,
}: BalanceDueTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<any>(null);
  const [collectionAmount, setCollectionAmount] = useState<number>(0);
  const [collectionMethod, setCollectionMethod] = useState<string>('Cash');
  const [proofImage, setProofImage] = useState<string | undefined>(undefined);
  const [proofTx, setProofTx] = useState('');
  const [proofAcc, setProofAcc] = useState('');

  // Start every collection with empty proof fields
  useEffect(() => { setProofImage(undefined); setProofTx(''); setProofAcc(''); }, [selectedOrderForPayment?.id]);

  const filteredPendingOrders = pendingBalanceDueOrders.filter(o => 
    o.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    o.orderNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (o.contact && o.contact.includes(searchQuery))
  );

  async function handleCollectPaymentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOrderForPayment) return;

    const currentPaid = selectedOrderForPayment.paid || 0;
    const newTotalPaid = currentPaid + Number(collectionAmount);

    if (newTotalPaid > selectedOrderForPayment.total) {
      setSuccessModalMsg('Error: Paid amount cannot exceed total!');
      return;
    }

    try {
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          orderId: selectedOrderForPayment.id, 
          paid: newTotalPaid,
          paymentMethod: collectionMethod,
          ...(collectionMethod !== 'Cash' && proofTx.trim() ? { txId: proofTx } : {}),
          ...(collectionMethod !== 'Cash' && proofAcc.trim() ? { accountNo: proofAcc } : {}),
          // an order keeps ONE screenshot: only attach a new one if it has none yet
          ...(collectionMethod !== 'Cash' && proofImage && !selectedOrderForPayment.hasReceipt ? { receiptUrl: proofImage } : {}),
        }),
      });

      if (res.ok) {
        setSuccessModalMsg(`Payment Received Successfully via ${collectionMethod}!`);
        setSelectedOrderForPayment(null);
        setCollectionAmount(0);
        onPaymentCollected();
      } else {
        const err = await res.json().catch(() => ({}));
        setSuccessModalMsg('Error: ' + (err.error || 'Failed to update payment'));
      }
    } catch (err: any) {
      setSuccessModalMsg('Connection error: ' + err.message);
    }
  }

  return (
    <>
      <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: isMobile ? '16px' : '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', gap: '12px', borderBottom: `1px solid ${borderColor}`, paddingBottom: '14px' }}>
          <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '800' }}>Pending Payments & Balance Due</h3>
          <input 
            type="text" 
            value={searchQuery} 
            onChange={e => setSearchQuery(e.target.value)} 
            placeholder="Search dues..." 
            style={{ minHeight: '44px', padding: '10px 14px', borderRadius: '12px', border: `1px solid ${borderColor}`, backgroundColor: inputBg, color: textColor, fontSize: '14px', width: isMobile ? '100%' : '240px', boxSizing: 'border-box' }}
          />
        </div>

        {filteredPendingOrders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px', color: 'var(--muted)', fontWeight: 'bold', fontSize: '14px' }}>
            No pending balance dues match your search.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', textAlign: 'left', minWidth: '550px' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${borderColor}`, color: 'var(--muted)', fontSize: '13px' }}>
                  <th style={{ padding: '12px' }}>Order #</th>
                  <th style={{ padding: '12px' }}>Customer Name</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>Total</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>Balance Due</th>
                  <th style={{ padding: '12px', textAlign: 'center' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredPendingOrders.map(o => {
                  const due = Math.max(0, o.total - (o.paid || 0));
                  return (
                    <tr key={o.id} style={{ borderBottom: `1px solid ${borderColor}` }}>
                      <td style={{ padding: '12px', fontWeight: 'bold', color: 'var(--accent-text)' }}>{o.orderNo}</td>
                      <td style={{ padding: '12px', fontWeight: 'bold' }}>{o.customerName}</td>
                      <td style={{ padding: '12px', textAlign: 'right', fontWeight: '800' }}>PKR {o.total.toLocaleString()}</td>
                      <td style={{ padding: '12px', textAlign: 'right', fontWeight: '800', color: 'var(--warn)' }}>PKR {due.toLocaleString()}</td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrderForPayment(o);
                            setCollectionAmount(due);
                          }}
                          style={{ backgroundColor: 'var(--accent)', color: '#fff', border: 'none', minHeight: '40px', padding: '0 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}
                        >
                          Receive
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

      {/* PAYMENT COLLECTION MODAL */}
      {selectedOrderForPayment && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--overlay)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '16px', zIndex: 50 }}>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, borderRadius: '24px', maxWidth: '400px', width: '100%', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${borderColor}`, paddingBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '800' }}>Receive Payment</h3>
              <button 
                type="button"
                onClick={() => setSelectedOrderForPayment(null)}
                style={{ backgroundColor: inputBg, color: textColor, border: 'none', borderRadius: '50%', width: '36px', height: '36px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                ✕
              </button>
            </div>

            <div style={{ backgroundColor: inputBg, border: `1px solid ${borderColor}`, padding: '14px', borderRadius: '14px', fontSize: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div><span style={{ color: 'var(--muted)' }}>Customer:</span> <strong>{selectedOrderForPayment.customerName}</strong></div>
              <div><span style={{ color: 'var(--muted)' }}>Order #:</span> <strong style={{ color: 'var(--accent-text)' }}>{selectedOrderForPayment.orderNo}</strong></div>
              <div><span style={{ color: 'var(--muted)' }}>Balance Due:</span> <strong style={{ color: 'var(--warn)' }}>PKR {Math.max(0, selectedOrderForPayment.total - (selectedOrderForPayment.paid || 0)).toLocaleString()}</strong></div>
            </div>

            <form onSubmit={handleCollectPaymentSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--muted)', marginBottom: '6px' }}>Payment Method</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {PAYMENT_METHOD_OPTIONS.map(o => {
                    const active = collectionMethod === o.value;
                    return (
                      <button
                        key={o.value}
                        type="button"
                        onClick={() => setCollectionMethod(o.value)}
                        style={{ flex: '1 1 90px', minHeight: '44px', padding: '10px', borderRadius: '12px', fontSize: '14px', fontWeight: 'bold', border: `1px solid ${active ? 'var(--accent)' : borderColor}`, backgroundColor: active ? 'var(--accent)' : inputBg, color: active ? '#fff' : textColor, cursor: 'pointer' }}
                      >
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--muted)', marginBottom: '6px' }}>Enter Amount Received (PKR)</label>
                <input 
                  type="number" 
                  min="1" 
                  max={Math.max(0, selectedOrderForPayment.total - (selectedOrderForPayment.paid || 0))} 
                  inputMode="decimal"
                  value={collectionAmount} 
                  onChange={e => setCollectionAmount(Math.max(0, Number(e.target.value) || 0))} 
                  required 
                  style={{ width: '100%', minHeight: '44px', padding: '10px 14px', borderRadius: '12px', border: `1px solid ${borderColor}`, backgroundColor: inputBg, color: 'var(--ok)', fontWeight: '800', fontSize: '15px', boxSizing: 'border-box' }} 
                />
              </div>

              {collectionMethod !== 'Cash' && (
                <ReceiptField
                  receipt={proofImage} onReceipt={setProofImage}
                  txId={proofTx} onTxId={setProofTx}
                  accountNo={proofAcc} onAccountNo={setProofAcc}
                  expectedAmount={collectionAmount}
                  label={selectedOrderForPayment.hasReceipt ? 'Screenshot (only used to read the details; this order already has one saved)' : 'Payment screenshot (optional)'}
                  notify={(m) => setSuccessModalMsg(m)}
                  borderColor={borderColor} inputBg={inputBg} textColor={textColor}
                />
              )}

              <div style={{ display: 'flex', gap: '10px', paddingTop: '4px' }}>
                <button 
                  type="button" 
                  onClick={() => setSelectedOrderForPayment(null)}
                  style={{ flex: 1, minHeight: '44px', padding: '10px', borderRadius: '12px', border: `1px solid ${borderColor}`, backgroundColor: inputBg, color: textColor, fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  style={{ flex: 1, minHeight: '44px', padding: '10px', borderRadius: '12px', border: 'none', backgroundColor: 'var(--accent)', color: '#fff', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}
                >
                  Confirm & Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}