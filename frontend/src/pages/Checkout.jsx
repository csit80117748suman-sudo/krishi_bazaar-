import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { getProductImageUrl, handleImageError } from "../utils/imageHelper";

export default function Checkout() {
  const { user, refreshCartCount } = useAuth();
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [method, setMethod] = useState("cash_on_delivery");
  const [form, setForm] = useState({
    delivery_name: user?.full_name || "",
    delivery_phone: user?.phone || "",
    delivery_city: "Kathmandu",
    delivery_address: user?.address || "",
  });
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [esewaFields, setEsewaFields] = useState(null);
  const esewaFormRef = useRef(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    api
      .get("/cart/")
      .then((res) => {
        setCart({
          items: res.data.items || [],
          total: Number(res.data.total || 0),
        });
      })
      .catch((err) => console.error("Could not load checkout cart", err));

    const errParam = searchParams.get("error");
    if (errParam === "esewa_failed") {
      setError("eSewa payment was cancelled or encountered an error. You can try again or choose Cash on Delivery.");
    }
  }, [searchParams]);

  useEffect(() => {
    // When eSewa fields are loaded, auto-submit the form
    if (esewaFields && esewaFormRef.current) {
      esewaFormRef.current.submit();
    }
  }, [esewaFields]);

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function placeOrder(e) {
    e.preventDefault();
    setError("");

    if (cart.items.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    setProcessing(true);
    try {
      const { data: order } = await api.post("/orders/checkout/", {
        ...form,
        payment_method: method,
      });

      await refreshCartCount();

      if (method === "cash_on_delivery") {
        navigate(`/order-success/${order.id}`);
      } else {
        // eSewa payment flow
        const { data: fields } = await api.post(`/payments/esewa/initiate/${order.id}/`);
        setEsewaFields(fields);
      }
    } catch (err) {
      const errData = err.response?.data;
      if (typeof errData === "object" && errData !== null) {
        const msg = Object.values(errData).flat().join(" ");
        setError(msg || "Could not complete order. Please check your delivery information.");
      } else {
        setError("An unexpected error occurred. Please try again.");
      }
      setProcessing(false);
    }
  }

  if (cart.items.length === 0 && !processing && !esewaFields) {
    return (
      <div className="empty-cart-card">
        <h2>Your cart is empty</h2>
        <p>Please add products to your cart before proceeding to checkout.</p>
        <Link to="/" className="btn-primary">
          Explore Products
        </Link>
      </div>
    );
  }

  return (
    <div className="checkout-layout">
      <div className="checkout-main">
        <h1>📦 Delivery & Payment Checkout</h1>
        <p className="checkout-sub">Provide your delivery location and preferred payment method</p>

        {error && <div className="feedback-alert error">{error}</div>}

        <form onSubmit={placeOrder} className="checkout-form">
          <div className="form-card">
            <h2>1. Shipping Address</h2>
            <div className="form-grid">
              <div className="input-group">
                <label>Recipient Full Name *</label>
                <input
                  placeholder="e.g. Suman Shrestha"
                  required
                  value={form.delivery_name}
                  onChange={update("delivery_name")}
                />
              </div>

              <div className="input-group">
                <label>Contact Phone Number *</label>
                <input
                  placeholder="e.g. 9801234567"
                  required
                  value={form.delivery_phone}
                  onChange={update("delivery_phone")}
                />
              </div>

              <div className="input-group">
                <label>City / Municipality *</label>
                <input
                  placeholder="e.g. Kathmandu, Lalitpur, Pokhara"
                  required
                  value={form.delivery_city}
                  onChange={update("delivery_city")}
                />
              </div>

              <div className="input-group full-width">
                <label>Street Address & Landmark *</label>
                <textarea
                  rows={3}
                  placeholder="e.g. House #24, Near New Baneshwor Chowk, Ward 10"
                  required
                  value={form.delivery_address}
                  onChange={update("delivery_address")}
                />
              </div>
            </div>
          </div>

          <div className="form-card">
            <h2>2. Payment Method</h2>
            <div className="payment-options-grid">
              <div
                className={`payment-card ${method === "cash_on_delivery" ? "selected" : ""}`}
                onClick={() => setMethod("cash_on_delivery")}
              >
                <div className="payment-card-header">
                  <span className="pay-icon">💵</span>
                  <div>
                    <strong>Cash on Delivery (COD)</strong>
                    <p>Pay in cash upon physical delivery of your fresh produce</p>
                  </div>
                </div>
                <span className="selection-radio">{method === "cash_on_delivery" ? "●" : "○"}</span>
              </div>

              <div
                className={`payment-card ${method === "esewa" ? "selected" : ""}`}
                onClick={() => setMethod("esewa")}
              >
                <div className="payment-card-header">
                  <span className="pay-icon">💚</span>
                  <div>
                    <strong>eSewa Digital Wallet</strong>
                    <p>Pay instantly with your eSewa account via encrypted gateway</p>
                  </div>
                </div>
                <span className="selection-radio">{method === "esewa" ? "●" : "○"}</span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn-place-order"
            disabled={processing || cart.items.length === 0}
          >
            {processing
              ? "Securing your order..."
              : method === "esewa"
              ? `Proceed to eSewa Payment — Rs. ${cart.total.toFixed(2)}`
              : `Confirm & Place Order (COD) — Rs. ${cart.total.toFixed(2)}`}
          </button>
        </form>

        {/* Hidden auto-submitting eSewa form */}
        {esewaFields && (
          <form
            ref={esewaFormRef}
            action={esewaFields.form_url}
            method="POST"
            style={{ display: "none" }}
          >
            {Object.entries(esewaFields)
              .filter(([k]) => k !== "form_url")
              .map(([k, v]) => (
                <input key={k} name={k} defaultValue={v} readOnly />
              ))}
          </form>
        )}
      </div>

      {/* Checkout Sidebar Summary */}
      <div className="checkout-sidebar">
        <div className="order-items-card">
          <h3>Your Basket ({cart.items.reduce((s, i) => s + i.quantity, 0)} items)</h3>
          <div className="checkout-items-list">
            {cart.items.map((item) => {
              const prod = item.product_detail || {};
              return (
                <div className="checkout-item-compact" key={item.id}>
                  <img
                    src={getProductImageUrl(prod.image)}
                    alt={prod.product_name}
                    onError={handleImageError}
                  />
                  <div className="compact-meta">
                    <span className="compact-title">{prod.product_name}</span>
                    <span className="compact-qty">
                      {item.quantity} {prod.unit || "kg"} × Rs. {Number(prod.price || 0).toFixed(2)}
                    </span>
                  </div>
                  <strong className="compact-subtotal">Rs. {Number(item.subtotal || 0).toFixed(2)}</strong>
                </div>
              );
            })}
          </div>

          <div className="checkout-totals-summary">
            <div className="cost-row">
              <span>Items Subtotal:</span>
              <span>Rs. {cart.total.toFixed(2)}</span>
            </div>
            <div className="cost-row">
              <span>Delivery Fee:</span>
              <span className="free-tag">FREE</span>
            </div>
            <div className="divider"></div>
            <div className="cost-row total-bold">
              <span>Total Payable:</span>
              <span>Rs. {cart.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
