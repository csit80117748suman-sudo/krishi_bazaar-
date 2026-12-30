import { useEffect, useState } from "react";
import api from "../api/axios";
import { getProductImageUrl, handleImageError } from "../utils/imageHelper";

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("overview"); // overview, users, orders, products, categories
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // Filter states
  const [userRoleFilter, setUserRoleFilter] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("");

  // Category modal / form
  const [newCatName, setNewCatName] = useState("");
  const [newCatIcon, setNewCatIcon] = useState("🌱");
  const [editingCat, setEditingCat] = useState(null);

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: "", text: "" }), 4000);
  };

  const loadStats = async () => {
    try {
      const res = await api.get("/auth/admin/stats/");
      setStats(res.data);
    } catch (err) {
      console.error("Could not fetch admin stats", err);
    }
  };

  const loadUsers = async () => {
    try {
      const params = {};
      if (userRoleFilter) params.role = userRoleFilter;
      if (userSearch) params.search = userSearch;
      const res = await api.get("/auth/admin/users/", { params });
      setUsers(Array.isArray(res.data) ? res.data : res.data.results || []);
    } catch (err) {
      console.error("Could not fetch users", err);
    }
  };

  const loadOrders = async () => {
    try {
      const params = {};
      if (orderStatusFilter) params.order_status = orderStatusFilter;
      const res = await api.get("/orders/admin/", { params });
      setOrders(Array.isArray(res.data) ? res.data : res.data.results || []);
    } catch (err) {
      console.error("Could not fetch orders", err);
    }
  };

  const loadProducts = async () => {
    try {
      const res = await api.get("/products/admin_all/");
      setProducts(Array.isArray(res.data) ? res.data : res.data.results || []);
    } catch (err) {
      console.error("Could not fetch all products", err);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await api.get("/categories/");
      setCategories(Array.isArray(res.data) ? res.data : res.data.results || []);
    } catch (err) {
      console.error("Could not fetch categories", err);
    }
  };

  const refreshCurrentTab = async () => {
    if (activeTab === "overview") {
      setLoading(true);
      await loadStats();
      setLoading(false);
    } else if (activeTab === "users") {
      await loadUsers();
    } else if (activeTab === "orders") {
      await loadOrders();
    } else if (activeTab === "products") {
      await loadProducts();
    } else if (activeTab === "categories") {
      await loadCategories();
    }
  };

  useEffect(() => {
    loadStats();
    loadUsers();
    loadOrders();
    loadProducts();
    loadCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    refreshCurrentTab();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, userRoleFilter, userSearch, orderStatusFilter]);

  // User Actions
  async function toggleUserActive(u) {
    try {
      await api.patch(`/auth/admin/users/${u.id}/`, { is_active: !u.is_active });
      showFeedback("success", `User "${u.username}" status updated.`);
      loadUsers();
    } catch {
      showFeedback("error", "Could not update user status.");
    }
  }

  async function toggleSellerApproval(u) {
    try {
      await api.patch(`/auth/admin/users/${u.id}/`, { is_approved: !u.is_approved });
      showFeedback("success", `Seller "${u.shop_name || u.username}" approval updated.`);
      loadUsers();
    } catch {
      showFeedback("error", "Could not update seller approval.");
    }
  }

  // Order Actions
  async function updateOrderStatus(orderId, orderStatus) {
    try {
      await api.patch(`/orders/${orderId}/status/`, { order_status: orderStatus });
      showFeedback("success", `Order #${orderId} status set to ${orderStatus}.`);
      loadOrders();
      loadStats();
    } catch {
      showFeedback("error", "Failed to update order status.");
    }
  }

  async function updateOrderPayment(orderId, paymentStatus) {
    try {
      await api.patch(`/orders/${orderId}/status/`, { payment_status: paymentStatus });
      showFeedback("success", `Order #${orderId} payment set to ${paymentStatus}.`);
      loadOrders();
      loadStats();
    } catch {
      showFeedback("error", "Failed to update payment status.");
    }
  }

  // Product Actions
  async function toggleProductAvailability(p) {
    try {
      await api.patch(`/products/${p.id}/`, { is_available: !p.is_available });
      showFeedback("success", `Product "${p.product_name}" visibility changed.`);
      loadProducts();
    } catch {
      showFeedback("error", "Could not update product.");
    }
  }

  async function deleteProduct(p) {
    if (!window.confirm(`Delete product "${p.product_name}" completely?`)) return;
    try {
      await api.delete(`/products/${p.id}/`);
      showFeedback("success", `Product "${p.product_name}" removed.`);
      loadProducts();
      loadStats();
    } catch {
      showFeedback("error", "Could not delete product.");
    }
  }

  // Category Actions
  async function handleSaveCategory(e) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      if (editingCat) {
        await api.patch(`/categories/${editingCat.id}/`, {
          name: newCatName,
          icon: newCatIcon,
        });
        showFeedback("success", `Category "${newCatName}" updated.`);
      } else {
        await api.post("/categories/", {
          name: newCatName,
          icon: newCatIcon,
        });
        showFeedback("success", `Category "${newCatName}" created.`);
      }
      setNewCatName("");
      setNewCatIcon("🌱");
      setEditingCat(null);
      loadCategories();
    } catch (err) {
      showFeedback("error", "Could not save category.");
    }
  }

  async function deleteCategory(c) {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try {
      await api.delete(`/categories/${c.id}/`);
      showFeedback("success", `Category "${c.name}" deleted.`);
      loadCategories();
    } catch {
      showFeedback("error", "Could not delete category.");
    }
  }

  return (
    <div className="admin-hub-layout">
      {/* Header */}
      <div className="admin-header-row">
        <div>
          <h1>⚡ Platform Administration Hub</h1>
          <p>Complete control center for Users, Orders, Products, and System Categories</p>
        </div>
        <div className="admin-header-actions">
          <a
            href="http://localhost:8000/admin/"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary-sm"
          >
            ⚙️ Open Django Admin Panel
          </a>
        </div>
      </div>

      {feedback.text && (
        <div className={`feedback-alert ${feedback.type}`}>{feedback.text}</div>
      )}

      {/* Tabs Navigation */}
      <div className="admin-nav-tabs">
        <button
          className={`tab-btn ${activeTab === "overview" ? "active" : ""}`}
          onClick={() => setActiveTab("overview")}
        >
          📊 Overview
        </button>
        <button
          className={`tab-btn ${activeTab === "users" ? "active" : ""}`}
          onClick={() => setActiveTab("users")}
        >
          👥 Users Management
        </button>
        <button
          className={`tab-btn ${activeTab === "orders" ? "active" : ""}`}
          onClick={() => setActiveTab("orders")}
        >
          📦 Orders Control
        </button>
        <button
          className={`tab-btn ${activeTab === "products" ? "active" : ""}`}
          onClick={() => setActiveTab("products")}
        >
          🌾 Products Directory
        </button>
        <button
          className={`tab-btn ${activeTab === "categories" ? "active" : ""}`}
          onClick={() => setActiveTab("categories")}
        >
          🏷️ Categories
        </button>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading dashboard records...</p>
        </div>
      ) : (
        <>
          {/* Tab Content: OVERVIEW */}
          {activeTab === "overview" && stats && (
            <div className="admin-overview-section">
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-icon">👥</div>
              <div className="metric-info">
                <span className="metric-title">Total Registered Users</span>
                <strong className="metric-number">{stats.total_users}</strong>
                <small>{stats.total_buyers} Buyers • {stats.total_sellers} Sellers</small>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon">🌾</div>
              <div className="metric-info">
                <span className="metric-title">Live Produce Products</span>
                <strong className="metric-number">{stats.total_products}</strong>
                <small>{stats.active_products} Active in Storefront</small>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon">📦</div>
              <div className="metric-info">
                <span className="metric-title">Total Orders Placed</span>
                <strong className="metric-number">{stats.total_orders}</strong>
                <small>Platform-wide transaction volume</small>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon">💰</div>
              <div className="metric-info">
                <span className="metric-title">Total Paid Revenue</span>
                <strong className="metric-number">Rs. {(Number(stats.total_revenue) || 0).toFixed(2)}</strong>
                <small>Gross Value: Rs. {(Number(stats.total_sales_value) || 0).toFixed(2)}</small>
              </div>
            </div>
          </div>

          <div className="overview-split-cards">
            <div className="card-box">
              <h3>Order Status Distribution</h3>
              <div className="status-bars-list">
                {Object.entries(stats.order_status_breakdown || {}).map(([st, cnt]) => (
                  <div className="status-progress-row" key={st}>
                    <span className="status-label">{st.replace(/_/g, " ").toUpperCase()}</span>
                    <div className="bar-track">
                      <div
                        className={`bar-fill ${st}`}
                        style={{
                          width: `${stats.total_orders ? (cnt / stats.total_orders) * 100 : 0}%`,
                        }}
                      ></div>
                    </div>
                    <strong className="count-label">{cnt}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="card-box">
              <h3>Payment Status Distribution</h3>
              <div className="status-bars-list">
                {Object.entries(stats.payment_status_breakdown || {}).map(([st, cnt]) => (
                  <div className="status-progress-row" key={st}>
                    <span className="status-label">{st.toUpperCase()}</span>
                    <div className="bar-track">
                      <div
                        className={`bar-fill payment-${st}`}
                        style={{
                          width: `${stats.total_orders ? (cnt / stats.total_orders) * 100 : 0}%`,
                        }}
                      ></div>
                    </div>
                    <strong className="count-label">{cnt}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: USERS */}
      {activeTab === "users" && (
        <div className="admin-tab-content">
          <div className="tab-toolbar">
            <input
              type="text"
              placeholder="Search by username, email, full name, shop..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              className="toolbar-search-input"
            />
            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="toolbar-select"
            >
              <option value="">All Roles</option>
              <option value="buyer">Buyers Only</option>
              <option value="seller">Sellers Only</option>
              <option value="admin">Admins Only</option>
            </select>
          </div>

          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Phone / Address</th>
                  <th>Shop (Seller)</th>
                  <th>Approval</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.username}</strong>
                      <br />
                      <small>{u.email}</small>
                      <br />
                      <small className="cell-desc">{u.full_name}</small>
                    </td>
                    <td>
                      <span className={`role-pill role-${u.role}`}>{u.role.toUpperCase()}</span>
                    </td>
                    <td>
                      <small>{u.phone || "N/A"}</small>
                      <br />
                      <small>{u.address || "N/A"}</small>
                    </td>
                    <td>
                      {u.role === "seller" ? (
                        <>
                          <strong>{u.shop_name || "N/A"}</strong>
                          <br />
                          <small>{u.shop_address || ""}</small>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      {u.role === "seller" ? (
                        <button
                          onClick={() => toggleSellerApproval(u)}
                          className={`btn-status-toggle ${u.is_approved ? "active" : "inactive"}`}
                        >
                          {u.is_approved ? "✓ Approved" : "⏳ Pending"}
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      <span className={`badge-active ${u.is_active ? "active" : "inactive"}`}>
                        {u.is_active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td>
                      <button
                        onClick={() => toggleUserActive(u)}
                        className={`btn-secondary-sm ${u.is_active ? "btn-danger-outline" : "btn-success-outline"}`}
                      >
                        {u.is_active ? "Disable" : "Enable"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: ORDERS */}
      {activeTab === "orders" && (
        <div className="admin-tab-content">
          <div className="tab-toolbar">
            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="toolbar-select"
            >
              <option value="">All Order Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Order Status</th>
                  <th>Delivery Address</th>
                  <th>Items</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <strong>#{o.id}</strong>
                      <br />
                      <small>{new Date(o.created_at).toLocaleDateString()}</small>
                    </td>
                    <td>
                      <strong>{o.delivery_name || o.buyer_username}</strong>
                      <br />
                      <small>{o.delivery_phone}</small>
                    </td>
                    <td>
                      <strong>Rs. {Number(o.total_amount).toFixed(2)}</strong>
                    </td>
                    <td>
                      <div className="payment-stack">
                        <small>{o.payment_method === "esewa" ? "💚 eSewa" : "💵 COD"}</small>
                        <select
                          value={o.payment_status}
                          onChange={(e) => updateOrderPayment(o.id, e.target.value)}
                          className={`payment-select ${o.payment_status}`}
                        >
                          <option value="pending">Pending</option>
                          <option value="paid">Paid</option>
                          <option value="failed">Failed</option>
                        </select>
                      </div>
                    </td>
                    <td>
                      <select
                        value={o.order_status}
                        onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                        className={`status-select ${o.order_status}`}
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="out_for_delivery">Out for Delivery</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td>
                      <small>
                        {o.delivery_address}, {o.delivery_city}
                      </small>
                    </td>
                    <td>
                      <small>
                        {o.items?.map((it) => `${it.product_name} (${it.quantity})`).join(", ")}
                      </small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: PRODUCTS */}
      {activeTab === "products" && (
        <div className="admin-tab-content">
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Produce</th>
                  <th>Seller</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Sold</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="table-product-cell">
                      <img
                        src={getProductImageUrl(p.image)}
                        alt={p.product_name}
                        onError={handleImageError}
                        className="table-thumb"
                      />
                      <div>
                        <strong>{p.product_name}</strong>
                      </div>
                    </td>
                    <td>
                      <strong>{p.seller_name || "Seller #" + p.seller_id}</strong>
                    </td>
                    <td>
                      <span className="category-pill-sm">{p.category_name || "General"}</span>
                    </td>
                    <td>
                      <strong>Rs. {Number(p.price).toFixed(2)}</strong> / {p.unit}
                    </td>
                    <td>
                      {p.stock_quantity} {p.unit}
                    </td>
                    <td>{p.total_sold}</td>
                    <td>
                      <button
                        onClick={() => toggleProductAvailability(p)}
                        className={`btn-status-toggle ${p.is_available ? "active" : "inactive"}`}
                      >
                        {p.is_available ? "🟢 Active" : "🔴 Hidden"}
                      </button>
                    </td>
                    <td>
                      <button
                        onClick={() => deleteProduct(p)}
                        className="btn-action-delete"
                        title="Delete product"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: CATEGORIES */}
      {activeTab === "categories" && (
        <div className="admin-tab-content categories-management-grid">
          <div className="category-form-card">
            <h3>{editingCat ? "✏️ Edit Category" : "➕ Add New Category"}</h3>
            <form onSubmit={handleSaveCategory}>
              <div className="form-group">
                <label>Category Icon (Emoji)</label>
                <input
                  value={newCatIcon}
                  onChange={(e) => setNewCatIcon(e.target.value)}
                  placeholder="e.g. 🥦, 🍎, 🌾"
                  required
                />
              </div>

              <div className="form-group">
                <label>Category Name</label>
                <input
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g. Exotic Fruits"
                  required
                />
              </div>

              <div className="cat-form-actions">
                {editingCat && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setEditingCat(null);
                      setNewCatName("");
                      setNewCatIcon("🌱");
                    }}
                  >
                    Cancel
                  </button>
                )}
                <button type="submit" className="btn-primary">
                  {editingCat ? "Update Category" : "Create Category"}
                </button>
              </div>
            </form>
          </div>

          <div className="categories-list-card">
            <h3>Active Categories ({categories.length})</h3>
            <div className="categories-stack">
              {categories.map((c) => (
                <div className="category-item-admin" key={c.id}>
                  <span className="cat-icon-lg">{c.icon}</span>
                  <div className="cat-meta">
                    <strong>{c.name}</strong>
                    <small>{c.product_count || 0} Products Listed</small>
                  </div>
                  <div className="cat-actions">
                    <button
                      onClick={() => {
                        setEditingCat(c);
                        setNewCatName(c.name);
                        setNewCatIcon(c.icon);
                      }}
                      className="btn-secondary-sm"
                    >
                      ✏️
                    </button>
                    <button onClick={() => deleteCategory(c)} className="btn-action-delete">
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
