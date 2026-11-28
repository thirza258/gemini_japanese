export * from "./tokenStorage";

import type { User } from "@gemini-japanese/types";
import { JapaneseApiClient } from "@gemini-japanese/api-client";
import { type TokenStorage, MemoryTokenStorage } from "./tokenStorage";

export interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export class AuthManager {
  private client: JapaneseApiClient;
  private storage: TokenStorage;
  private currentUser: User | null = null;
  private listeners: ((state: AuthState) => void)[] = [];

  constructor(options: {
    baseUrl?: string;
    storage?: TokenStorage;
  } = {}) {
    this.storage = options.storage || new MemoryTokenStorage();
    this.client = new JapaneseApiClient({
      baseUrl: options.baseUrl,
      getToken: () => this.storage.getToken(),
      onUnauthorized: () => this.handleSignOut(),
    });
  }

  getClient(): JapaneseApiClient {
    return this.client;
  }

  getUser(): User | null {
    return this.currentUser;
  }

  subscribe(listener: (state: AuthState) => void): () => void {
    this.listeners.push(listener);
    listener(this.getState());
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    const state = this.getState();
    this.listeners.forEach((l) => l(state));
  }

  getState(): AuthState {
    return {
      user: this.currentUser,
      isLoading: false,
      isAuthenticated: Boolean(this.currentUser),
    };
  }

  async restoreSession(): Promise<User | null> {
    try {
      const res = await this.client.auth.getSession();
      this.currentUser = res.user;
    } catch {
      this.currentUser = null;
    }
    this.notify();
    return this.currentUser;
  }

  async login(email: string, pass: string): Promise<User> {
    const res = await this.client.auth.login({ email, password: pass });
    if (!res.user) throw new Error("Login failed");
    if (res.token) {
      await this.storage.setToken(res.token);
    }
    this.currentUser = res.user;
    this.notify();
    return res.user;
  }

  async register(email: string, pass: string): Promise<{ user: User; recoveryCode?: string }> {
    const res = await this.client.auth.register({ email, password: pass });
    if (!res.user) throw new Error("Registration failed");
    if (res.token) {
      await this.storage.setToken(res.token);
    }
    this.currentUser = res.user;
    this.notify();
    return { user: res.user, recoveryCode: res.recoveryCode };
  }

  async logout(): Promise<void> {
    await this.handleSignOut();
  }

  private async handleSignOut(): Promise<void> {
    try {
      await this.client.auth.logout();
    } catch {
      // ignore
    }
    await this.storage.removeToken();
    this.currentUser = null;
    this.notify();
  }
}
