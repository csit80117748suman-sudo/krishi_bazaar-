import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import api from "../api/axios";
import { getProductImageUrl, handleImageError } from "../utils/imageHelper";

export default function OrderSuccess() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const methodParam = searchParams.get("method");

  useEffect(() => {
    api
      .get(`/orders/${id}/`)
      .then((res) => setOrder(res.data))
      .catch((err) => console.error("Could not fetch order confirmation", err))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading your order confirmation...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="empty-state">
        <h2>Order not found</h2>
        <p>Could not retrieve order #{id}.</p>
        <Link to="/" className="btn-primary">
          Return Home
        </Link>
      </div>
    );
  }

  const isEsewa = methodParam === "esewa" || order.payment_method === "esewa";

  return (
    <div className="order-success-container">
      <div className="success-banner-card">
        <div className="success-icon-bubble">🎉</div>
        <h1>Order Confirmed!</h1>
        <p className="success-subtitle">
          Thank you for supporting our local farming community! Your order has been registered and is being prepared.
        </p>

        <div className="order-key-info">
          <div className="key-item">
            <span className="key-label">Order Number</span>
            <span className="key-value">#{order.id}</span>
          </div>
          <div className="key-item">
            <span className="key-label">Total Amount</span>
            <span className="key-value highlight">Rs. {Number(order.total_amount).toFixed(2)}</span>
          </div>
          <div className="key-item">
            <span className="key-label">Payment Method</span>
            <span className="key-value">
              {isEsewa ? "💚 eSewa (Online)" : "💵 Cash on Delivery"}
            </span>
          </div>
          <div className="key-item">
            <span className="key-label">Payment Status</span>
            <span className={`status-tag ${order.payment_status}`}>
              {order.payment_status.toUpperCase()}
            </span>
          </div>
        </div>

        <div className="delivery-summary-box">
          <h3>📍 Shipping To:</h3>
          <p>
            <strong>{order.delivery_name}</strong> ({order.delivery_phone})
          </p>
          <p>{order.delivery_address}, {order.delivery_city}</p>
        </div>

        {order.items && order.items.length > 0 && (
          <div className="confirmed-items-list">
            <h3>Items in this Order:</h3>
            {order.items.map((it) => (
              <div className="confirmed-item-row" key={it.id}>
                <img
                  src={getProductImageUrl(it.product_image)}
                  alt={it.product_name}
                  onError={handleImageError}
                />
                <div className="confirmed-item-meta">
                  <span className="item-name">{it.product_name}</span>
                  <span className="item-qty">
                    {it.quantity} {it.product_unit || "kg"} × Rs. {Number(it.price).toFixed(2)}
                  </span>
                </div>
                <strong>Rs. {(Number(it.price) * it.quantity).toFixed(2)}</strong>
              </div>
            ))}
          </div>
        )}

        <div className="success-actions">
          <Link to="/orders" className="btn-primary">
            View All My Orders
          </Link>
          <Link to="/" className="btn-secondary">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
