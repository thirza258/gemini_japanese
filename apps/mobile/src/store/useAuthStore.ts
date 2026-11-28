import { create } from "zustand";
import type { User } from "@gemini-japanese/types";
import { AuthManager, SecureStoreAdapter } from "@gemini-japanese/auth";

let secureStoreModule: any = null;
try {
  // Dynamically import expo-secure-store if available in React Native environment
  secureStoreModule = require("expo-secure-store");
} catch {
  // In node or web tests, secureStoreModule remains null
}

const secureStoreAdapter = new SecureStoreAdapter(secureStoreModule);
const authManager = new AuthManager({
  storage: secureStoreAdapter,
});

interface AuthStoreState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;

  restoreSession: () => Promise<void>;
  login: (email: string, pass: string) => Promise<boolean>;
  register: (email: string, pass: string) => Promise<{ success: boolean; recoveryCode?: string }>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthStoreState>((set) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  error: null,

  restoreSession: async () => {
    set({ isLoading: true, error: null });
    try {
      const user = await authManager.restoreSession();
      set({ user, isAuthenticated: Boolean(user), isLoading: false });
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  login: async (email: string, pass: string) => {
    set({ isLoading: true, error: null });
    try {
      const user = await authManager.login(email, pass);
      set({ user, isAuthenticated: true, isLoading: false });
      return true;
    } catch (err: any) {
      set({ error: err.message || "Login failed", isLoading: false });
      return false;
    }
  },

  register: async (email: string, pass: string) => {
    set({ isLoading: true, error: null });
    try {
      const result = await authManager.register(email, pass);
      set({ user: result.user, isAuthenticated: true, isLoading: false });
      return { success: true, recoveryCode: result.recoveryCode };
    } catch (err: any) {
      set({ error: err.message || "Registration failed", isLoading: false });
      return { success: false };
    }
  },

  logout: async () => {
    set({ isLoading: true });
    await authManager.logout();
    set({ user: null, isAuthenticated: false, isLoading: false });
  },

  clearError: () => set({ error: null }),
}));

export { authManager };
