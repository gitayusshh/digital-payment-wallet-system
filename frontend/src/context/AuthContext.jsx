import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("wallet_token")) {
      setLoading(false);
      return;
    }
    api.get("/auth/profile")
      .then((r) => setUser(r.data.user))
      .catch(() => localStorage.removeItem("wallet_token"))
      .finally(() => setLoading(false));
  }, []);

  const login = async (data) => {
    const r = await api.post("/auth/login", data);
    localStorage.setItem("wallet_token", r.data.token);
    setUser(r.data.user);
  };

  const register = async (data) => {
    const r = await api.post("/auth/register", data);
    localStorage.setItem("wallet_token", r.data.token);
    setUser(r.data.user);
  };

  const updateProfile = async (data) => {
    const r = await api.patch("/auth/profile", data);
    setUser(r.data.user);
    return r.data.user;
  };

  const logout = () => {
    localStorage.removeItem("wallet_token");
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, login, register, updateProfile, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
