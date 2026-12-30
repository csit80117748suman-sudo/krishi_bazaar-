import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { getProductImageUrl, handleImageError } from "../utils/imageHelper";

export default function Cart() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const { refreshCartCount } = useAuth();
  const navigate = useNavigate();

  const loadCart = () => {
    setLoading(true);
    api
      .get("/cart/")
      .then((res) => {
        setItems(res.data.items || []);
        setTotal(Number(res.data.total || 0));
        refreshCartCount();
      })
      .catch((err) => console.error("Could not load cart", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function updateQty(itemId, newQty) {
    if (newQty < 1) return;
    setUpdatingId(itemId);
    try {
      await api.patch(`/cart/${itemId}/`, { quantity: newQty });
      loadCart();
    } catch (err) {
      alert(err.response?.data?.quantity || "Could not update quantity.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function removeItem(itemId) {
    try {
      await api.delete(`/cart/${itemId}/`);
      loadCart();
    } catch (err) {
      alert("Could not remove item.");
    }
  }

  async function clearCart() {
    if (!window.confirm("Are you sure you want to clear your cart?")) return;
    try {
      await api.delete("/cart/clear/");
      loadCart();
    } catch (err) {
      alert("Could not clear cart.");
    }
  }

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading your cart...</p>
      </div>
    );
  }

  return (
    <div className="cart-page-layout">
      <div className="cart-header">
        <h1>🛒 Shopping Cart</h1>
        <p>Review your selected produce and proceed to secure checkout</p>
      </div>

      {items.length === 0 ? (
        <div className="empty-cart-card">
          <div className="empty-icon">🥬</div>
          <h2>Your cart is empty</h2>
          <p>You haven't added any farm fresh produce to your cart yet.</p>
          <Link to="/" className="btn-primary">
            Browse Farm Products
          </Link>
        </div>
      ) : (
        <div className="cart-grid">
          {/* Items Table */}
          <div className="cart-items-section">
            <div className="cart-table-head">
              <span>Produce</span>
              <span>Price</span>
              <span>Quantity</span>
              <span>Total</span>
              <span></span>
            </div>

            <div className="cart-items-list">
              {items.map((item) => {
                const prod = item.product_detail || {};
                const imgSrc = getProductImageUrl(prod.image);

                return (
                  <div className="cart-item-row" key={item.id}>
                    <div className="item-details-col">
                      <img
                        src={imgSrc}
                        alt={prod.product_name || "Product"}
                        onError={handleImageError}
                        className="item-thumb"
                      />
                      <div className="item-meta">
                        <Link to={`/product/${prod.id}`} className="item-name">
                          {prod.product_name}
                        </Link>
                        <span className="item-seller">
                          🏬 {prod.seller_name || "Local Farmer"}
                        </span>
                      </div>
                    </div>

                    <div className="item-price-col">
                      Rs. {Number(prod.price || 0).toFixed(2)} / {prod.unit || "kg"}
                    </div>

                    <div className="item-qty-col">
                      <div className="cart-stepper">
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, item.quantity - 1)}
                          disabled={item.quantity <= 1 || updatingId === item.id}
                        >
                          -
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, item.quantity + 1)}
                          disabled={
                            updatingId === item.id ||
                            (prod.stock_quantity && item.quantity >= prod.stock_quantity)
                          }
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="item-subtotal-col">
                      <strong>Rs. {Number(item.subtotal || 0).toFixed(2)}</strong>
                    </div>

                    <div className="item-action-col">
                      <button
                        onClick={() => removeItem(item.id)}
                        className="btn-remove-item"
                        title="Remove item"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="cart-actions-bar">
              <button onClick={clearCart} className="btn-clear-cart">
                Clear Cart
              </button>
              <Link to="/" className="btn-continue-shopping">
                ← Continue Shopping
              </Link>
            </div>
          </div>

          {/* Cart Summary */}
          <div className="cart-summary-card">
            <h2>Order Summary</h2>
            <div className="summary-row">
              <span>Items Total ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
              <span>Rs. {total.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Delivery Charges</span>
              <span className="free-delivery">FREE</span>
            </div>
            <div className="summary-divider"></div>
            <div className="summary-total-row">
              <span>Grand Total</span>
              <span className="grand-price">Rs. {total.toFixed(2)}</span>
            </div>

            <button
              onClick={() => navigate("/checkout")}
              className="btn-checkout-primary"
            >
              Proceed to Checkout →
            </button>

            <div className="secure-badge">
              🔒 100% Safe Checkout • eSewa & COD Available
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
