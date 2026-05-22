import type {
  ModelKey,
  PredictionHistoryItem,
  PredictionResult,
  TokenResponse,
  UserPublic,
} from "../types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: string | { msg: string }[] };
    if (typeof data.detail === "string") return data.detail;
    if (Array.isArray(data.detail)) {
      return data.detail.map((d) => d.msg).join(", ");
    }
  } catch {
    /* ignore */
  }
  return res.statusText || "Request failed";
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) throw new ApiError(await parseError(res), res.status);
  return res.json() as Promise<T>;
}

export async function healthCheck(): Promise<{ status: string; service: string }> {
  return request("/api/health");
}

export async function signup(
  name: string,
  email: string,
  password: string,
): Promise<UserPublic> {
  return request("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });
}

export async function login(email: string, password: string): Promise<TokenResponse> {
  return request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function predict(
  token: string,
  model: ModelKey,
  image: File,
): Promise<PredictionResult> {
  const form = new FormData();
  form.append("model", model);
  form.append("image", image);
  return request("/api/predict", { method: "POST", body: form }, token);
}

export async function fetchHistory(token: string): Promise<PredictionHistoryItem[]> {
  return request("/api/history/", {}, token);
}
