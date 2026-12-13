import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { adminLogin } from '../api/admin.js';
import { setAdminToken } from '../api/client.js';

interface AdminUser {
  id: string;
  email: string;
  name: string;
}

interface AdminAuthContextValue {
  admin: AdminUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  // Intentionally not persisted to localStorage/sessionStorage: every fresh
  // page load (or reopening /admin) must go through login again, rather than
  // silently resuming a previous admin session.
  const [admin, setAdmin] = useState<AdminUser | null>(null);

  const login = async (email: string, password: string) => {
    const result = await adminLogin(email, password);
    setAdminToken(result.accessToken);
    setAdmin(result.admin);
  };

  const logout = () => {
    setAdminToken(null);
    setAdmin(null);
  };

  const value = useMemo(
    () => ({ admin, isAuthenticated: !!admin, login, logout }),
    [admin],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}
