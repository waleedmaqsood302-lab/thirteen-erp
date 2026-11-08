'use client';
import { useState, useMemo } from 'react';
import { PAYMENT_METHOD_OPTIONS, ORDER_STATUSES } from '@/lib/constants';
import { compressImage, formatDate, money, orderSummaryText, dueReminderText, waLink } from '@/lib/format';
import { Icon } from '../../components/Icon';
import { Sheet } from '../../components/Sheet';
import { ReceiptField } from '../../components/ReceiptField';

interface LiveOrdersTabProps {
  orders: any[];
  onOrderUpdated: () => void;
  initialSearch?: string;
  onExport?: () => void;
  cardBg: string;
  borderColor: string;
  textColor: string;
  inputBg: string;
  isMobile: boolean;
  setSuccessModalMsg: (msg: string) => void;
}

const STATUS_META: Record<string, { label: string; color: string; soft: string }> = {
  PENDING: { label: 'Pending', color: 'var(--warn)', soft: 'var(--warn-soft)' },
  DISPATCHED: { label: 'Dispatched', color: 'var(--info)', soft: 'var(--info-soft)' },
  DELIVERED: { label: 'Delivered', color: 'var(--ok)', soft: 'var(--ok-soft)' },
  CANCELLED: { label: 'Cancelled', color: 'var(--danger)', soft: 'var(--danger-soft)' },
};

const NEXT_STEP: Record<string, { to: string; label: string; icon: 'truck' | 'check' } | undefined> = {
  PENDING: { to: ORDER_STATUSES.DISPATCHED, label: 'Mark dispatched', icon: 'truck' },
  DISPATCHED: { to: ORDER_STATUSES.DELIVERED, label: 'Mark delivered', icon: 'check' },
};

const PAGE_SIZE = 10;

