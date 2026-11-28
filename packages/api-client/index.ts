import type { User } from "@gemini-japanese/types";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiClientConfig {
  baseUrl?: string;
  getToken?: () => Promise<string | null> | string | null;
  onUnauthorized?: () => void;
  timeoutMs?: number;
}

export interface AuthResponse {
  user: User | null;
  recoveryCode?: string;
  token?: string;
}

export class JapaneseApiClient {
  private baseUrl: string;
  private getToken?: () => Promise<string | null> | string | null;
  private onUnauthorized?: () => void;
  private timeoutMs: number;

  constructor(config: ApiClientConfig = {}) {
    this.baseUrl = config.baseUrl ? config.baseUrl.replace(/\/+$/, "") : "";
    this.getToken = config.getToken;
    this.onUnauthorized = config.onUnauthorized;
    this.timeoutMs = config.timeoutMs || 20_000;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
    const token = this.getToken ? await this.getToken() : null;

    const headers: Record<string, string> = {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    let response: Response;
    try {
      response = await fetch(url, {
        ...options,
        headers,
        credentials: "include",
        signal: options.signal || AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err: any) {
      if (options.signal?.aborted) throw err;
      throw new ApiError(0, "Unable to connect. Check your internet connection.");
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      if (response.status === 401 && this.onUnauthorized) {
        this.onUnauthorized();
      }
      throw new ApiError(
        response.status,
        data?.error || "The request could not be completed."
      );
    }

    return data as T;
  }

  auth = {
    register: (body: { email: string; password: string }) =>
      this.request<AuthResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    login: (body: { email: string; password: string }) =>
      this.request<AuthResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    logout: () =>
      this.request<{ user: null }>("/api/auth/logout", {
        method: "POST",
        body: JSON.stringify({}),
      }),

    recover: (body: { email: string; recoveryCode: string; password: string }) =>
      this.request<AuthResponse>("/api/auth/recover", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    getSession: () =>
      this.request<{ user: User | null }>("/api/auth/session"),
  };

  progress = {
    get: (accountId: string) =>
      this.request<{ data: any }>("/api/progress", {
        headers: { "X-Account-Id": accountId },
      }),

    save: (accountId: string, data: any) =>
      this.request<{ saved: boolean }>("/api/progress", {
        method: "PUT",
        headers: { "X-Account-Id": accountId },
        body: JSON.stringify(data),
      }),
  };

  health = {
    check: () => this.request<{ status: string }>("/api/health"),
  };
}
