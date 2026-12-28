import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiFetch } from "@/services/api";

const AuthContext = createContext(null);

function normalizeUser(rawUser) {
  if (!rawUser) return null;
  const roles = Array.isArray(rawUser.roles)
    ? rawUser.roles
    : rawUser.role
      ? [rawUser.role]
      : [];
  return { ...rawUser, roles };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    const data = await apiFetch("/api/auth/me");
    const normalized = normalizeUser(data);
    setUser(normalized);
    return normalized;
  }, []);

  // Cek sesi dari cookie saat pertama kali load / refresh
  useEffect(() => {
    const initAuth = async () => {
      try {
        await fetchCurrentUser();
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    initAuth();
  }, [fetchCurrentUser]);

  // Auto-logout jika menerima 401 (cookie expired / invalid)
  useEffect(() => {
    const handleUnauthorized = () => setUser(null);
    window.addEventListener("kodadesk:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("kodadesk:unauthorized", handleUnauthorized);
    };
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      // Browser otomatis menyimpan cookie dari Set-Cookie,
      // lalu kita ambil profil user aktifnya
      return await fetchCurrentUser();
    },
    [fetchCurrentUser],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  }, []);

  const register = useCallback(async (payload) => {
    return await apiFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }, []);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    login,
    logout,
    register,
    refreshUser: fetchCurrentUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}

// import { createContext, useContext, useState } from "react";

// const AuthContext = createContext(null);

// // Mock user yang strukturnya sama persis dengan DTO "Get Current User" backend nanti
// const MOCK_USERS = {
//   REQUESTER: {
//     id: 1,
//     fullName: "Rani",
//     username: "rani",
//     roles: ["REQUESTER"],
//   },
//   AGENT: {
//     id: 2,
//     fullName: "Bayu",
//     username: "bayu",
//     roles: ["AGENT"], // Contoh multi-role
//   },
//   SUPERVISOR: {
//     id: 3,
//     fullName: "Dimas",
//     username: "dimas",
//     roles: ["SUPERVISOR"],
//   },
//   ADMIN: {
//     id: 4,
//     fullName: "Maya",
//     username: "maya",
//     roles: ["ADMIN"],
//   },
// };

// // Ubah value di bawah ini untuk ganti role saat testing:
// // "REQUESTER" | "AGENT" | "SUPERVISOR" | "ADMIN" | null (belum login)
// const INITIAL_MOCK_ROLE = "ADMIN";

// export function AuthProvider({ children }) {
//   const [user, setUser] = useState(
//     INITIAL_MOCK_ROLE ? MOCK_USERS[INITIAL_MOCK_ROLE] : null,
//   );
//   const [isLoading] = useState(false);

//   // Nanti diganti panggilan POST /api/auth/login + GET /api/auth/me
//   const login = async (roleKey = "REQUESTER") => {
//     setUser(MOCK_USERS[roleKey] || MOCK_USERS.REQUESTER);
//   };

//   // Nanti diganti panggilan logout + hapus token/cookie
//   const logout = () => {
//     setUser(null);
//   };

//   // Khusus dev/testing UI: ganti role instan tanpa reload
//   const switchMockRole = (roleKey) => {
//     setUser(roleKey ? MOCK_USERS[roleKey] : null);
//   };

//   const value = {
//     user,
//     isAuthenticated: Boolean(user),
//     isLoading,
//     login,
//     logout,
//     switchMockRole, // Hapus saja nanti saat sudah connect backend
//   };

//   return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
// }

// // eslint-disable-next-line react-refresh/only-export-components
// export function useAuth() {
//   const ctx = useContext(AuthContext);
//   if (!ctx) {
//     throw new Error("useAuth must be used inside AuthProvider");
//   }
//   return ctx;
// }
