import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import api, { TOKEN_KEY } from "@/lib/api";
import type { TokenResponse, User } from "@/lib/types";

interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
  phone?: string;
  city?: string;
  postal_code?: string;
  newsletter_opt_in?: boolean;
  accept_terms: boolean;
}

interface DealerRegisterPayload {
  full_name: string;
  email: string;
  password: string;
  dealership_name: string;
  street: string;
  postal_code: string;
  city: string;
  phone: string;
  website?: string;
  description?: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  registerDealer: (payload: DealerRegisterPayload) => Promise<User>;
  logout: () => void;
  refresh: () => Promise<void>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get<User>("/auth/me")
      .then(({ data }) => setUser(data))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const handler = () => setUser(null);
    window.addEventListener("autovia:unauthorized", handler);
    return () => window.removeEventListener("autovia:unauthorized", handler);
  }, []);

  const storeSession = useCallback((data: TokenResponse) => {
    localStorage.setItem(TOKEN_KEY, data.access_token);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const { data } = await api.post<TokenResponse>("/auth/login", { email, password });
      return storeSession(data);
    },
    [storeSession],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const { data } = await api.post<TokenResponse>("/auth/register", payload);
      return storeSession(data);
    },
    [storeSession],
  );

  const registerDealer = useCallback(
    async (payload: DealerRegisterPayload) => {
      const { data } = await api.post<TokenResponse>("/auth/dealer-register", payload);
      return storeSession(data);
    },
    [storeSession],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get<User>("/auth/me");
      setUser(data);
    } catch {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      registerDealer,
      logout,
      refresh,
      setUser,
    }),
    [user, loading, login, register, registerDealer, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
