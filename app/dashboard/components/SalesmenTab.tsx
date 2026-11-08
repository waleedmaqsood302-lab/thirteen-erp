'use client';
import { useState } from 'react';

interface SalesmenTabProps {
  salesmanList: any[];
  orders: any[];
  onSalesmanCreated: () => void;
  setSuccessModalMsg: (msg: string) => void;
  cardBg: string;
  borderColor: string;
  textColor: string;
  inputBg: string;
  isMobile: boolean;
}

export default function SalesmenTab({
  salesmanList,
  orders,
  onSalesmanCreated,
  setSuccessModalMsg,
  cardBg,
  borderColor,
  textColor,
  inputBg,
  isMobile,
}: SalesmenTabProps) {
  const [salesmanSearchQuery, setSalesmanSearchQuery] = useState('');
  const [selectedSalesmanDetails, setSelectedSalesmanDetails] = useState<any | null>(null);

  // Add-salesman form (admin creates accounts; a temporary password is generated if left blank)
  const [showForm, setShowForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<{ email: string; password: string } | null>(null);

  async function handleCreateSalesman(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch('/api/salesman', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName, email: newEmail, phone: newPhone, password: newPassword || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSuccessModalMsg('Error: ' + (data.error || 'Could not create the account'));
        return;
      }
      setCreatedCreds({ email: data.email, password: data.temporaryPassword || newPassword });
      setNewName(''); setNewEmail(''); setNewPhone(''); setNewPassword('');
      setShowForm(false);
      onSalesmanCreated();
      setSuccessModalMsg(`Account created for ${data.name}.`);
    } catch (err: any) {
      setSuccessModalMsg('Connection error: ' + err.message);
    } finally {
      setSaving(false);
    }
  }

  const fieldStyle: React.CSSProperties = { width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px' };

  const filteredSalesmen = salesmanList.filter(s =>
    s.name?.toLowerCase().includes(salesmanSearchQuery.toLowerCase()) ||
    (s.phone && s.phone.includes(salesmanSearchQuery)) ||
    s.email?.toLowerCase().includes(salesmanSearchQuery.toLowerCase())
  );

  return (
    <>
      <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: isMobile ? '16px' : '24px', display: 'flex', flexDirection: 'column', gap: '16px', overflowX: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>Salesmen <span style={{ color: 'var(--muted)', fontWeight: 500, fontSize: '14px' }}>({salesmanList.length}) · tap one to see their sales</span></h3>
          <button type="button" onClick={() => setShowForm(v => !v)} style={{ minHeight: '44px', padding: '0 18px', borderRadius: '12px', border: 'none', backgroundColor: 'var(--accent)', color: '#fff', fontWeight: 700, fontSize: '14px', cursor: 'pointer' }}>
            {showForm ? 'Close' : '+ Add salesman'}
          </button>
        </div>

        {createdCreds && (
          <div role="status" style={{ border: '1px solid var(--warn)', backgroundColor: 'var(--warn-soft)', borderRadius: '14px', padding: '14px', fontSize: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <strong>Share these login details now. The password will not be shown again.</strong>
            <span>Email: <code>{createdCreds.email}</code></span>
            <span>Password: <code>{createdCreds.password}</code></span>
            <button type="button" onClick={() => setCreatedCreds(null)} style={{ alignSelf: 'flex-start', minHeight: '40px', padding: '0 14px', borderRadius: '10px', border: `1px solid ${borderColor}`, backgroundColor: inputBg, color: textColor, fontWeight: 600, cursor: 'pointer' }}>I have saved it</button>
          </div>
        )}

        {showForm && (
          <form onSubmit={handleCreateSalesman} style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: '12px', padding: '16px', border: `1px solid ${borderColor}`, borderRadius: '16px', backgroundColor: inputBg }}>
            <input style={fieldStyle} placeholder="Full name" value={newName} onChange={e => setNewName(e.target.value)} required aria-label="Full name" />
            <input style={fieldStyle} type="email" placeholder="Email (used to sign in)" value={newEmail} onChange={e => setNewEmail(e.target.value)} required aria-label="Email" />
            <input style={fieldStyle} placeholder="Phone (optional)" value={newPhone} onChange={e => setNewPhone(e.target.value)} aria-label="Phone" />
            <input style={fieldStyle} type="text" placeholder="Password (leave blank to generate one)" value={newPassword} onChange={e => setNewPassword(e.target.value)} minLength={8} autoComplete="off" aria-label="Password" />
            <button type="submit" disabled={saving} style={{ gridColumn: '1 / -1', minHeight: '46px', borderRadius: '12px', border: 'none', backgroundColor: 'var(--accent)', color: '#fff', fontWeight: 700, fontSize: '15px', cursor: 'pointer', opacity: saving ? .7 : 1 }}>
              {saving ? 'Creating…' : 'Create account'}
            </button>
          </form>
        )}
        <div>
          <input 
            type="text" 
            value={salesmanSearchQuery} 
            onChange={e => setSalesmanSearchQuery(e.target.value)} 
            placeholder="Search salesman by name, phone or email..." 
            style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} 
          />
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', minWidth: '550px' }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${borderColor}`, textAlign: 'left', color: 'var(--muted)', fontSize: '13px' }}>
              <th style={{ padding: '12px' }}>Name</th>
              <th style={{ padding: '12px' }}>Email</th>
              <th style={{ padding: '12px' }}>Phone</th>
              <th style={{ padding: '12px', textAlign: 'right' }}>Total Orders</th>
            </tr>
          </thead>
          <tbody>
            {filteredSalesmen.map(s => {
              const sOrders = orders.filter(o => o.salesmanId === s.id);
              const sSalesTotal = sOrders.reduce((sum, o) => sum + o.total, 0);
              return (
                <tr 
                  key={s.id} 
                  onClick={() => setSelectedSalesmanDetails({ salesman: s, orders: sOrders, totalSales: sSalesTotal })}
                  style={{ borderBottom: `1px solid ${borderColor}`, cursor: 'pointer' }}
                >
                  <td style={{ padding: '14px 12px', fontWeight: 'bold', color: 'var(--accent-text)', textDecoration: 'underline' }}>{s.name}</td>
                  <td style={{ padding: '14px 12px', color: 'var(--muted)' }}>{s.email}</td>
                  <td style={{ padding: '14px 12px', color: 'var(--info)' }}>{s.phone || 'N/A'}</td>
                  <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: '800', color: 'var(--ok)' }}>{sOrders.length} Orders (PKR {sSalesTotal.toLocaleString()})</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Salesman Details Modal */}
      {selectedSalesmanDetails && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--overlay)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50, padding: '16px' }}>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: '24px', width: '100%', maxWidth: '650px', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${borderColor}`, paddingBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: textColor }}>Salesman: {selectedSalesmanDetails.salesman.name}</h3>
                <span style={{ fontSize: '13px', color: 'var(--muted)' }}>{selectedSalesmanDetails.salesman.email}</span>
              </div>
              <button onClick={() => setSelectedSalesmanDetails(null)} style={{ backgroundColor: inputBg, color: textColor, border: `1px solid ${borderColor}`, borderRadius: '50%', width: '36px', height: '36px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
              <div style={{ backgroundColor: inputBg, border: `1px solid ${borderColor}`, padding: '14px', borderRadius: '14px' }}>
                <span style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold' }}>TOTAL ORDERS</span>
                <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--accent-text)', marginTop: '4px' }}>{selectedSalesmanDetails.orders.length}</div>
              </div>
              <div style={{ backgroundColor: inputBg, border: `1px solid ${borderColor}`, padding: '14px', borderRadius: '14px' }}>
                <span style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold' }}>REVENUE</span>
                <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--ok)', marginTop: '4px' }}>PKR {selectedSalesmanDetails.totalSales.toLocaleString()}</div>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', minWidth: '400px' }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${borderColor}`, textAlign: 'left', color: 'var(--muted)', fontSize: '13px' }}>
                    <th style={{ padding: '10px' }}>Order #</th>
                    <th style={{ padding: '10px' }}>Customer</th>
                    <th style={{ padding: '10px', textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSalesmanDetails.orders.map((o: any) => (
                    <tr key={o.id} style={{ borderBottom: `1px solid ${borderColor}` }}>
                      <td style={{ padding: '12px 10px', color: 'var(--accent-text)', fontWeight: 'bold' }}>{o.orderNo}</td>
                      <td style={{ padding: '12px 10px', fontWeight: 'bold' }}>{o.customerName}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'right', fontWeight: '800', color: 'var(--ok)' }}>PKR {o.total.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}