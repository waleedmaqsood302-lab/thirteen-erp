'use client';
import { useState, useMemo } from 'react';
import { compressImage } from '@/lib/format';
import { Icon } from '../../components/Icon';

interface ExpenseTabProps {
  expenses: any[];
  onExpenseAdded: () => void;
  onExport?: () => void;
  cardBg: string;
  borderColor: string;
  textColor: string;
  inputBg: string;
  isMobile: boolean;
  setSuccessModalMsg: (msg: string) => void;
}

export default function ExpenseTab({
  expenses,
  onExpenseAdded,
  onExport,
  cardBg,
  borderColor,
  textColor,
  inputBg,
  isMobile,
  setSuccessModalMsg,
}: ExpenseTabProps) {
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState<number | ''>('');
  const [expCategory, setExpCategory] = useState('Raw Materials');
  const [expDate, setExpDate] = useState('');
  const [expReceiptUrl, setExpReceiptUrl] = useState(''); // Vendor bill Base64 / receipt state

  // State for Lightbox Image Preview Modal
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  // Search, Filter & Pagination states
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const filteredExpenses = useMemo(() => {
    return expenses.filter(e => {
      const title = (e.desc || e.title || '').toLowerCase();
      const matchesSearch = title.includes(searchQuery.toLowerCase());
      
      let matchesCategory = true;
      if (categoryFilter !== 'ALL') {
        matchesCategory = (e.category || '').toLowerCase() === categoryFilter.toLowerCase();
      }

      return matchesSearch && matchesCategory;
    });
  }, [expenses, searchQuery, categoryFilter]);

  const totalPages = Math.ceil(filteredExpenses.length / itemsPerPage) || 1;
  const paginatedExpenses = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredExpenses.slice(start, start + itemsPerPage);
  }, [filteredExpenses, currentPage]);

  async function handleCreateExpense(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title: expTitle, 
          amount: expAmount, 
          category: expCategory,
          date: expDate || undefined,
          receiptUrl: expReceiptUrl || undefined // Sent to backend API
        }),
      });
      if (res.ok) {
        setSuccessModalMsg('Expense Recorded Successfully!');
        setExpTitle(''); 
        setExpAmount(''); 
        setExpCategory('Raw Materials'); 
        setExpDate('');
        setExpReceiptUrl('');
        onExpenseAdded();
      } else {
        const errData = await res.json().catch(() => ({}));
        setSuccessModalMsg(errData.error || 'Failed to record expense');
      }
    } catch (err: any) {
      setSuccessModalMsg('Connection error: ' + err.message);
    }
  }

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function deleteExpense(id: string) {
    try {
      const res = await fetch(`/api/expenses?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) {
        setConfirmDeleteId(null);
        setSuccessModalMsg('Expense deleted.');
        onExpenseAdded();
      } else {
        const err = await res.json().catch(() => ({}));
        setSuccessModalMsg('Error: ' + (err.error || 'Could not delete the expense'));
      }
    } catch (err: any) {
      setSuccessModalMsg('Connection error: ' + err.message);
    }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 2fr', gap: '16px' }}>
      {/* Record Expense Form */}
      <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ margin: 0, fontSize: '17px', color: 'var(--text)', fontWeight: '700' }}>Record Business Expense</h3>
        <form onSubmit={handleCreateExpense} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Expense Title</label>
            <input 
              type="text" 
              value={expTitle} 
              onChange={e => setExpTitle(e.target.value)} 
              required 
              placeholder="e.g. Utility Bills / Raw Materials" 
              style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} 
            />
          </div>
          <div>
            <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Category</label>
            <select 
              value={expCategory} 
              onChange={e => setExpCategory(e.target.value)} 
              style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', fontWeight: 'bold', boxSizing: 'border-box' }}
            >
              <option value="Raw Materials">Raw Materials</option>
              <option value="Packaging">Packaging</option>
              <option value="Transport">Transport / Delivery</option>
              <option value="Utility / Other">Utility / Other</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Amount (PKR)</label>
            <input 
              type="number" 
              value={expAmount} 
              onChange={e => setExpAmount(Number(e.target.value))} 
              required 
              placeholder="0" 
              style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} 
            />
          </div>
          <div>
            <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Expense Date (Optional)</label>
            <input 
              type="date" 
              value={expDate} 
              onChange={e => setExpDate(e.target.value)} 
              style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} 
            />
          </div>

          {/* Direct File Upload Input for Vendor Bill / Receipt */}
          <div>
            <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Upload Vendor Bill / Receipt (Tax Proof)</label>
            <input 
              type="file" 
              accept="image/*"
              onChange={async e => {
                const file = e.target.files?.[0];
                if (!file) return;
                try { setExpReceiptUrl(await compressImage(file)); }
                catch (err: any) { setSuccessModalMsg('Error: ' + err.message); }
              }} 
              style={{ width: '100%', padding: '8px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '13px', boxSizing: 'border-box', cursor: 'pointer' }} 
            />
            {expReceiptUrl && (
              <span style={{ fontSize: '13px', color: 'var(--ok)', marginTop: '4px', display: 'block' }}>✓ Bill screenshot selected & ready</span>
            )}
          </div>

          <button 
            type="submit" 
            style={{ width: '100%', minHeight: '44px', padding: '12px', backgroundColor: 'var(--danger-fill)', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '800', cursor: 'pointer', fontSize: '14px', marginTop: '6px' }}
          >
            Save Expense
          </button>
        </form>
      </div>

      {/* Expense Records Table with Search, Filter & Pagination */}
      <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', overflowX: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h3 style={{ margin: 0, fontSize: '17px', color: 'var(--text)', fontWeight: '700' }}>Expense Records</h3>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: '14px', color: 'var(--muted)', fontWeight: 600 }}>{filteredExpenses.length} of {expenses.length}</span>
            {onExport && <button type="button" onClick={onExport} style={{ minHeight: 40, padding: '0 14px', borderRadius: 12, border: `1px solid ${borderColor}`, background: inputBg, color: textColor, fontWeight: 600, fontSize: 14, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="download" size={16} />Export CSV</button>}
          </span>
        </div>

        {/* Search & Category Filter Controls */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <input 
            type="text" 
            placeholder="Search expense title..." 
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            style={{ flex: 1, minWidth: '180px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', outline: 'none' }}
          />
          <select 
            value={categoryFilter}
            onChange={e => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
            style={{ padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', fontWeight: 'bold', outline: 'none' }}
          >
            <option value="ALL">All Categories</option>
            <option value="Raw Materials">Raw Materials</option>
            <option value="Packaging">Packaging</option>
            <option value="Transport">Transport / Delivery</option>
            <option value="Utility / Other">Utility / Other</option>
          </select>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', minWidth: '520px' }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${borderColor}`, textAlign: 'left', color: 'var(--muted)', fontSize: '13px' }}>
              <th style={{ padding: '12px' }}>Date</th>
              <th style={{ padding: '12px' }}>Title</th>
              <th style={{ padding: '12px' }}>Category</th>
              <th style={{ padding: '12px' }}>Receipt</th>
              <th style={{ padding: '12px', textAlign: 'right' }}>Amount</th>
              <th style={{ padding: '12px', width: '56px' }}><span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {paginatedExpenses.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: 'var(--muted)' }}>No expenses found matching your filter.</td>
              </tr>
            ) : (
              paginatedExpenses.map(e => (
                <tr key={e.id} style={{ borderBottom: `1px solid ${borderColor}` }}>
                  <td style={{ padding: '14px 12px', color: 'var(--muted)' }}>
                    {e.date ? new Date(e.date).toLocaleDateString() : 'N/A'}
                  </td>
                  <td style={{ padding: '14px 12px', fontWeight: 'bold' }}>{e.desc || e.title || 'N/A'}</td>
                  <td style={{ padding: '14px 12px', color: 'var(--muted)' }}>{e.category}</td>
                  <td style={{ padding: '14px 12px' }}>
                    {e.hasReceipt ? (
                      <button 
                        type="button"
                        onClick={() => setPreviewImageUrl(`/api/expenses/${e.id}/receipt`)} 
                        style={{ background: 'none', border: 'none', color: 'var(--info)', fontWeight: 'bold', textDecoration: 'underline', fontSize: '13px', cursor: 'pointer', padding: 0 }}
                      >
                        View Bill
                      </button>
                    ) : (
                      <span style={{ color: 'var(--muted)', fontSize: '13px' }}>No Bill</span>
                    )}
                  </td>
                  <td style={{ padding: '14px 12px', textAlign: 'right', color: 'var(--danger)', fontWeight: '800' }}>PKR {e.amount.toLocaleString()}</td>
                  <td style={{ padding: '8px 12px', textAlign: 'right' }}>
                    {confirmDeleteId === e.id ? (
                      <span style={{ display: 'inline-flex', gap: '6px' }}>
                        <button type="button" onClick={() => deleteExpense(e.id)} style={{ minHeight: '36px', padding: '0 10px', borderRadius: '8px', border: 'none', backgroundColor: 'var(--danger-fill)', color: '#fff', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>Delete</button>
                        <button type="button" onClick={() => setConfirmDeleteId(null)} style={{ minHeight: '36px', padding: '0 10px', borderRadius: '8px', border: `1px solid ${borderColor}`, backgroundColor: inputBg, color: textColor, fontSize: '13px', cursor: 'pointer' }}>Keep</button>
                      </span>
                    ) : (
                      <button type="button" onClick={() => setConfirmDeleteId(e.id)} aria-label={`Delete expense ${e.desc || ''}`} title="Delete" style={{ minHeight: '36px', minWidth: '36px', borderRadius: '8px', border: `1px solid ${borderColor}`, backgroundColor: 'transparent', color: 'var(--danger)', cursor: 'pointer', fontSize: '14px' }}></button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', paddingTop: '12px', borderTop: `1px solid ${borderColor}` }}>
            <span style={{ fontSize: '13px', color: 'var(--muted)' }}>Page {currentPage} of {totalPages}</span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                style={{ padding: '8px 14px', backgroundColor: currentPage === 1 ? 'var(--input)' : 'var(--danger-fill)', color: currentPage === 1 ? 'var(--muted)' : '#fff', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 'bold', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', opacity: currentPage === 1 ? 0.5 : 1 }}
              >
                Previous
              </button>
              <button 
                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                style={{ padding: '8px 14px', backgroundColor: currentPage === totalPages ? 'var(--input)' : 'var(--danger-fill)', color: currentPage === totalPages ? 'var(--muted)' : '#fff', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 'bold', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer', opacity: currentPage === totalPages ? 0.5 : 1 }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Image Preview Modal for Vendor Bills */}
      {previewImageUrl && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--overlay)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100, padding: '24px' }}>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: '20px', maxWidth: '600px', width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, fontSize: '15px', color: textColor, fontWeight: '800' }}>Vendor Bill / Receipt Preview</h4>
              <button onClick={() => setPreviewImageUrl(null)} style={{ background: 'none', border: 'none', color: textColor, fontSize: '18px', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#ffffff', borderRadius: '12px', padding: '8px', overflow: 'hidden', maxHeight: '70vh' }}>
              <img src={previewImageUrl} alt="Vendor Bill Proof" style={{ maxWidth: '100%', maxHeight: '65vh', objectFit: 'contain', borderRadius: '8px' }} />
            </div>
            <button onClick={() => setPreviewImageUrl(null)} style={{ width: '100%', minHeight: '40px', backgroundColor: 'var(--danger-fill)', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>Close Preview</button>
          </div>
        </div>
      )}
    </div>
  );
}