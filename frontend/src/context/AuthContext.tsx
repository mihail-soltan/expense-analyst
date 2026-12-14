import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { ReactNode } from "react";
import { loginUser, logoutUser } from "../api/auth";
import type { LoginPayload } from "../api/auth";
import { getAccessToken } from "../api/client";

const WORKSPACE_KEY = "active_workspace_id";

interface AuthContextValue {
  isAuthenticated: boolean;
  activeWorkspaceId: number | null;
  setActiveWorkspaceId: (id: number | null) => void;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    Boolean(getAccessToken())
  );

  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<number | null>(
    () => {
      const saved = localStorage.getItem(WORKSPACE_KEY);
      return saved ? Number(saved) : null;
    }
  );

  const setActiveWorkspaceId = useCallback((id: number | null) => {
    setActiveWorkspaceIdState(id);
    if (id === null) {
      localStorage.removeItem(WORKSPACE_KEY);
    } else {
      localStorage.setItem(WORKSPACE_KEY, String(id));
    }
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    await loginUser(payload);
    setIsAuthenticated(true);
  }, []);

  const logout = useCallback(async () => {
    await logoutUser();
    setIsAuthenticated(false);
    setActiveWorkspaceId(null);
  }, [setActiveWorkspaceId]);

  useEffect(() => {
    const handleForcedLogout = () => {
      setIsAuthenticated(false);
      setActiveWorkspaceId(null);
    };

    window.addEventListener("auth:logout", handleForcedLogout);
    return () => window.removeEventListener("auth:logout", handleForcedLogout);
  }, [setActiveWorkspaceId]);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        activeWorkspaceId,
        setActiveWorkspaceId,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}