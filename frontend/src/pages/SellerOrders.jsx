import { useEffect, useState } from "react";
import api from "../api/axios";
import { getProductImageUrl, handleImageError } from "../utils/imageHelper";

export default function SellerOrders() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [feedback, setFeedback] = useState("");

  const loadOrders = () => {
    setLoading(true);
    api
      .get("/orders/seller/")
      .then((res) => {
        setOrders(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => console.error("Could not fetch seller orders", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  async function updateOrderStatus(orderId, newStatus) {
    setUpdatingId(orderId);
    setFeedback("");
    try {
      await api.patch(`/orders/${orderId}/status/`, { order_status: newStatus });
      setFeedback(`Order #${orderId} status updated to ${newStatus.replace(/_/g, " ")}.`);
      setTimeout(() => setFeedback(""), 3000);
      loadOrders();
    } catch (err) {
      alert("Could not update order status.");
    } finally {
      setUpdatingId(null);
    }
  }

  const filteredOrders =
    filter === "all" ? orders : orders.filter((o) => o.order_status === filter);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading your incoming customer orders...</p>
      </div>
    );
  }

  return (
    <div className="seller-orders-container">
      <div className="orders-header-row">
        <div>
          <h1>📋 Customer Orders For Your Produce</h1>
          <p>Fulfill, update status, and manage shipments for your farm sales</p>
        </div>
        <button onClick={loadOrders} className="btn-secondary-sm">
          🔄 Refresh
        </button>
      </div>

      {feedback && <div className="feedback-alert success">{feedback}</div>}

      {/* Filter Tabs */}
      <div className="filter-pill-bar">
        {["all", "pending", "confirmed", "out_for_delivery", "delivered", "cancelled"].map((st) => (
          <button
            key={st}
            className={`pill-btn ${filter === st ? "active" : ""}`}
            onClick={() => setFilter(st)}
          >
            {st === "all"
              ? `All Orders (${orders.length})`
              : st === "out_for_delivery"
              ? "Out for Delivery"
              : st.charAt(0).toUpperCase() + st.slice(1)}
          </button>
        ))}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📦</div>
          <h3>No customer orders found</h3>
          <p>Orders containing your listed produce will appear here.</p>
        </div>
      ) : (
        <div className="orders-stack">
          {filteredOrders.map((order) => {
            const sellerTotal = order.items.reduce(
              (s, it) => s + Number(it.price) * it.quantity,
              0
            );

            return (
              <div className="seller-order-card" key={order.id}>
                <div className="order-card-header">
                  <div className="order-id-meta">
                    <span className="order-number">Order #{order.id}</span>
                    <span className="order-date">
                      📅{" "}
                      {new Date(order.created_at).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  <div className="status-management-control">
                    <label>Fulfillment Status:</label>
                    <select
                      value={order.order_status}
                      disabled={updatingId === order.id}
                      onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                      className={`status-select ${order.order_status}`}
                    >
                      <option value="pending">⏱️ Pending</option>
                      <option value="confirmed">⏳ Confirmed</option>
                      <option value="out_for_delivery">🚚 Out for Delivery</option>
                      <option value="delivered">✓ Delivered</option>
                      <option value="cancelled">✕ Cancelled</option>
                    </select>
                  </div>
                </div>

                <div className="seller-order-body">
                  <div className="seller-items-section">
                    <h4>Items from your shop:</h4>
                    <div className="items-list">
                      {order.items.map((it) => (
                        <div className="seller-item-row" key={it.id}>
                          <img
                            src={getProductImageUrl(it.product_image)}
                            alt={it.product_name}
                            onError={handleImageError}
                          />
                          <div className="item-text">
                            <strong>{it.product_name}</strong>
                            <span>
                              {it.quantity} {it.product_unit || "kg"} × Rs. {Number(it.price).toFixed(2)}
                            </span>
                          </div>
                          <strong className="item-subtotal">
                            Rs. {(Number(it.price) * it.quantity).toFixed(2)}
                          </strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="customer-delivery-card">
                    <h4>📍 Customer & Shipping Info</h4>
                    <div className="cust-info-row">
                      <span>Buyer Name:</span>
                      <strong>{order.delivery_name || order.buyer_name || order.buyer_username}</strong>
                    </div>
                    <div className="cust-info-row">
                      <span>Phone:</span>
                      <a href={`tel:${order.delivery_phone}`}>{order.delivery_phone}</a>
                    </div>
                    <div className="cust-info-row">
                      <span>Address:</span>
                      <span>
                        {order.delivery_address}, {order.delivery_city}
                      </span>
                    </div>
                    <div className="cust-info-row">
                      <span>Payment:</span>
                      <span className={`payment-pill ${order.payment_status}`}>
                        {order.payment_method === "esewa" ? "eSewa" : "Cash on Delivery"} •{" "}
                        {order.payment_status.toUpperCase()}
                      </span>
                    </div>
                    <div className="divider"></div>
                    <div className="cust-info-row grand-row">
                      <span>Your Total for this Order:</span>
                      <span className="highlight-price">Rs. {sellerTotal.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
