import { useEffect, useState } from "react";
import api from "../api/axios";
import ProductCard from "../components/ProductCard";

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [ordering, setOrdering] = useState("-created_at");
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/categories/")
      .then((res) => setCategories(Array.isArray(res.data) ? res.data : res.data.results || []))
      .catch((err) => console.error("Could not fetch categories", err));
  }, []);

  const loadProducts = () => {
    setLoading(true);
    const params = {};
    if (category) params.category = category;
    if (search) params.search = search;
    if (ordering) params.ordering = ordering;

    api
      .get("/products/", { params })
      .then((res) => {
        const raw = Array.isArray(res.data) ? res.data : res.data.results || [];
        if (onlyInStock) {
          setProducts(raw.filter((p) => p.is_available && p.stock_quantity > 0));
        } else {
          setProducts(raw);
        }
      })
      .catch((err) => console.error("Could not fetch products", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, search, ordering, onlyInStock]);

  const clearFilters = () => {
    setCategory("");
    setSearch("");
    setOrdering("-created_at");
    setOnlyInStock(false);
  };

  return (
    <div className="store-page">
      {/* Hero Section */}
      <section className="store-hero">
        <div className="hero-content">
          <span className="hero-badge">🌿 100% Direct From Farmers</span>
          <h1 className="hero-title">
            Fresh, Healthy Farm Produce <br /> Delivered Straight to Your Door
          </h1>
          <p className="hero-subtitle">
            Connecting local Nepali farmers directly with conscious consumers. Fair prices, organic goodness, guaranteed freshness.
          </p>

          <div className="hero-search-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="hero-search-input"
              placeholder="Search vegetables, fruits, grains, honey, milk..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="clear-search-btn" onClick={() => setSearch("")}>
                ✕
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Categories Filter Tabs */}
      <section className="categories-section">
        <div className="category-tabs">
          <button
            className={`cat-pill ${category === "" ? "active" : ""}`}
            onClick={() => setCategory("")}
          >
            🌾 All Products
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              className={`cat-pill ${category === String(c.id) ? "active" : ""}`}
              onClick={() => setCategory(String(c.id))}
            >
              <span className="cat-icon">{c.icon}</span> {c.name}
            </button>
          ))}
        </div>
      </section>

      {/* Filter and Sorting Toolbar */}
      <div className="catalog-toolbar">
        <div className="results-count">
          Showing <strong>{products.length}</strong> items
          {(category || search || onlyInStock) && (
            <button className="reset-filter-btn" onClick={clearFilters}>
              Clear Filters
            </button>
          )}
        </div>

        <div className="toolbar-controls">
          <label className="checkbox-toggle">
            <input
              type="checkbox"
              checked={onlyInStock}
              onChange={(e) => setOnlyInStock(e.target.checked)}
            />
            <span>In Stock Only</span>
          </label>

          <div className="sort-wrapper">
            <label>Sort by:</label>
            <select
              value={ordering}
              onChange={(e) => setOrdering(e.target.value)}
              className="sort-select"
            >
              <option value="-created_at">✨ Newest Arrivals</option>
              <option value="price">💵 Price: Low to High</option>
              <option value="-price">💎 Price: High to Low</option>
              <option value="-total_sold">🔥 Most Popular / Best Selling</option>
              <option value="product_name">🔤 Name (A - Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Harvesting products for you...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🌱</div>
          <h3>No products match your search</h3>
          <p>Try searching for another item or clear your current filters.</p>
          <button className="btn-primary" onClick={clearFilters}>
            Browse All Items
          </button>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} onCartUpdated={loadProducts} />
          ))}
        </div>
      )}
    </div>
  );
}
