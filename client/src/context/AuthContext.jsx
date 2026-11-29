import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest } from "../api";

const AuthContext = createContext();

// save tokens in localStorage so the user stays logged in after refresh
const saveTokens = (data) => {
  localStorage.setItem("accessToken", data.accessToken);
  localStorage.setItem("refreshToken", data.refreshToken);
};

const clearTokens = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true while we check if a saved token is still valid
  const [loading, setLoading] = useState(true);

  // when the app opens, get the user from the saved token
  useEffect(() => {
    const checkLogin = async () => {
      if (!localStorage.getItem("accessToken")) {
        setLoading(false);
        return;
      }
      try {
        const data = await apiRequest("/api/auth/me");
        setUser(data.user);
      } catch (err) {
        clearTokens();
      }
      setLoading(false);
    };
    checkLogin();
  }, []);

  const login = async (email, password) => {
    const data = await apiRequest("/api/auth/login", "POST", { email: email, password: password });
    saveTokens(data);
    setUser(data.user);
  };

  const register = async (name, username, email, password) => {
    const data = await apiRequest("/api/auth/register", "POST", {
      name: name,
      username: username,
      email: email,
      password: password,
    });
    saveTokens(data);
    setUser(data.user);
  };

  const logout = async () => {
    try {
      // tell the server to forget the refresh token
      await apiRequest("/api/auth/logout", "POST", { refreshToken: localStorage.getItem("refreshToken") });
    } catch (err) {
      console.log("Logout error: " + err.message);
    }
    clearTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// use this in components: const { user, logout } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}
