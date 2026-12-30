import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  const refreshCartCount = async () => {
    const token = localStorage.getItem("access");
    if (!token) {
      setCartCount(0);
      return;
    }
    try {
      const res = await api.get("/cart/");
      setCartCount(res.data.item_count || res.data.items?.length || 0);
    } catch {
      setCartCount(0);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("access");
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get("/auth/me/")
      .then((res) => {
        setUser(res.data);
        if (res.data.role === "buyer") {
          refreshCartCount();
        }
      })
      .catch(() => {
        localStorage.clear();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(username, password, role) {
    const payload = { username, password };
    if (role) payload.role = role;
    const { data } = await api.post("/auth/login/", payload);
    localStorage.setItem("access", data.access);
    localStorage.setItem("refresh", data.refresh);
    setUser(data.user);
    if (data.user?.role === "buyer") {
      refreshCartCount();
    }
    return data.user;
  }

  async function register(payload) {
    const { data } = await api.post("/auth/register/", payload);
    return data;
  }

  async function logout() {
    try {
      const refresh = localStorage.getItem("refresh");
      if (refresh) {
        await api.post("/auth/logout/", { refresh });
      }
    } catch {}
    localStorage.clear();
    setUser(null);
    setCartCount(0);
  }

  async function updateProfile(form) {
    const { data } = await api.patch("/auth/me/", form);
    setUser(data);
    return data;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        cartCount,
        refreshCartCount,
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
