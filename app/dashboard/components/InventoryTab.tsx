'use client';
import { useState } from 'react';

interface InventoryTabProps {
  products: any[];
  onProductUpdated: () => void;
  cardBg: string;
  borderColor: string;
  textColor: string;
  inputBg: string;
  isMobile: boolean;
  setSuccessModalMsg: (msg: string) => void;
}

export default function InventoryTab({
  products,
  onProductUpdated,
  cardBg,
  borderColor,
  textColor,
  inputBg,
  isMobile,
  setSuccessModalMsg,
}: InventoryTabProps) {
  const [newProdName, setNewProdName] = useState('');
  const [newProdSize, setNewProdSize] = useState('2.75L');
  const [newProdPrice, setNewProdPrice] = useState<number | ''>('');
  const [newProdCost, setNewProdCost] = useState<number | ''>('');
  const [newProdStock, setNewProdStock] = useState<number | ''>('');
  const [deleteProductId, setDeleteProductId] = useState<string | null>(null);

  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [editProdName, setEditProdName] = useState('');
  const [editProdSize, setEditProdSize] = useState('');
  const [editProdPrice, setEditProdPrice] = useState<number | ''>('');
  const [editProdCost, setEditProdCost] = useState<number | ''>('');
  const [editProdStock, setEditProdStock] = useState<number | ''>('');

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: newProdName, 
          size: newProdSize, 
          price: newProdPrice, 
          cost: newProdCost, 
          stock: newProdStock 
        }),
      });
      if (res.ok) {
        setSuccessModalMsg('Product Added Successfully!');
        setNewProdName(''); 
        setNewProdSize('2.75L'); 
        setNewProdPrice(''); 
        setNewProdCost(''); 
        setNewProdStock('');
        onProductUpdated();
      } else {
        const err = await res.json().catch(() => ({}));
        setSuccessModalMsg(err.error || 'Failed to add product');
      }
    } catch (err: any) {
      setSuccessModalMsg('Connection error: ' + err.message);
    }
  }

  async function handleUpdateProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      const res = await fetch('/api/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          id: editingProduct.id, 
          name: editProdName, 
          size: editProdSize, 
          price: Number(editProdPrice), 
          cost: Number(editProdCost), 
          stock: Number(editProdStock) 
        }),
      });
      if (res.ok) {
        setSuccessModalMsg('Product Updated Successfully!');
        setEditingProduct(null);
        onProductUpdated();
      } else {
        const err = await res.json().catch(() => ({}));
        setSuccessModalMsg(err.error || 'Failed to update product');
      }
    } catch (err: any) {
      setSuccessModalMsg('Connection error: ' + err.message);
    }
  }

  async function confirmDeleteProduct() {
    if (!deleteProductId) return;
    try {
      const res = await fetch(`/api/products?id=${deleteProductId}`, { method: 'DELETE' });
      if (res.ok) {
        setDeleteProductId(null);
        setSuccessModalMsg('Product Deleted Successfully!');
        onProductUpdated();
      } else {
        const err = await res.json().catch(() => ({}));
        setSuccessModalMsg(err.error || 'Failed to delete product');
      }
    } catch (err: any) {
      setSuccessModalMsg('Connection error: ' + err.message);
    }
  }

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 2fr', gap: '16px' }}>
        {/* Add Product Form */}
        <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '17px', color: 'var(--text)', fontWeight: '700' }}>Add New Product</h3>
          <form onSubmit={handleCreateProduct} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Product Name</label>
              <input 
                type="text" 
                value={newProdName} 
                onChange={e => setNewProdName(e.target.value)} 
                required 
                placeholder="e.g. Floor Cleaner" 
                style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} 
              />
            </div>
            <div>
              <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Size / Packing</label>
              <input 
                type="text" 
                value={newProdSize} 
                onChange={e => setNewProdSize(e.target.value)} 
                required 
                placeholder="e.g. 2.75L" 
                style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} 
              />
            </div>
            <div>
              <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Selling Price (PKR)</label>
              <input 
                type="number" 
                value={newProdPrice} 
                onChange={e => setNewProdPrice(Number(e.target.value))} 
                required 
                placeholder="0" 
                style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} 
              />
            </div>
            <div>
              <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Cost Price (PKR)</label>
              <input 
                type="number" 
                value={newProdCost} 
                onChange={e => setNewProdCost(Number(e.target.value))} 
                required 
                placeholder="0" 
                style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} 
              />
            </div>
            <div>
              <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Initial Stock</label>
              <input 
                type="number" 
                value={newProdStock} 
                onChange={e => setNewProdStock(Number(e.target.value))} 
                required 
                placeholder="0" 
                style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} 
              />
            </div>
            <button 
              type="submit" 
              style={{ width: '100%', minHeight: '44px', padding: '12px', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '800', cursor: 'pointer', fontSize: '14px', marginTop: '6px' }}
            >
              Save Product
            </button>
          </form>
        </div>

        {/* Product Catalog Table */}
        <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', overflowX: 'auto' }}>
          <h3 style={{ margin: 0, fontSize: '17px', color: 'var(--text)', fontWeight: '700' }}>Products Catalog</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', minWidth: '500px' }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${borderColor}`, textAlign: 'left', color: 'var(--muted)', fontSize: '13px' }}>
                <th style={{ padding: '12px' }}>Name</th>
                <th style={{ padding: '12px' }}>Size</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Price</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Stock</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id} style={{ borderBottom: `1px solid ${borderColor}` }}>
                  <td style={{ padding: '14px 12px', fontWeight: 'bold' }}>{p.name}</td>
                  <td style={{ padding: '14px 12px', color: 'var(--muted)' }}>{p.size}</td>
                  <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: 'bold' }}>PKR {p.price}</td>
                  <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: '800' }}>
                    <span style={{ color: p.stock === 0 ? 'var(--danger)' : p.stock <= (p.minStock ?? 5) ? 'var(--warn)' : 'var(--ok)' }}>{p.stock}</span>
                    {p.stock === 0 ? <span style={{ marginLeft: 8, fontSize: 12, padding: '2px 8px', borderRadius: 999, background: 'var(--danger-soft)', color: 'var(--danger)' }}>Out</span>
                      : p.stock <= (p.minStock ?? 5) ? <span style={{ marginLeft: 8, fontSize: 12, padding: '2px 8px', borderRadius: 999, background: 'var(--warn-soft)', color: 'var(--warn)' }}>Low</span> : null}
                  </td>
                  <td style={{ padding: '14px 12px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button 
                        onClick={() => {
                          setEditingProduct(p);
                          setEditProdName(p.name || '');
                          setEditProdSize(p.size || '');
                          setEditProdPrice(p.price || '');
                          setEditProdCost(p.cost || '');
                          setEditProdStock(p.stock || 0);
                        }} 
                        style={{ backgroundColor: 'var(--accent)', color: '#fff', border: 'none', minHeight: '38px', padding: '0 14px', borderRadius: '10px', fontSize: '13px', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => setDeleteProductId(p.id)} 
                        style={{ backgroundColor: 'var(--danger-soft)', color: 'var(--danger)', border: 'none', minHeight: '38px', padding: '0 14px', borderRadius: '10px', fontSize: '13px', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Product Modal */}
      {editingProduct && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--overlay)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50, padding: '16px' }}>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: '24px', width: '100%', maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: textColor }}>Edit Product Details</h3>
            <form onSubmit={handleUpdateProduct} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Product Name</label>
                <input type="text" value={editProdName} onChange={e => setEditProdName(e.target.value)} required style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Size / Packing</label>
                <input type="text" value={editProdSize} onChange={e => setEditProdSize(e.target.value)} required style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Selling Price (PKR)</label>
                <input type="number" value={editProdPrice} onChange={e => setEditProdPrice(Number(e.target.value))} required style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Cost Price (PKR)</label>
                <input type="number" value={editProdCost} onChange={e => setEditProdCost(Number(e.target.value))} required style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Stock Units</label>
                <input type="number" value={editProdStock} onChange={e => setEditProdStock(Number(e.target.value))} required style={{ width: '100%', minHeight: '44px', padding: '10px 14px', backgroundColor: inputBg, border: `1px solid ${borderColor}`, borderRadius: '12px', color: textColor, fontSize: '14px', boxSizing: 'border-box' }} />
              </div>
              <div style={{ display: 'flex', gap: '10px', paddingTop: '6px' }}>
                <button type="button" onClick={() => setEditingProduct(null)} style={{ flex: 1, minHeight: '44px', padding: '10px', backgroundColor: inputBg, color: textColor, border: `1px solid ${borderColor}`, borderRadius: '12px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ flex: 1, minHeight: '44px', padding: '10px', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Product Confirmation Modal */}
      {deleteProductId && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--overlay)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50, padding: '16px' }}>
          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}`, boxShadow: 'var(--shadow)', borderRadius: '24px', padding: '24px', width: '100%', maxWidth: '320px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ fontSize: '36px' }}></div>
            <p style={{ fontSize: '14px', fontWeight: 'bold', color: textColor, margin: 0 }}>Are you sure you want to delete this product?</p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setDeleteProductId(null)} style={{ flex: 1, minHeight: '44px', padding: '10px', backgroundColor: inputBg, color: textColor, border: `1px solid ${borderColor}`, borderRadius: '12px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>Cancel</button>
              <button onClick={confirmDeleteProduct} style={{ flex: 1, minHeight: '44px', padding: '10px', backgroundColor: 'var(--danger-soft)', color: 'var(--danger)', border: 'none', borderRadius: '12px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}