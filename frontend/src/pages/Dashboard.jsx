import { useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const { user, updateProfile } = useAuth();

  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    phone: user?.phone || "",
    address: user?.address || "",
    shop_name: user?.shop_name || "",
    shop_address: user?.shop_address || "",
  });

  const [passwordForm, setPasswordForm] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });

  const [profileMsg, setProfileMsg] = useState({ type: "", text: "" });
  const [passMsg, setPassMsg] = useState({ type: "", text: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const updateField = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const updatePassField = (k) => (e) =>
    setPasswordForm({ ...passwordForm, [k]: e.target.value });

  async function handleProfileSave(e) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg({ type: "", text: "" });
    try {
      await updateProfile(form);
      setProfileMsg({ type: "success", text: "Profile information updated successfully!" });
    } catch (err) {
      const data = err.response?.data;
      setProfileMsg({
        type: "error",
        text: typeof data === "object" ? Object.values(data).flat().join(" ") : "Could not update profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordChange(e) {
    e.preventDefault();
    setSavingPass(true);
    setPassMsg({ type: "", text: "" });

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPassMsg({ type: "error", text: "New passwords do not match." });
      setSavingPass(false);
      return;
    }

    try {
      await api.post("/auth/change-password/", passwordForm);
      setPassMsg({ type: "success", text: "Your password has been changed successfully." });
      setPasswordForm({ old_password: "", new_password: "", confirm_password: "" });
    } catch (err) {
      const data = err.response?.data;
      setPassMsg({
        type: "error",
        text: typeof data === "object" ? Object.values(data).flat().join(" ") : "Failed to change password.",
      });
    } finally {
      setSavingPass(false);
    }
  }

  if (!user) return null;

  return (
    <div className="profile-layout-container">
      <div className="profile-header-card">
        <div className="profile-avatar-bubble">
          {user.role === "admin" ? "⚡" : user.role === "seller" ? "👨‍🌾" : "👤"}
        </div>
        <div className="profile-hero-meta">
          <h1>{user.full_name || user.username}</h1>
          <p className="profile-email">@{user.username} • {user.email}</p>
          <span className={`role-pill role-${user.role}`}>
            {user.role === "admin" ? "System Administrator" : user.role === "seller" ? "Verified Seller" : "Valued Buyer"}
          </span>
        </div>

        <div className="profile-quick-actions">
          {user.role === "buyer" && (
            <Link to="/orders" className="btn-secondary-sm">
              📦 View My Orders
            </Link>
          )}
          {user.role === "seller" && (
            <Link to="/seller/dashboard" className="btn-secondary-sm">
              🌾 Manage Products
            </Link>
          )}
          {user.role === "admin" && (
            <Link to="/admin/dashboard" className="btn-secondary-sm">
              ⚡ Admin Center
            </Link>
          )}
        </div>
      </div>

      <div className="profile-cards-grid">
        {/* Profile Information Form */}
        <div className="profile-form-card">
          <h2>Personal & Contact Information</h2>

          {profileMsg.text && (
            <div className={`feedback-alert ${profileMsg.type}`}>{profileMsg.text}</div>
          )}

          <form onSubmit={handleProfileSave}>
            <div className="form-group">
              <label>Full Name</label>
              <input
                value={form.full_name}
                onChange={updateField("full_name")}
                placeholder="e.g. Suman Shrestha"
              />
            </div>

            <div className="form-group">
              <label>Phone Number</label>
              <input
                value={form.phone}
                onChange={updateField("phone")}
                placeholder="e.g. 9801234567"
              />
            </div>

            <div className="form-group">
              <label>Delivery / Home Address</label>
              <textarea
                rows={2}
                value={form.address}
                onChange={updateField("address")}
                placeholder="e.g. New Baneshwor, Kathmandu"
              />
            </div>

            {user.role === "seller" && (
              <>
                <div className="form-group">
                  <label>Farm / Shop Name</label>
                  <input
                    value={form.shop_name}
                    onChange={updateField("shop_name")}
                    placeholder="e.g. Ram's Organic Farm"
                  />
                </div>

                <div className="form-group">
                  <label>Farm Location / Shop Address</label>
                  <textarea
                    rows={2}
                    value={form.shop_address}
                    onChange={updateField("shop_address")}
                    placeholder="e.g. Kavrepalanchok, Nepal"
                  />
                </div>
              </>
            )}

            <button type="submit" className="btn-primary" disabled={savingProfile}>
              {savingProfile ? "Saving Profile..." : "Save Profile Details"}
            </button>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="profile-form-card">
          <h2>Security & Password</h2>

          {passMsg.text && (
            <div className={`feedback-alert ${passMsg.type}`}>{passMsg.text}</div>
          )}

          <form onSubmit={handlePasswordChange}>
            <div className="form-group">
              <label>Current Password</label>
              <input
                type="password"
                required
                value={passwordForm.old_password}
                onChange={updatePassField("old_password")}
                placeholder="Enter current password"
              />
            </div>

            <div className="form-group">
              <label>New Password (min. 6 characters)</label>
              <input
                type="password"
                required
                minLength={6}
                value={passwordForm.new_password}
                onChange={updatePassField("new_password")}
                placeholder="Enter new password"
              />
            </div>

            <div className="form-group">
              <label>Confirm New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={passwordForm.confirm_password}
                onChange={updatePassField("confirm_password")}
                placeholder="Re-type new password"
              />
            </div>

            <button type="submit" className="btn-secondary" disabled={savingPass}>
              {savingPass ? "Updating Password..." : "Change Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
