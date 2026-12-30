import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState("buyer"); // buyer, seller
  const [form, setForm] = useState({
    full_name: "",
    username: "",
    email: "",
    phone: "",
    address: "",
    shop_name: "",
    shop_address: "",
    password: "",
    confirm_password: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await register({ ...form, role });
      setSuccess("Account successfully created! Redirecting to sign in...");
      setTimeout(() => navigate("/login"), 1400);
    } catch (err) {
      const data = err.response?.data;
      if (typeof data === "object" && data !== null) {
        setError(Object.values(data).flat().join(" "));
      } else {
        setError("Registration failed. Please check your information.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card register-card">
        <div className="auth-header">
          <div className="auth-icon">🌾</div>
          <h2>Join Krishi Bazzar</h2>
          <p>Create an account to start buying or selling fresh local farm produce</p>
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
            🛒 Register as Buyer
          </button>
          <button
            type="button"
            className={`role-tab ${role === "seller" ? "active" : ""}`}
            onClick={() => {
              setRole("seller");
              setError("");
            }}
          >
            👨‍🌾 Register as Seller
          </button>
        </div>

        {error && <div className="feedback-alert error">{error}</div>}
        {success && <div className="feedback-alert success">{success}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-grid">
            <div className="form-group">
              <label>Full Name *</label>
              <input
                placeholder="e.g. Suman Shrestha"
                required
                value={form.full_name}
                onChange={update("full_name")}
              />
            </div>

            <div className="form-group">
              <label>Username *</label>
              <input
                placeholder="e.g. suman_99"
                required
                value={form.username}
                onChange={update("username")}
              />
            </div>

            <div className="form-group">
              <label>Email Address *</label>
              <input
                type="email"
                placeholder="e.g. suman@example.com"
                required
                value={form.email}
                onChange={update("email")}
              />
            </div>

            <div className="form-group">
              <label>Phone Number *</label>
              <input
                placeholder="e.g. 9801234567"
                required
                value={form.phone}
                onChange={update("phone")}
              />
            </div>

            <div className="form-group full-width">
              <label>Address *</label>
              <input
                placeholder="e.g. New Baneshwor, Kathmandu"
                required
                value={form.address}
                onChange={update("address")}
              />
            </div>

            {role === "seller" && (
              <>
                <div className="form-group">
                  <label>Farm / Shop Name *</label>
                  <input
                    placeholder="e.g. Green Hill Organic Farm"
                    required
                    value={form.shop_name}
                    onChange={update("shop_name")}
                  />
                </div>

                <div className="form-group">
                  <label>Farm Location *</label>
                  <input
                    placeholder="e.g. Kavrepalanchok, Nepal"
                    required
                    value={form.shop_address}
                    onChange={update("shop_address")}
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label>Password (min. 6 characters) *</label>
              <input
                type="password"
                placeholder="••••••••"
                required
                minLength={6}
                value={form.password}
                onChange={update("password")}
              />
            </div>

            <div className="form-group">
              <label>Confirm Password *</label>
              <input
                type="password"
                placeholder="••••••••"
                required
                minLength={6}
                value={form.confirm_password}
                onChange={update("confirm_password")}
              />
            </div>
          </div>

          <button type="submit" className="btn-auth-submit" disabled={loading}>
            {loading ? "Creating Account..." : `Create ${role === "seller" ? "Seller" : "Buyer"} Account`}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Already have an account? <Link to="/login">Sign In here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
