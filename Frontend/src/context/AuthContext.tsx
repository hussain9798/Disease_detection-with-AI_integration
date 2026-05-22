import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ApiError, login as apiLogin, signup as apiSignup } from "../api/client";

const TOKEN_KEY = "impact_medical_token";
const USER_NAME_KEY = "impact_medical_user_name";

interface AuthContextValue {
  token: string | null;
  userName: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => readStorage(TOKEN_KEY));
  const [userName, setUserName] = useState<string | null>(() => readStorage(USER_NAME_KEY));

  const persistSession = useCallback((accessToken: string, name: string) => {
    localStorage.setItem(TOKEN_KEY, accessToken);
    localStorage.setItem(USER_NAME_KEY, name);
    setToken(accessToken);
    setUserName(name);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const { access_token } = await apiLogin(email, password);
      const displayName = email.split("@")[0] ?? "User";
      persistSession(access_token, displayName);
    },
    [persistSession],
  );

  const signup = useCallback(
    async (name: string, email: string, password: string) => {
      const user = await apiSignup(name, email, password);
      const { access_token } = await apiLogin(email, password);
      persistSession(access_token, user.name);
    },
    [persistSession],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_NAME_KEY);
    setToken(null);
    setUserName(null);
  }, []);

  const value = useMemo(
    () => ({
      token,
      userName,
      isAuthenticated: Boolean(token),
      login,
      signup,
      logout,
    }),
    [token, userName, login, signup, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function getAuthErrorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Something went wrong. Please try again.";
}
