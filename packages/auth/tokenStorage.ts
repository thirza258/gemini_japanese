export interface TokenStorage {
  getToken(): Promise<string | null>;
  setToken(token: string): Promise<void>;
  removeToken(): Promise<void>;
}

export class MemoryTokenStorage implements TokenStorage {
  private token: string | null = null;

  async getToken(): Promise<string | null> {
    return this.token;
  }

  async setToken(token: string): Promise<void> {
    this.token = token;
  }

  async removeToken(): Promise<void> {
    this.token = null;
  }
}

/**
 * Adapter that connects to Expo SecureStore (expo-secure-store) on mobile.
 */
export class SecureStoreAdapter implements TokenStorage {
  private key = "gemini_japanese_session_token";

  constructor(
    private secureStore?: {
      getItemAsync: (key: string) => Promise<string | null>;
      setItemAsync: (key: string, value: string) => Promise<void>;
      deleteItemAsync: (key: string) => Promise<void>;
    }
  ) {}

  async getToken(): Promise<string | null> {
    if (!this.secureStore) return null;
    try {
      return await this.secureStore.getItemAsync(this.key);
    } catch {
      return null;
    }
  }

  async setToken(token: string): Promise<void> {
    if (!this.secureStore) return;
    try {
      await this.secureStore.setItemAsync(this.key, token);
    } catch {
      // fallback or ignore in unsupported env
    }
  }

  async removeToken(): Promise<void> {
    if (!this.secureStore) return;
    try {
      await this.secureStore.deleteItemAsync(this.key);
    } catch {
      // fallback
    }
  }
}
