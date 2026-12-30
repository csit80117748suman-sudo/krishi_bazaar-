import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function PrivateRoute({ children, role, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading your experience...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const allowedRoles = roles || (role ? [role] : []);
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    // Admin has access to everywhere, else redirect to their home
    if (user.role !== "admin") {
      if (user.role === "seller") return <Navigate to="/seller/dashboard" replace />;
      if (user.role === "buyer") return <Navigate to="/" replace />;
      return <Navigate to="/" replace />;
    }
  }

  return children;
}
