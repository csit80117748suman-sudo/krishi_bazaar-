import { useEffect, useState } from "react";
import api from "../api/axios";
import { getProductImageUrl, handleImageError } from "../utils/imageHelper";

const initialProductForm = {
  product_name: "",
  description: "",
  price: "",
  stock_quantity: "",
  unit: "kg",
  category: "1",
};

export default function SellerDashboard() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(initialProductForm);
  const [editingId, setEditingId] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        api.get("/products/mine/"),
        api.get("/categories/"),
      ]);
      setProducts(Array.isArray(prodRes.data) ? prodRes.data : prodRes.data.results || []);
      setCategories(Array.isArray(catRes.data) ? catRes.data : catRes.data.results || []);
    } catch (err) {
      console.error("Could not load seller data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateField = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...initialProductForm,
      category: categories[0]?.id ? String(categories[0].id) : "1",
    });
    setImageFile(null);
    setImagePreview("");
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const openEditModal = (p) => {
    setEditingId(p.id);
    setForm({
      product_name: p.product_name,
      description: p.description || "",
      price: p.price,
      stock_quantity: p.stock_quantity,
      unit: p.unit || "kg",
      category: String(p.category || categories[0]?.id || "1"),
    });
    setImageFile(null);
    setImagePreview(getProductImageUrl(p.image));
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setImageFile(null);
    setImagePreview("");
  };

  async function handleSaveProduct(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    const data = new FormData();
    data.append("product_name", form.product_name);
    data.append("description", form.description);
    data.append("price", form.price);
    data.append("stock_quantity", form.stock_quantity);
    data.append("unit", form.unit);
    data.append("category", form.category);

    if (imageFile) {
      data.append("image", imageFile);
    }

    try {
      if (editingId) {
        await api.patch(`/products/${editingId}/`, data, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setSuccess("Product updated successfully!");
      } else {
        await api.post("/products/", data, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setSuccess("New product added to your inventory!");
      }
      closeModal();
      loadData();
    } catch (err) {
      const errData = err.response?.data;
      setError(
        typeof errData === "object"
          ? Object.values(errData).flat().join(" ")
          : "Failed to save product. Please check the fields."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailable(p) {
    try {
      await api.patch(`/products/${p.id}/`, { is_available: !p.is_available });
      loadData();
    } catch {
      alert("Could not update product availability.");
    }
  }

  async function deleteProduct(id, name) {
    if (!window.confirm(`Are you sure you want to permanently delete "${name}"?`)) return;
    try {
      await api.delete(`/products/${id}/`);
      loadData();
    } catch {
      alert("Could not delete product.");
    }
  }

  // Calculate metrics
  const totalListings = products.length;
  const activeListings = products.filter((p) => p.is_available).length;
  const totalUnitsSold = products.reduce((s, p) => s + (p.total_sold || 0), 0);
  const totalStockUnits = products.reduce((s, p) => s + (p.stock_quantity || 0), 0);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading seller dashboard...</p>
      </div>
    );
  }

  return (
    <div className="seller-hub-container">
      <div className="seller-hub-header">
        <div>
          <h1>🌾 Seller Produce Hub</h1>
          <p>Manage your inventory, pricing, stock levels, and store listings</p>
        </div>
        <button className="btn-primary" onClick={openAddModal}>
          + Add New Produce
        </button>
      </div>

      {/* Metrics Bar */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-icon">📦</div>
          <div className="metric-info">
            <span className="metric-title">Total Products</span>
            <strong className="metric-number">{totalListings}</strong>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">🟢</div>
          <div className="metric-info">
            <span className="metric-title">Active for Sale</span>
            <strong className="metric-number">{activeListings}</strong>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">📈</div>
          <div className="metric-info">
            <span className="metric-title">Total Units Sold</span>
            <strong className="metric-number">{totalUnitsSold}</strong>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">🌾</div>
          <div className="metric-info">
            <span className="metric-title">Current In-Stock Units</span>
            <strong className="metric-number">{totalStockUnits}</strong>
          </div>
        </div>
      </div>

      {success && <div className="feedback-alert success">{success}</div>}
      {error && <div className="feedback-alert error">{error}</div>}

      {/* Inventory Table */}
      <div className="inventory-card">
        <div className="card-top-bar">
          <h2>Your Farm Products Inventory</h2>
          <span className="badge-count">{products.length} Items</span>
        </div>

        {products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🌱</div>
            <h3>No products listed yet</h3>
            <p>Start selling your farm produce by clicking "+ Add New Produce" above.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Produce</th>
                  <th>Category</th>
                  <th>Unit Price</th>
                  <th>Stock Available</th>
                  <th>Total Sold</th>
                  <th>Store Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const imgSrc = getProductImageUrl(p.image);
                  return (
                    <tr key={p.id}>
                      <td className="table-product-cell">
                        <img
                          src={imgSrc}
                          alt={p.product_name}
                          onError={handleImageError}
                          className="table-thumb"
                        />
                        <div>
                          <strong>{p.product_name}</strong>
                          <small className="cell-desc">
                            {p.description ? p.description.slice(0, 45) + "..." : "No description"}
                          </small>
                        </div>
                      </td>
                      <td>
                        <span className="category-pill-sm">{p.category_name || "General"}</span>
                      </td>
                      <td>
                        <strong>Rs. {Number(p.price).toFixed(2)}</strong> / {p.unit}
                      </td>
                      <td>
                        <span className={p.stock_quantity > 0 ? "stock-ok" : "stock-low"}>
                          {p.stock_quantity} {p.unit}
                        </span>
                      </td>
                      <td>
                        <strong>{p.total_sold} {p.unit}</strong>
                      </td>
                      <td>
                        <button
                          onClick={() => toggleAvailable(p)}
                          className={`btn-status-toggle ${p.is_available ? "active" : "inactive"}`}
                          title="Click to toggle availability"
                        >
                          {p.is_available ? "🟢 Active" : "🔴 Hidden"}
                        </button>
                      </td>
                      <td className="table-actions">
                        <button
                          onClick={() => openEditModal(p)}
                          className="btn-action-edit"
                          title="Edit product"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => deleteProduct(p.id, p.product_name)}
                          className="btn-action-delete"
                          title="Delete product"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {showModal && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId ? "✏️ Edit Farm Produce" : "🌱 Add New Farm Produce"}</h2>
              <button className="modal-close-btn" onClick={closeModal}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="modal-form">
              <div className="modal-body-grid">
                <div className="form-group full-width">
                  <label>Produce Name *</label>
                  <input
                    placeholder="e.g. Fresh Organic Tomatoes"
                    required
                    value={form.product_name}
                    onChange={updateField("product_name")}
                  />
                </div>

                <div className="form-group">
                  <label>Category *</label>
                  <select value={form.category} onChange={updateField("category")}>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.icon} {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Unit of Measure *</label>
                  <input
                    placeholder="e.g. kg, dozen, liter, bunch, crate"
                    required
                    value={form.unit}
                    onChange={updateField("unit")}
                  />
                </div>

                <div className="form-group">
                  <label>Price per Unit (Rs.) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 85.00"
                    required
                    value={form.price}
                    onChange={updateField("price")}
                  />
                </div>

                <div className="form-group">
                  <label>Initial Stock Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 100"
                    required
                    value={form.stock_quantity}
                    onChange={updateField("stock_quantity")}
                  />
                </div>

                <div className="form-group full-width">
                  <label>Description & Farming Methods</label>
                  <textarea
                    rows={3}
                    placeholder="Describe taste, freshness, harvest location, organic certification..."
                    value={form.description}
                    onChange={updateField("description")}
                  />
                </div>

                <div className="form-group full-width">
                  <label>Product Photo</label>
                  <input type="file" accept="image/*" onChange={handleImageChange} />
                  {imagePreview && (
                    <div className="image-preview-container">
                      <img src={imagePreview} alt="Preview" onError={handleImageError} />
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? "Saving Produce..." : editingId ? "Save Changes" : "Create Listing"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
