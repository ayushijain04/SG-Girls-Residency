import { createContext, useContext, useState } from "react";
import { getStoredUser, saveSession, clearSession } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser());

  const login = (token, u) => {
    saveSession(token, u);
    setUser({ name: u.name, role: u.role, email: u.email });
  };
  const logout = () => {
    clearSession();
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
export const homeFor = (user) => (user?.role === "admin" ? "/admin" : "/dashboard");
