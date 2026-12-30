import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout, cartCount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="site-header">
      <div className="navbar-container">
        <Link to="/" className="brand">
          <span className="brand-icon">🌱</span>
          <span className="brand-text">
            Krishi <span className="brand-accent">Bazzar</span>
          </span>
        </Link>

        <nav className="nav-links">
          <Link to="/" className={`nav-item ${isActive("/") ? "active" : ""}`}>
            🏪 Store
          </Link>

          {!user && (
            <>
              <Link to="/login" className={`nav-item ${isActive("/login") ? "active" : ""}`}>
                Sign In
              </Link>
              <Link to="/register" className="nav-btn-primary">
                Register
              </Link>
            </>
          )}

          {user && user.role === "buyer" && (
            <>
              <Link to="/cart" className={`nav-item cart-link ${isActive("/cart") ? "active" : ""}`}>
                🛒 Cart
                {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
              </Link>
              <Link to="/orders" className={`nav-item ${isActive("/orders") ? "active" : ""}`}>
                📦 My Orders
              </Link>
              <Link to="/profile" className={`nav-item ${isActive("/profile") ? "active" : ""}`}>
                👤 Profile
              </Link>
            </>
          )}

          {user && user.role === "seller" && (
            <>
              <Link
                to="/seller/dashboard"
                className={`nav-item ${isActive("/seller/dashboard") ? "active" : ""}`}
              >
                📊 My Products
              </Link>
              <Link
                to="/seller/orders"
                className={`nav-item ${isActive("/seller/orders") ? "active" : ""}`}
              >
                📋 Customer Orders
              </Link>
              <Link to="/profile" className={`nav-item ${isActive("/profile") ? "active" : ""}`}>
                👤 Profile
              </Link>
            </>
          )}

          {user && user.role === "admin" && (
            <>
              <Link
                to="/admin/dashboard"
                className={`nav-item ${isActive("/admin/dashboard") ? "active" : ""}`}
              >
                ⚡ Admin Hub
              </Link>
              <a
                href="http://localhost:8000/admin/"
                target="_blank"
                rel="noreferrer"
                className="nav-item"
              >
                ⚙️ Django Admin
              </a>
              <Link to="/profile" className={`nav-item ${isActive("/profile") ? "active" : ""}`}>
                👤 Profile
              </Link>
            </>
          )}

          {user && (
            <div className="user-controls">
              <span className={`role-pill role-${user.role}`}>
                {user.role === "admin" ? "Admin" : user.role === "seller" ? "Seller" : "Buyer"}
              </span>
              <button onClick={handleLogout} className="logout-btn" title="Sign out">
                Logout
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
