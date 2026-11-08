'use client';
import { useState } from 'react';
import { PAYMENT_METHOD_OPTIONS } from '@/lib/constants';
import { ProductPicker, Stepper } from './ProductPicker';
import { ReceiptField } from '../../components/ReceiptField';

interface POSOrderTabProps {
  products: any[];
  myOrders: any[];
  currentSalesman: any;
  onOrderSuccess: () => void;
  cardBg: string;
  borderColor: string;
  textColor: string;
  inputBg: string;
  isMobile: boolean;
  setSuccessModalMsg: (msg: string) => void;
}

export default function POSOrderTab({
  products,
  myOrders,
  currentSalesman,
  onOrderSuccess,
  cardBg,
  borderColor,
  textColor,
  inputBg,
  isMobile,
  setSuccessModalMsg,
}: POSOrderTabProps) {
  const [cart, setCart] = useState([{ productId: '', qty: 1 }]);
  const [customer, setCustomer] = useState('');
  const [contact, setContact] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paid, setPaid] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [receipt, setReceipt] = useState<string | undefined>(undefined);
  const [txId, setTxId] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const needsProof = paymentMethod !== 'Cash' && paid > 0;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const uniqueCustomers = Array.from(
    new Map(
      myOrders
        .filter(o => o.customerName && o.customerName.trim() !== '')
        .map(o => [o.customerName.trim().toLowerCase(), { name: o.customerName, contact: o.contact || '' }])
    ).values()
  );

  const filteredCustomers = customer.trim() && showSuggestions
    ? uniqueCustomers.filter(c => c.name.toLowerCase().includes(customer.toLowerCase()) || c.contact.includes(customer))
    : [];

  function handleRemoveItem(index: number) {
    const updatedCart = cart.filter((_, i) => i !== index);
    setCart(updatedCart);
  }

  const subtotal = cart.reduce((sum, item) => {
    const prod = products.find(p => p.id === item.productId);
    return sum + (prod ? prod.price * item.qty : 0);
  }, 0);
  const grandTotal = Math.max(0, subtotal - discount);

  const customerPreviousBalance = (customer.trim() || contact.trim())
    ? myOrders
        .filter(o => {
          const matchName = customer.trim() && o.customerName && o.customerName.trim().toLowerCase() === customer.trim().toLowerCase();
          const matchPhone = contact.trim() && o.contact && o.contact.trim() === contact.trim();
          return matchName || matchPhone;
        })
        .reduce((sum, o) => sum + Math.max(0, o.total - (o.paid || 0)), 0)
    : 0;

  // `paid` applies to THIS bill only (the server rejects paid > bill total).
  // Earlier dues are collected from the "Dues" tab so every payment is recorded against its own order.
  const balanceThisBill = Math.max(0, grandTotal - paid);
  const totalOwedAfterSale = customerPreviousBalance + balanceThisBill;

  async function handleOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentSalesman || isSubmitting) return;

    setIsSubmitting(true);

    // Only ids and quantities are sent; the server looks up prices itself.
    const items = cart.map(c => ({ productId: c.productId, qty: c.qty }));

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customer,
          contact,
          items,
          discount,
          paid,
          paymentMethod,
          ...(needsProof && receipt ? { receiptUrl: receipt } : {}),
          ...(needsProof && txId.trim() ? { txId } : {}),
          ...(needsProof && accountNo.trim() ? { accountNo } : {}),
        }),
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        setSuccessModalMsg(`Order ${data?.order?.orderNo ?? ''} booked successfully!`.replace('  ', ' '));
        setCart([{ productId: '', qty: 1 }]);
        setCustomer('');
        setContact('');
        setDiscount(0);
        setPaid(0);
        setPaymentMethod('Cash');
        setReceipt(undefined);
        setTxId('');
        setAccountNo('');
        onOrderSuccess();
      } else {
        const err = await res.json().catch(() => ({}));
        setSuccessModalMsg('Error: ' + (err.error || 'Could not book the order'));
      }
    } catch (err: any) {
      setSuccessModalMsg('Connection error: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: isMobile ? '16px' : '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ borderBottom: `1px solid ${borderColor}`, paddingBottom: '12px' }}>
        <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '800' }}>Book New Customer Order (POS)</h3>
        <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: 'var(--muted)' }}>Select products and enter customer details with automatic previous balance carry forward.</p>
      </div>
      
      <form onSubmit={handleOrderSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: '12px', position: 'relative' }}>
          
          <div style={{ position: 'relative' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--muted)', marginBottom: '6px' }}>Customer / Store Name</label>
            <input 
              type="text" 
              value={customer} 
              onChange={e => {
                setCustomer(e.target.value);
                setShowSuggestions(true);
              }} 
              required 
              placeholder="e.g. Thirteen Cleaning Solutions" 
              style={{ width: '100%', minHeight: '44px', padding: '10px 14px', borderRadius: '12px', border: `1px solid ${borderColor}`, backgroundColor: inputBg, color: textColor, fontSize: '14px', boxSizing: 'border-box' }} 
            />
            {filteredCustomers.length > 0 && (
              <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: cardBg, border: `1px solid ${borderColor}`, borderRadius: '12px', marginTop: '4px', zIndex: 10, maxHeight: '180px', overflowY: 'auto', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.3)' }}>
                {filteredCustomers.map((c, idx) => (
                  <div 
                    key={idx} 
                    onClick={() => {
                      setCustomer(c.name);
                      setContact(c.contact);
                      setShowSuggestions(false);
                    }}
                    style={{ padding: '12px 14px', fontSize: '14px', cursor: 'pointer', borderBottom: `1px solid ${borderColor}`, color: textColor }}
                  >
                    <strong>{c.name}</strong> <span style={{ color: 'var(--muted)' }}>({c.contact})</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--muted)', marginBottom: '6px' }}>Phone Number</label>
            <input type="text" value={contact} onChange={e => setContact(e.target.value)} required placeholder="0300..." style={{ width: '100%', minHeight: '44px', padding: '10px 14px', borderRadius: '12px', border: `1px solid ${borderColor}`, backgroundColor: inputBg, color: textColor, fontSize: '14px', boxSizing: 'border-box' }} />
          </div>
        </div>

        {customerPreviousBalance > 0 && (
          <div style={{ backgroundColor: 'var(--warn-soft)', border: '1px solid var(--warn)', color: 'var(--warn)', padding: '14px', borderRadius: '12px', fontSize: '13px', fontWeight: 'bold', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Customer Outstanding Balance:</span>
            <span style={{ fontSize: '15px', fontWeight: '800' }}>PKR {customerPreviousBalance.toLocaleString()}</span>
          </div>
        )}

        <div style={{ borderTop: `1px solid ${borderColor}`, borderBottom: `1px solid ${borderColor}`, padding: '16px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--muted)' }}>Select Items & Stock</span>
            <button type="button" onClick={() => setCart([...cart, { productId: '', qty: 1 }])} style={{ minHeight: '44px', padding: '0 16px', backgroundColor: 'var(--ok-soft)', color: 'var(--ok)', border: 'none', borderRadius: '12px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+ Add Item</button>
          </div>

          {cart.map((c, idx) => {
            const selectedProd = products.find(p => p.id === c.productId);
            return (
              <div key={idx} style={{ backgroundColor: inputBg, border: `1px solid ${borderColor}`, padding: '12px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '8px', boxSizing: 'border-box', width: '100%' }}>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? (cart.length > 1 ? '1fr 48px' : '1fr') : (cart.length > 1 ? '1fr 140px 48px' : '1fr 140px'), gap: '10px', width: '100%', boxSizing: 'border-box', alignItems: 'center' }}>
                  <div style={{ gridColumn: isMobile ? '1 / -1' : 'auto', position: 'relative', minWidth: 0 }}>
                  <ProductPicker
                    products={products}
                    value={c.productId}
                    takenIds={cart.map(x => x.productId)}
                    onChange={(id) => { const nc = [...cart]; nc[idx] = { ...nc[idx], productId: id, qty: 1 }; setCart(nc); }}
                    borderColor={borderColor} inputBg={inputBg} cardBg={cardBg} textColor={textColor}
                  />
                  </div>
                  <Stepper
                    value={c.qty}
                    max={selectedProd ? selectedProd.stock : undefined}
                    onChange={(q) => { const nc = [...cart]; nc[idx] = { ...nc[idx], qty: q }; setCart(nc); }}
                    borderColor={borderColor} inputBg={inputBg} textColor={textColor}
                  />
                  
                  {cart.length > 1 && (
                    <button 
                      type="button" 
                      onClick={() => handleRemoveItem(idx)}
                      style={{ backgroundColor: 'var(--danger-soft)', color: 'var(--danger)', border: 'none', minHeight: '44px', minWidth: '44px', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      title="Remove Item"
                    >
                      ✕
                    </button>
                  )}
                </div>
                {selectedProd && (
                  <span style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold' }}>
                    Available Stock: <strong style={{ color: selectedProd.stock < 5 ? 'var(--danger)' : 'var(--ok)' }}>{selectedProd.stock} units</strong>
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--muted)', marginBottom: '6px' }}>Payment Mode</label>
            <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} style={{ width: '100%', minHeight: '44px', padding: '10px 12px', borderRadius: '12px', border: `1px solid ${borderColor}`, backgroundColor: inputBg, color: textColor, fontWeight: 'bold', fontSize: '14px' }}>
              {PAYMENT_METHOD_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--muted)', marginBottom: '6px' }}>Discount (PKR)</label>
            <input 
              type="number" 
              min="0" 
              max={subtotal}
              value={discount} 
              onChange={e => {
                const val = Number(e.target.value);
                setDiscount(val > subtotal ? subtotal : val);
              }} 
              style={{ width: '100%', minHeight: '44px', padding: '10px 14px', borderRadius: '12px', border: `1px solid ${borderColor}`, backgroundColor: inputBg, color: 'var(--warn)', fontWeight: 'bold', fontSize: '14px', boxSizing: 'border-box' }} 
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--muted)', marginBottom: '6px' }}>Paid Amount (PKR)</label>
            <input type="number" min="0" max={grandTotal} inputMode="decimal" value={paid} onChange={e => { const v = Math.max(0, Number(e.target.value) || 0); setPaid(Math.min(v, grandTotal)); }} style={{ width: '100%', minHeight: '44px', padding: '10px 14px', borderRadius: '12px', border: `1px solid ${borderColor}`, backgroundColor: inputBg, color: 'var(--ok)', fontWeight: 'bold', fontSize: '14px', boxSizing: 'border-box' }} />
          </div>
        </div>

        {needsProof && (
          <div style={{ border: `1px solid ${borderColor}`, borderRadius: '16px', padding: '16px', backgroundColor: inputBg }}>
            <ReceiptField
              receipt={receipt} onReceipt={setReceipt}
              txId={txId} onTxId={setTxId}
              accountNo={accountNo} onAccountNo={setAccountNo}
              expectedAmount={paid}
              label={`${paymentMethod} payment screenshot (optional)`}
              hint="Attach the customer's payment screenshot so the admin can verify it."
              notify={(m) => setSuccessModalMsg(m)}
              borderColor={borderColor} inputBg={cardBg} textColor={textColor}
            />
          </div>
        )}

        <div style={{ backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', fontWeight: 'bold' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: textColor }}>
            <span>Current Bill Total:</span>
            <span style={{ fontSize: '15px' }}>PKR {grandTotal.toLocaleString()}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ok)' }}>
            <span>Paid Now:</span>
            <span style={{ fontSize: '15px' }}>PKR {paid.toLocaleString()}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--warn)', borderTop: `1px solid ${borderColor}`, paddingTop: '8px', marginTop: '4px' }}>
            <span>Balance Due (this bill):</span>
            <span style={{ fontSize: '16px', fontWeight: '800' }}>PKR {balanceThisBill.toLocaleString()}</span>
          </div>
          {customerPreviousBalance > 0 && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)', fontWeight: 'normal' }}>
                <span>Earlier dues (collect in Dues tab):</span>
                <span>PKR {customerPreviousBalance.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: textColor }}>
                <span>Customer will owe in total:</span>
                <span style={{ fontSize: '15px' }}>PKR {totalOwedAfterSale.toLocaleString()}</span>
              </div>
            </>
          )}
        </div>

        <button 
          type="submit" 
          disabled={isSubmitting}
          style={{ 
            width: '100%', 
            minHeight: '48px', 
            padding: '14px', 
            backgroundColor: isSubmitting ? 'var(--border)' : 'var(--accent)', 
            color: '#fff', 
            border: 'none', 
            borderRadius: '14px', 
            fontWeight: '800', 
            fontSize: '14px', 
            
            
            cursor: isSubmitting ? 'not-allowed' : 'pointer',
            opacity: isSubmitting ? 0.7 : 1 
          }}
        >
          {isSubmitting ? 'Processing Order...' : 'Complete Sale & Book Order'}
        </button>
      </form>
    </div>
  );
}
