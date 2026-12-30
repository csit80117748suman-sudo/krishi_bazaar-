import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { getProductImageUrl, handleImageError } from "../utils/imageHelper";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/orders/")
      .then((res) => {
        setOrders(Array.isArray(res.data) ? res.data : res.data.results || []);
      })
      .catch((err) => console.error("Could not fetch orders", err))
      .finally(() => setLoading(false));
  }, []);

  const filteredOrders =
    filterStatus === "all"
      ? orders
      : orders.filter((o) => o.order_status === filterStatus);

  const getStatusBadge = (status) => {
    switch (status) {
      case "delivered":
        return <span className="status-badge delivered">✓ Delivered</span>;
      case "out_for_delivery":
        return <span className="status-badge shipping">🚚 Out for Delivery</span>;
      case "confirmed":
        return <span className="status-badge confirmed">⏳ Confirmed</span>;
      case "cancelled":
        return <span className="status-badge cancelled">✕ Cancelled</span>;
      default:
        return <span className="status-badge pending">⏱️ Pending</span>;
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading your orders...</p>
      </div>
    );
  }

  return (
    <div className="orders-page-container">
      <div className="page-header-row">
        <div>
          <h1>📦 My Order History</h1>
          <p>Track your past and active farm produce orders</p>
        </div>
        <Link to="/" className="btn-primary-sm">
          + Place New Order
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="filter-pill-bar">
        {["all", "pending", "confirmed", "out_for_delivery", "delivered", "cancelled"].map((st) => (
          <button
            key={st}
            className={`pill-btn ${filterStatus === st ? "active" : ""}`}
            onClick={() => setFilterStatus(st)}
          >
            {st === "all"
              ? `All (${orders.length})`
              : st === "out_for_delivery"
              ? "Out for Delivery"
              : st.charAt(0).toUpperCase() + st.slice(1)}
          </button>
        ))}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📦</div>
          <h3>No orders found</h3>
          <p>You haven't placed any orders matching this filter.</p>
          <Link to="/" className="btn-primary">
            Explore Farm Products
          </Link>
        </div>
      ) : (
        <div className="orders-stack">
          {filteredOrders.map((order) => (
            <div className="order-card-detailed" key={order.id}>
              <div className="order-card-header">
                <div className="order-id-meta">
                  <span className="order-number">Order #{order.id}</span>
                  <span className="order-date">
                    📅 {new Date(order.created_at).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="order-badges">
                  {getStatusBadge(order.order_status)}
                  <span className={`payment-pill ${order.payment_status}`}>
                    {order.payment_method === "esewa" ? "eSewa" : "COD"} • {order.payment_status.toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="order-card-body">
                <div className="order-items-compact-grid">
                  {order.items.map((item) => (
                    <div className="order-line-item" key={item.id}>
                      <img
                        src={getProductImageUrl(item.product_image)}
                        alt={item.product_name}
                        onError={handleImageError}
                      />
                      <div className="line-meta">
                        <span className="line-name">{item.product_name}</span>
                        <span className="line-seller">Seller: {item.seller_name || "Local Farmer"}</span>
                        <span className="line-cost">
                          {item.quantity} {item.product_unit || "kg"} × Rs. {Number(item.price).toFixed(2)}
                        </span>
                      </div>
                      <strong className="line-total">
                        Rs. {(Number(item.price) * item.quantity).toFixed(2)}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="order-footer-details">
                  <div className="shipping-mini-address">
                    📍 <strong>Delivery to:</strong> {order.delivery_name} ({order.delivery_phone})
                    <br />
                    {order.delivery_address}, {order.delivery_city}
                  </div>

                  <div className="order-grand-total">
                    <span>Total Paid/Payable:</span>
                    <strong>Rs. {Number(order.total_amount).toFixed(2)}</strong>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
