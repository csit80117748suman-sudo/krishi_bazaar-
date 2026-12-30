import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { getProductImageUrl, handleImageError } from "../utils/imageHelper";
import ProductCard from "../components/ProductCard";

export default function ProductDetail() {
  const { id } = useParams();
  const { user, refreshCartCount } = useAuth();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setQty(1);
    setFeedback({ type: "", text: "" });

    api
      .get(`/products/${id}/`)
      .then((res) => {
        setProduct(res.data);
        if (res.data.category) {
          api
            .get("/products/", { params: { category: res.data.category } })
            .then((catRes) => {
              const list = Array.isArray(catRes.data)
                ? catRes.data
                : catRes.data.results || [];
              setRelated(list.filter((p) => p.id !== res.data.id).slice(0, 4));
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        console.error("Could not fetch product details", err);
      })
      .finally(() => setLoading(false));
  }, [id]);

  async function addToCart() {
    if (!user) {
      navigate("/login");
      return;
    }
    if (user.role !== "buyer") {
      setFeedback({
        type: "error",
        text: "You are logged in as a " + user.role + ". Only buyers can purchase products.",
      });
      return;
    }
    if (product.stock_quantity < qty) {
      setFeedback({
        type: "error",
        text: `Only ${product.stock_quantity} ${product.unit} available in stock.`,
      });
      return;
    }

    setAdding(true);
    setFeedback({ type: "", text: "" });

    try {
      await api.post("/cart/", { product: product.id, quantity: qty });
      await refreshCartCount();
      setFeedback({
        type: "success",
        text: `✓ Added ${qty} ${product.unit} to your cart successfully!`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.quantity || "Could not add item to cart.",
      });
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading produce details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="empty-state">
        <h2>Product not found</h2>
        <p>The product you are looking for may have been removed or is unavailable.</p>
        <Link to="/" className="btn-primary">
          Back to Store
        </Link>
      </div>
    );
  }

  const imgSrc = getProductImageUrl(product.image);
  const isOutOfStock = product.stock_quantity <= 0 || !product.is_available;
  const subtotal = (Number(product.price) * qty).toFixed(2);

  return (
    <div className="product-detail-page">
      <div className="breadcrumb">
        <Link to="/">Store</Link> <span>/</span>{" "}
        {product.category_name && (
          <>
            <span>{product.category_name}</span> <span>/</span>{" "}
          </>
        )}
        <span className="current">{product.product_name}</span>
      </div>

      <div className="product-detail-card">
        <div className="product-image-showcase">
          <img
            src={imgSrc}
            alt={product.product_name}
            onError={handleImageError}
            className="main-product-img"
          />
          {product.category_name && (
            <span className="category-overlay-badge">{product.category_name}</span>
          )}
        </div>

        <div className="product-specs">
          <div className="seller-box">
            <span className="seller-avatar">👨‍🌾</span>
            <div>
              <div className="seller-label">Grown & Sold by</div>
              <div className="seller-name-large">
                {product.seller_name || "Verified Local Farmer"}
              </div>
            </div>
          </div>

          <h1 className="product-title-lg">{product.product_name}</h1>

          <div className="price-container">
            <div className="price-main">
              Rs. {Number(product.price).toFixed(2)}
              <span className="price-unit"> / {product.unit}</span>
            </div>
            <div className="stock-indicator">
              {isOutOfStock ? (
                <span className="stock-pill out">Out of Stock</span>
              ) : (
                <span className="stock-pill in">
                  ✓ In Stock: {product.stock_quantity} {product.unit} Available
                </span>
              )}
            </div>
          </div>

          <div className="product-description-block">
            <h3>Description & Origin</h3>
            <p>{product.description || "Fresh local farm produce with natural taste and nutrients."}</p>
          </div>

          {/* Quantity and Cart Interaction */}
          {!isOutOfStock && (
            <div className="purchase-controls">
              <div className="quantity-selector">
                <label>Quantity ({product.unit}):</label>
                <div className="stepper">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    disabled={qty <= 1}
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={product.stock_quantity}
                    value={qty}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (val > 0) setQty(Math.min(val, product.stock_quantity));
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(product.stock_quantity, q + 1))}
                    disabled={qty >= product.stock_quantity}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="subtotal-preview">
                Subtotal: <strong>Rs. {subtotal}</strong>
              </div>

              {(!user || user.role === "buyer") && (
                <button
                  className="btn-add-to-cart"
                  onClick={addToCart}
                  disabled={adding}
                >
                  {adding ? "Adding to Cart..." : "🛒 Add to Cart"}
                </button>
              )}

              {user && user.role !== "buyer" && (
                <div className="notice-box">
                  You are logged in as <strong>{user.role}</strong>. Buyer account required to place orders.
                </div>
              )}
            </div>
          )}

          {feedback.text && (
            <div className={`feedback-alert ${feedback.type}`}>
              {feedback.text}
              {feedback.type === "success" && (
                <Link to="/cart" className="view-cart-link">
                  View Cart →
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Related Produce */}
      {related.length > 0 && (
        <section className="related-products-section">
          <h2>More Fresh {product.category_name || "Items"}</h2>
          <div className="product-grid">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