export default function LiveOrdersTab({ orders, onOrderUpdated, initialSearch = '', onExport, cardBg, borderColor, textColor, inputBg, isMobile, setSuccessModalMsg }: LiveOrdersTabProps) {
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [editingOrder, setEditingOrder] = useState<any | null>(null);
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editContact, setEditContact] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState('Cash');
  const [editPaidAmount, setEditPaidAmount] = useState<number | ''>('');
  
  // Payment details for the payment being recorded / corrected. Only sent to the server once the admin touches them.
  const [editTxId, setEditTxId] = useState('');
  const [editAccountNo, setEditAccountNo] = useState('');
  const [txTouched, setTxTouched] = useState(false);
  const [dupPrompt, setDupPrompt] = useState<string | null>(null);
  const [activity, setActivity] = useState<any[] | null>(null);

  const [newReceipt, setNewReceipt] = useState<string | undefined>(undefined);
  const [removeReceipt, setRemoveReceipt] = useState(false);
  const [saving, setSaving] = useState(false);

  const [previewOrderId, setPreviewOrderId] = useState<string | null>(null);
  const [deleteOrderId, setDeleteOrderId] = useState<string | null>(null);
  const [cancelOrder, setCancelOrder] = useState<any | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = { ALL: orders.length };
    orders.forEach((o) => { c[o.status] = (c[o.status] || 0) + 1; });
    return c;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesSearch = !q || (o.orderNo || '').toLowerCase().includes(q) || (o.customerName || '').toLowerCase().includes(q) || (o.contact || '').toLowerCase().includes(q);
      const matchesMethod = methodFilter === 'ALL' || (o.paymentMethod || 'Cash').trim().toLowerCase() === methodFilter.toLowerCase();
      const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter;
      return matchesSearch && matchesMethod && matchesStatus;
    });
  }, [orders, searchQuery, methodFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const page = Math.min(currentPage, totalPages);
  const paginatedOrders = filteredOrders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function changeStatus(order: any, status: string) {
    setBusyId(order.id);
    try {
      const res = await fetch('/api/orders', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId: order.id, status }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSuccessModalMsg(status === 'CANCELLED' ? `${order.orderNo} cancelled. Stock returned.` : `${order.orderNo} marked ${STATUS_META[status].label.toLowerCase()}.`);
        onOrderUpdated();
      } else {
        setSuccessModalMsg('Error: ' + (data.error || 'Could not update the status'));
      }
    } catch (err: any) {
      setSuccessModalMsg('Connection error: ' + err.message);
    } finally {
      setBusyId(null);
      setCancelOrder(null);
    }
  }

  function openEdit(o: any) {
    setEditingOrder(o);
    setEditCustomerName(o.customerName || '');
    setEditContact(o.contact || '');
    setEditPaymentMethod(o.paymentMethod || 'Cash');
    setEditPaidAmount(o.paid || 0);
    const lastPayment = o.payments?.[o.payments.length - 1];
    setEditTxId(lastPayment?.txId || '');
    setEditAccountNo(lastPayment?.accountNo || '');
    setTxTouched(false);
    setDupPrompt(null);
    setActivity(null);
    fetch(`/api/audit?orderId=${encodeURIComponent(o.id)}`).then((r) => (r.ok ? r.json() : [])).then(setActivity).catch(() => setActivity([]));
    setNewReceipt(undefined);
    setRemoveReceipt(false);
  }

  function handleUpdateOrder(e: React.FormEvent) {
    e.preventDefault();
    submitUpdate(false);
  }

  async function submitUpdate(allowDuplicateTx: boolean) {
    if (!editingOrder || saving) return;
    const paid = editPaidAmount === '' ? Number(editingOrder.paid) : Number(editPaidAmount);
    if (!Number.isFinite(paid) || paid < 0) { setSuccessModalMsg('Error: paid amount cannot be negative.'); return; }
    if (paid > Number(editingOrder.total)) { setSuccessModalMsg('Error: paid amount cannot exceed the order total.'); return; }

    setSaving(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: editingOrder.id,
          customerName: editCustomerName,
          contact: editContact,
          paymentMethod: editPaymentMethod,
          paid,
          // Only sent when the admin typed / scanned them: untouched fields can never overwrite stored values.
          ...(txTouched ? { txId: editTxId, accountNo: editAccountNo } : {}),
          ...(allowDuplicateTx ? { allowDuplicateTx: true } : {}),
          receiptUrl: removeReceipt ? null : newReceipt,
        }),
      });
      if (res.ok) {
        setSuccessModalMsg('Order updated.');
        setEditingOrder(null);
        setDupPrompt(null);
        onOrderUpdated();
      } else {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 409 && errData.code === 'DUPLICATE_TX') setDupPrompt(errData.error);
        else setSuccessModalMsg('Error: ' + (errData.error || 'Failed to update order'));
      }
    } catch (err: any) {
      setSuccessModalMsg('Connection error: ' + err.message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeleteOrder() {
    if (!deleteOrderId) return;
    try {
      const res = await fetch(`/api/orders?id=${encodeURIComponent(deleteOrderId)}`, { method: 'DELETE' });
      if (res.ok) {
        setDeleteOrderId(null);
        setSuccessModalMsg('Order deleted.');
        onOrderUpdated();
      } else {
        const errData = await res.json().catch(() => ({}));
        setSuccessModalMsg('Error: ' + (errData.error || 'Failed to delete order'));
      }
    } catch (err: any) {
      setSuccessModalMsg('Connection error: ' + err.message);
    }
  }

  const field: React.CSSProperties = { width: '100%', minHeight: 46, padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: 12, color: textColor, fontSize: 15 };
  const label: React.CSSProperties = { display: 'block', fontSize: 14, color: 'var(--muted)', fontWeight: 600, marginBottom: 6 };
  const ghostBtn: React.CSSProperties = { minHeight: 40, padding: '0 14px', borderRadius: 12, border: `1px solid ${borderColor}`, background: inputBg, color: textColor, fontWeight: 600, fontSize: 14, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 };

  const chips: { key: string; label: string }[] = [
    { key: 'ALL', label: 'All' },
    ...Object.entries(STATUS_META).map(([k, v]) => ({ key: k, label: v.label })),
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: isMobile ? 24 : 28, fontWeight: 700 }}>Orders</h2>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 15 }}>{filteredOrders.length} of {orders.length} orders. Updates arrive on their own.</p>
        </div>
        {onExport && <button type="button" onClick={onExport} style={ghostBtn}><Icon name="download" size={16} />Export CSV</button>}
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <span aria-hidden style={{ position: 'absolute', left: 14, top: 14, color: 'var(--muted)' }}><Icon name="search" size={18} /></span>
          <input type="search" aria-label="Search orders" placeholder="Search order no, customer or phone" value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }} style={{ ...field, paddingLeft: 42 }} />
        </div>
        <select aria-label="Filter by payment method" value={methodFilter} onChange={(e) => { setMethodFilter(e.target.value); setCurrentPage(1); }} style={{ ...field, width: 'auto', fontWeight: 600 }}>
          <option value="ALL">All payment methods</option>
          {PAYMENT_METHOD_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      <div role="group" aria-label="Filter by status" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
        {chips.map((c) => {
          const active = statusFilter === c.key;
          return (
            <button key={c.key} type="button" aria-pressed={active} onClick={() => { setStatusFilter(c.key); setCurrentPage(1); }}
              style={{ minHeight: 40, padding: '0 14px', borderRadius: 999, whiteSpace: 'nowrap', cursor: 'pointer', fontSize: 14, fontWeight: 700, border: `1px solid ${active ? 'var(--accent-border)' : borderColor}`, background: active ? 'var(--accent-soft)' : cardBg, color: active ? 'var(--accent-text)' : textColor }}>
              {c.label} <span style={{ color: 'var(--muted)', fontWeight: 600 }}>{counts[c.key] || 0}</span>
            </button>
          );
        })}
      </div>

      {paginatedOrders.length === 0 ? (
        <div style={{ background: cardBg, border: `1px dashed ${borderColor}`, borderRadius: 24, padding: '48px 20px', textAlign: 'center', color: 'var(--muted)' }}>
          <Icon name="orders" size={30} />
          <p style={{ margin: '10px 0 0', fontSize: 16 }}>{orders.length === 0 ? 'No orders yet. They will show up here as soon as a salesman books one.' : 'No orders match these filters.'}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {paginatedOrders.map((o) => {
            const meta = STATUS_META[o.status] || STATUS_META.PENDING;
            const due = Math.max(0, o.total - (o.paid || 0));
            const next = NEXT_STEP[o.status];
            const items = (o.items || []).map((i: any) => `${i.product?.name ?? 'Item'} ×${i.qty}`).join(', ');
            const shareLink = waLink(o.contact, orderSummaryText(o));
            const remindLink = due > 0 ? waLink(o.contact, dueReminderText(o.customerName, due, [o.orderNo])) : null;
            return (
              <article key={o.id} className="rise" style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 22, padding: isMobile ? 16 : 20, boxShadow: 'var(--shadow)', display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'minmax(0,1.4fr) minmax(0,1fr)', gap: 14, opacity: o.status === 'CANCELLED' ? 0.72 : 1 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span className="display" style={{ fontWeight: 700, fontSize: 17 }}>{o.orderNo}</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: meta.color, background: meta.soft, padding: '3px 10px', borderRadius: 999 }}>{meta.label}</span>
                    {o.hasReceipt && <button type="button" onClick={() => setPreviewOrderId(o.id)} style={{ ...ghostBtn, minHeight: 30, padding: '0 10px', fontSize: 13, color: 'var(--ok)' }}><Icon name="image" size={14} />Receipt</button>}
                  </div>
                  <div style={{ marginTop: 8, fontWeight: 700, fontSize: 16 }}>{o.customerName}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 14 }}>{o.contact || 'No phone'} · {formatDate(o.createdAt, true)}{o.salesman?.name ? ` · by ${o.salesman.name}` : ''}</div>
                  {items && <div style={{ marginTop: 8, fontSize: 14, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{items}</div>}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: isMobile ? 'stretch' : 'flex-end' }}>
                  <div style={{ textAlign: isMobile ? 'left' : 'right' }}>
                    <div className="display" style={{ fontSize: 24, fontWeight: 700 }}><span style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 600, marginRight: 5 }}>PKR</span>{money(o.total)}</div>
                    <div style={{ fontSize: 14, marginTop: 2 }}>
                      <span style={{ color: 'var(--ok)', fontWeight: 700 }}>Paid {money(o.paid)}</span>
                      {due > 0 && <span style={{ color: 'var(--warn)', fontWeight: 700 }}> · Due {money(due)}</span>}
                      <span style={{ color: 'var(--muted)' }}> · {o.paymentMethod}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: isMobile ? 'flex-start' : 'flex-end' }}>
                    {next && (
                      <button type="button" disabled={busyId === o.id} onClick={() => changeStatus(o, next.to)}
                        style={{ ...ghostBtn, background: 'var(--accent)', color: '#fff', border: 'none', opacity: busyId === o.id ? 0.6 : 1 }}>
                        <Icon name={next.icon} size={16} />{next.label}
                      </button>
                    )}
                    {shareLink && <a href={shareLink} target="_blank" rel="noopener noreferrer" style={{ ...ghostBtn, textDecoration: 'none' }}><Icon name="whatsapp" size={16} />Share</a>}
                    {remindLink && <a href={remindLink} target="_blank" rel="noopener noreferrer" style={{ ...ghostBtn, textDecoration: 'none', color: 'var(--warn)' }}><Icon name="whatsapp" size={16} />Remind</a>}
                    <button type="button" onClick={() => openEdit(o)} style={ghostBtn}>Edit</button>
                    {(o.status === 'PENDING' || o.status === 'DISPATCHED') && <button type="button" onClick={() => setCancelOrder(o)} style={{ ...ghostBtn, color: 'var(--danger)' }}>Cancel</button>}
                    <button type="button" onClick={() => setDeleteOrderId(o.id)} aria-label={`Delete ${o.orderNo}`} style={{ ...ghostBtn, color: 'var(--danger)', padding: '0 12px' }}><Icon name="trash" size={16} /></button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 14, color: 'var(--muted)' }}>Page {page} of {totalPages}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => setCurrentPage(Math.max(page - 1, 1))} disabled={page === 1} style={{ ...ghostBtn, opacity: page === 1 ? 0.5 : 1 }}>Previous</button>
            <button type="button" onClick={() => setCurrentPage(Math.min(page + 1, totalPages))} disabled={page === totalPages} style={{ ...ghostBtn, opacity: page === totalPages ? 0.5 : 1 }}>Next</button>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <Sheet open={!!editingOrder} onClose={() => setEditingOrder(null)} title={editingOrder ? `Edit ${editingOrder.orderNo}` : 'Edit order'} maxWidth={460}>
        {editingOrder && (
          <form onSubmit={handleUpdateOrder} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div><label style={label} htmlFor="eo-name">Customer name</label><input id="eo-name" value={editCustomerName} onChange={(e) => setEditCustomerName(e.target.value)} required style={field} /></div>
            <div><label style={label} htmlFor="eo-phone">Phone</label><input id="eo-phone" type="tel" inputMode="tel" value={editContact} onChange={(e) => setEditContact(e.target.value)} style={field} /></div>
            <div>
              <label style={label} htmlFor="eo-paid">Total paid so far (PKR)</label>
              <input id="eo-paid" type="number" inputMode="decimal" value={editPaidAmount} required style={{ ...field, fontWeight: 700 }}
                onChange={(e) => {
                  const v = e.target.value === '' ? '' : Number(e.target.value);
                  setEditPaidAmount(v);
                  if (!txTouched && editingOrder) {
                    const latest = editingOrder.payments?.[editingOrder.payments.length - 1];
                    const raising = v !== '' && v > editingOrder.paid;
                    setEditTxId(raising ? '' : latest?.txId || '');
                    setEditAccountNo(raising ? '' : latest?.accountNo || '');
                  }
                }} />
              {(() => {
                const v = editPaidAmount === '' ? editingOrder.paid : Number(editPaidAmount);
                if (v < editingOrder.paid) return <span style={{ fontSize: 13, color: 'var(--danger)', fontWeight: 600 }}>This removes PKR {money(editingOrder.paid - v)} from the newest payment(s). Older payments and their TX IDs stay. The change is saved in the activity log.</span>;
                if (v > editingOrder.paid) return <span style={{ fontSize: 13, color: 'var(--muted)' }}>This records a new payment of PKR {money(v - editingOrder.paid)}. Add its screenshot / TX ID below.</span>;
                return <span style={{ fontSize: 13, color: 'var(--muted)' }}>Up to PKR {money(editingOrder.total)}. Change it to record or correct a payment.</span>;
              })()}
            </div>
            <div>
              <label style={label} htmlFor="eo-method">Payment method (for the latest payment)</label>
              <select id="eo-method" value={editPaymentMethod} onChange={(e) => setEditPaymentMethod(e.target.value)} style={{ ...field, fontWeight: 600 }}>
                {PAYMENT_METHOD_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>

            {(() => {
              const v = editPaidAmount === '' ? editingOrder.paid : Number(editPaidAmount);
              const latest = editingOrder.payments?.[editingOrder.payments.length - 1];
              return (
                <ReceiptField
                  receipt={newReceipt}
                  onReceipt={(r) => setNewReceipt(r)}
                  txId={editTxId}
                  onTxId={(t) => { setEditTxId(t); setTxTouched(true); }}
                  accountNo={editAccountNo}
                  onAccountNo={(a) => { setEditAccountNo(a); setTxTouched(true); }}
                  expectedAmount={v > editingOrder.paid ? v - editingOrder.paid : latest?.amount}
                  hasExisting={editingOrder.hasReceipt}
                  onViewExisting={() => setPreviewOrderId(editingOrder.id)}
                  removeExisting={removeReceipt}
                  onRemoveExisting={setRemoveReceipt}
                  hint="Details read from the screenshot are only suggestions. Check them before saving."
                  notify={(m, t) => setSuccessModalMsg(m)}
                  borderColor={borderColor} inputBg={inputBg} textColor={textColor}
                />
              );
            })()}

            {activity && activity.length > 0 && (
              <details style={{ border: `1px solid ${borderColor}`, borderRadius: 12, padding: '10px 14px', background: inputBg }}>
                <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 14 }}>Activity log ({activity.length})</summary>
                <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 180, overflowY: 'auto' }}>
                  {activity.map((a: any) => (
                    <li key={a.id} style={{ fontSize: 13, color: 'var(--muted)' }}>
                      <b style={{ color: textColor }}>{a.action}</b> · {a.actor === 'ADMIN' ? 'Admin' : 'Salesman'} · {formatDate(a.createdAt, true)}
                      {a.detail && <div style={{ wordBreak: 'break-word' }}>{a.detail}</div>}
                    </li>
                  ))}
                </ul>
              </details>
            )}

            <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
              <button type="button" onClick={() => setEditingOrder(null)} style={{ ...ghostBtn, flex: 1, justifyContent: 'center', minHeight: 48 }}>Cancel</button>
              <button type="submit" disabled={saving} style={{ flex: 1, minHeight: 48, borderRadius: 12, border: 'none', background: 'var(--accent)', color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer', opacity: saving ? 0.7 : 1 }}>{saving ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>
        )}
      </Sheet>

      {/* Receipt preview */}
      <Sheet open={!!previewOrderId} onClose={() => setPreviewOrderId(null)} title="Payment screenshot" maxWidth={620}>
        {previewOrderId && (
          <div style={{ background: '#fff', borderRadius: 14, padding: 8, display: 'flex', justifyContent: 'center' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/orders/${previewOrderId}/receipt`} alt="Payment receipt" style={{ maxWidth: '100%', maxHeight: '68vh', objectFit: 'contain', borderRadius: 8 }} />
          </div>
        )}
      </Sheet>

      {/* Duplicate transaction ID */}
      <Sheet open={!!dupPrompt} onClose={() => setDupPrompt(null)} title="Transaction ID already used" maxWidth={440}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{dupPrompt}</p>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: 'var(--muted)' }}>The same screenshot may have been used twice. Only continue if one transfer really paid for more than one order.</p>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={() => setDupPrompt(null)} style={{ ...ghostBtn, flex: 1, justifyContent: 'center', minHeight: 48 }}>Go back</button>
            <button type="button" disabled={saving} onClick={() => { setDupPrompt(null); submitUpdate(true); }} style={{ flex: 1, minHeight: 48, borderRadius: 12, border: 'none', background: 'var(--warn-fill)', color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>Use it anyway</button>
          </div>
        </div>
      </Sheet>

      {/* Cancel */}
      <Sheet open={!!cancelOrder} onClose={() => setCancelOrder(null)} title="Cancel this order?" maxWidth={440}>
        {cancelOrder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{cancelOrder.orderNo} for {cancelOrder.customerName} will be cancelled and its items go back into stock. A cancelled order cannot be reopened.</p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" onClick={() => setCancelOrder(null)} style={{ ...ghostBtn, flex: 1, justifyContent: 'center', minHeight: 48 }}>Keep order</button>
              <button type="button" disabled={busyId === cancelOrder.id} onClick={() => changeStatus(cancelOrder, 'CANCELLED')} style={{ flex: 1, minHeight: 48, borderRadius: 12, border: 'none', background: 'var(--danger-fill)', color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>Cancel order</button>
            </div>
          </div>
        )}
      </Sheet>

      {/* Delete */}
      <Sheet open={!!deleteOrderId} onClose={() => setDeleteOrderId(null)} title="Delete this order?" maxWidth={440}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>This removes the order and its payment history for good. If you only want to undo a sale, cancel it instead so the record stays.</p>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={() => setDeleteOrderId(null)} style={{ ...ghostBtn, flex: 1, justifyContent: 'center', minHeight: 48 }}>Keep</button>
            <button type="button" onClick={confirmDeleteOrder} style={{ flex: 1, minHeight: 48, borderRadius: 12, border: 'none', background: 'var(--danger-fill)', color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>Delete</button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}