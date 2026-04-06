import React, { useState, useEffect, useCallback } from 'react';
import { produitService } from '../services/api';
import Modal from '../components/Modal';
import { Input } from '../components/FormFields';
import { PageHeader, ActionBtn, Table, Badge, Toast, Loading } from '../components/UI';

export default function ClientDashboard() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    try {
      const res = await produitService.getAll();
      setData(res.data);
    } catch {
      notify('Erreur lors du chargement des produits', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // Load cart from localStorage
    const savedCart = localStorage.getItem('clientCart');
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  }, [load]);

  const addToCart = (product) => {
    const existing = cart.find(item => item.id === product.id);
    const newCart = existing 
      ? cart.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
      : [...cart, { ...product, quantity: 1 }];
    setCart(newCart);
    localStorage.setItem('clientCart', JSON.stringify(newCart));
    notify(`"${product.nom}" ajouté au panier! (${newCart.filter(item => item.id === product.id)[0].quantity} en panier)`);
  };

  useEffect(() => {
    localStorage.setItem('clientCart', JSON.stringify(cart));
  }, [cart]);

  const columns = [
    { key: 'id', label: '#' },
    {
      key: 'nom', label: 'Produit',
      render: (v, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {row.imageUrl ? (
            <img src={row.imageUrl} alt={v}
              style={{ width: 36, height: 36, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
              onError={e => { e.target.style.display = 'none'; }}
            />
          ) : (
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: 'var(--surface2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text3)', fontSize: 14, flexShrink: 0,
            }}>◆</div>
          )}
          <div>
            <div style={{ fontWeight: 600 }}>{v}</div>
            <div style={{ fontSize: 12, color: 'var(--text3)' }}>
              {row.categorie?.nom || '—'}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'prix', label: 'Prix',
      render: v => <span style={{ fontWeight: 700, color: 'var(--accent3)', fontSize: 16 }}>{v?.toFixed(2)} TND</span>,
    },
    {
      key: 'stock', label: 'Stock',
      render: v => <Badge color={v > 10 ? 'var(--success)' : v > 0 ? 'var(--warning)' : 'var(--danger)'}>{v}</Badge>,
    },
    {
      key: 'actions', label: 'Panier',
      render: (_, row) => (
        <ActionBtn onClick={() => addToCart(row)} variant="primary">
          Ajouter au panier 🛒
        </ActionBtn>
      ),
    },
  ];

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + (item.prix * item.quantity), 0);

  const updateQty = (itemId, delta) => {
    setCart(prev => prev.map(item => 
      item.id === itemId 
        ? { ...item, quantity: Math.max(1, item.quantity + delta) }
        : item
    ));
  };

  const removeFromCart = (itemId) => {
    setCart(prev => prev.filter(item => item.id !== itemId));
    notify('Article supprimé du panier');
  };

  return (
    <div className="fade-in">
      <PageHeader
        title="Dashboard Client"
        subtitle={`Nos produits (${data.length} disponibles) | Panier: ${cartCount}`}
        action={
          <ActionBtn onClick={() => setShowCart(true)} variant="accent">
            🛒 {cartCount} article{cartCount !== 1 ? 's' : ''}
          </ActionBtn>
        }
      />

      {loading ? <Loading /> : (
        <Table columns={columns} data={data} />
      )}

      <Modal isOpen={showCart} onClose={() => setShowCart(false)} title="Votre panier">
        {cart.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text3)' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🛒</div>
            <div style={{ fontSize: 18, marginBottom: 8 }}>Panier vide</div>
            <div style={{ fontSize: 14 }}>Ajoutez des produits depuis la liste</div>
            <ActionBtn onClick={() => setShowCart(false)}>Continuer les achats</ActionBtn>
          </div>
        ) : (
          <div>
            <Table 
              columns={[
                { key: 'nom', label: 'Produit', render: (v, row) => (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <img src={row.imageUrl || ''} alt={v} style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover' }} onError={e => e.target.style.display = 'none'} />
                    <div>
                      <div style={{ fontWeight: 600 }}>{v}</div>
                      <div style={{ fontSize: 12, color: 'var(--text3)' }}>{row.prix?.toFixed(2)} TND pièce</div>
                    </div>
                  </div>
                )},
                { key: 'qty', label: 'Qté', render: (_, row) => (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ActionBtn onClick={() => updateQty(row.id, -1)} variant="outline" small>-</ActionBtn>
                    <span style={{ minWidth: 24, textAlign: 'center', fontWeight: 600 }}>{row.quantity}</span>
                    <ActionBtn onClick={() => updateQty(row.id, 1)} variant="outline" small>+</ActionBtn>
                  </div>
                )},
                { key: 'subtotal', label: 'Sous-total', render: (_, row) => (
                  <span style={{ fontWeight: 600, color: 'var(--accent3)' }}>
                    {(row.prix * row.quantity).toFixed(2)} TND
                  </span>
                )},
                { key: 'actions', label: '', render: (_, row) => (
                  <ActionBtn onClick={() => removeFromCart(row.id)} variant="danger" small>Supprimer</ActionBtn>
                )},
              ]} 
              data={cart} 
            />
            <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border)', textAlign: 'right' }}>
              <div style={{ fontSize: 14, color: 'var(--text2)', marginBottom: 8 }}>
                Total: {cartTotal.toFixed(2)} TND ({cartCount} article{cartCount !== 1 ? 's' : ''})
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <ActionBtn onClick={() => setShowCart(false)}>Continuer</ActionBtn>
                <ActionBtn variant="primary">Passer commande</ActionBtn>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

