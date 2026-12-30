import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import PrivateRoute from "./components/PrivateRoute";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderSuccess from "./pages/OrderSuccess";
import Orders from "./pages/Orders";
import Dashboard from "./pages/Dashboard";
import SellerDashboard from "./pages/SellerDashboard";
import SellerOrders from "./pages/SellerOrders";
import AdminDashboard from "./pages/AdminDashboard";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app-shell">
          <Navbar />
          <main className="main-content">
            <Routes>
              {/* Public Storefront Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/product/:id" element={<ProductDetail />} />

              {/* Buyer Routes */}
              <Route
                path="/cart"
                element={
                  <PrivateRoute roles={["buyer", "admin"]}>
                    <Cart />
                  </PrivateRoute>
                }
              />
              <Route
                path="/checkout"
                element={
                  <PrivateRoute roles={["buyer", "admin"]}>
                    <Checkout />
                  </PrivateRoute>
                }
              />
              <Route
                path="/order-success/:id"
                element={
                  <PrivateRoute roles={["buyer", "admin"]}>
                    <OrderSuccess />
                  </PrivateRoute>
                }
              />
              <Route
                path="/orders"
                element={
                  <PrivateRoute roles={["buyer", "admin"]}>
                    <Orders />
                  </PrivateRoute>
                }
              />

              {/* Account & Profile (All authenticated users) */}
              <Route
                path="/profile"
                element={
                  <PrivateRoute>
                    <Dashboard />
                  </PrivateRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <PrivateRoute>
                    <Dashboard />
                  </PrivateRoute>
                }
              />

              {/* Seller Hub Routes */}
              <Route
                path="/seller/dashboard"
                element={
                  <PrivateRoute roles={["seller", "admin"]}>
                    <SellerDashboard />
                  </PrivateRoute>
                }
              />
              <Route
                path="/seller/orders"
                element={
                  <PrivateRoute roles={["seller", "admin"]}>
                    <SellerOrders />
                  </PrivateRoute>
                }
              />

              {/* Admin Hub Routes */}
              <Route
                path="/admin/dashboard"
                element={
                  <PrivateRoute role="admin">
                    <AdminDashboard />
                  </PrivateRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <PrivateRoute role="admin">
                    <AdminDashboard />
                  </PrivateRoute>
                }
              />

              {/* Catch-all fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          <footer className="site-footer">
            <div className="footer-container">
              <div className="footer-brand">
                <h3>🌱 Krishi Bazzar</h3>
                <p>Empowering local agriculture through direct digital commerce across Nepal.</p>
              </div>
              <div className="footer-links-col">
                <h4>Quick Links</h4>
                <a href="/">Browse Market</a>
                <a href="/login">Sign In</a>
                <a href="/register">Become a Seller</a>
              </div>
              <div className="footer-links-col">
                <h4>Accepted Payments</h4>
                <span>💚 eSewa Mobile Wallet</span>
                <span>💵 Cash on Delivery (COD)</span>
              </div>
            </div>
            <div className="footer-bottom">
              © {new Date().getFullYear()} Krishi Bazzar. All rights reserved.
            </div>
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
