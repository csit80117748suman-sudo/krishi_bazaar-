import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import { getProductImageUrl, handleImageError } from "../utils/imageHelper";
import { useState } from "react";

export default function ProductCard({ product, onCartUpdated }) {
  const { user, refreshCartCount } = useAuth();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [addedMsg, setAddedMsg] = useState("");

  const imgSrc = getProductImageUrl(product.image);
  const isOutOfStock = product.stock_quantity <= 0 || !product.is_available;

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      navigate("/login");
      return;
    }
    if (user.role !== "buyer") {
      alert("Only buyers can purchase items.");
      return;
    }
    if (isOutOfStock) return;

    setAdding(true);
    try {
      await api.post("/cart/", { product: product.id, quantity: 1 });
      await refreshCartCount();
      if (onCartUpdated) onCartUpdated();
      setAddedMsg("✓ Added!");
      setTimeout(() => setAddedMsg(""), 1800);
    } catch (err) {
      alert(err.response?.data?.quantity || "Could not add to cart.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="product-card">
      <Link to={`/product/${product.id}`} className="product-card-link">
        <div className="product-img-wrapper">
          <img
            src={imgSrc}
            alt={product.product_name}
            onError={handleImageError}
            loading="lazy"
          />
          {product.category_name && (
            <span className="product-cat-badge">{product.category_name}</span>
          )}
          {isOutOfStock ? (
            <span className="stock-badge out-of-stock">Out of Stock</span>
          ) : (
            <span className="stock-badge in-stock">
              {product.stock_quantity} {product.unit} left
            </span>
          )}
        </div>

        <div className="product-info">
          <div className="seller-shop-name">
            🏬 {product.seller_name || "Local Farmer"}
          </div>
          <h3 className="product-title">{product.product_name}</h3>
          
          <div className="product-pricing">
            <span className="price-tag">Rs. {Number(product.price).toFixed(2)}</span>
            <span className="unit-tag">/ {product.unit}</span>
          </div>
        </div>
      </Link>

      <div className="card-actions">
        <Link to={`/product/${product.id}`} className="btn-secondary-sm">
          Details
        </Link>
        {(!user || user.role === "buyer") && (
          <button
            onClick={handleQuickAdd}
            disabled={isOutOfStock || adding}
            className={`btn-primary-sm ${addedMsg ? "btn-success" : ""}`}
          >
            {addedMsg || (adding ? "Adding..." : "+ Cart")}
          </button>
        )}
      </div>
    </div>
  );
}
