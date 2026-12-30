import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [role, setRole] = useState("buyer"); // buyer, seller, admin
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fromPath = location.state?.from?.pathname;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const user = await login(username, password, role);

      if (fromPath) {
        navigate(fromPath, { replace: true });
      } else if (user.role === "admin") {
        navigate("/admin/dashboard", { replace: true });
      } else if (user.role === "seller") {
        navigate("/seller/dashboard", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } catch (err) {
      const errData = err.response?.data;
      if (errData?.detail) {
        setError(errData.detail);
      } else if (typeof errData === "object" && errData !== null) {
        setError(Object.values(errData).flat().join(" "));
      } else {
        setError("Invalid username/email or password.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-icon">🌱</div>
          <h2>Welcome Back</h2>
          <p>Sign in to access your Krishi Bazzar account</p>
        </div>

        {/* Role Toggle */}
        <div className="role-switch-container">
          <button
            type="button"
            className={`role-tab ${role === "buyer" ? "active" : ""}`}
            onClick={() => {
              setRole("buyer");
              setError("");
            }}
          >
            🛒 Buyer
          </button>
          <button
            type="button"
            className={`role-tab ${role === "seller" ? "active" : ""}`}
            onClick={() => {
              setRole("seller");
              setError("");
            }}
          >
            👨‍🌾 Seller
          </button>
          <button
            type="button"
            className={`role-tab ${role === "admin" ? "active" : ""}`}
            onClick={() => {
              setRole("admin");
              setError("");
            }}
          >
            ⚡ Admin
          </button>
        </div>

        {error && <div className="feedback-alert error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Username or Email</label>
            <input
              placeholder="Enter your username or email"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              placeholder="Enter your password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn-auth-submit" disabled={loading}>
            {loading ? "Signing In..." : `Sign In as ${role.toUpperCase()}`}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Don't have an account yet? <Link to="/register">Create an account</Link>
          </p>
          <div className="demo-credentials-box">
            <strong>Quick Demo Logins:</strong>
            <small>
              • <strong>Admin:</strong> admin / admin123
              <br />
              • <strong>Seller:</strong> ram_farmer / seller123
              <br />
              • <strong>Buyer:</strong> suman / buyer123
            </small>
          </div>
        </div>
      </div>
    </div>
  );
}
