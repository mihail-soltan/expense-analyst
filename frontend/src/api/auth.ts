import { apiClient, clearTokens, getRefreshToken, setTokens } from "./client";
import type { TokenResponse, User } from "../types";

export interface LoginPayload {
  username: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export async function loginUser(payload: LoginPayload): Promise<TokenResponse> {
  const formData = new URLSearchParams();
  formData.append("username", payload.username);
  formData.append("password", payload.password);

  const { data } = await apiClient.post<TokenResponse>("/auth/login", formData, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  setTokens(data);
  return data;
}

export async function registerUser(payload: RegisterPayload): Promise<User> {
  // matches `form_data: UserCreate = Depends()` in FastAPI (query params)
  const { data } = await apiClient.post<User>("/auth/register", null, {
    params: payload,
  });
  return data;
}

export async function logoutUser(): Promise<void> {
  const refreshToken = getRefreshToken();
  try {
    if (refreshToken) {
      await apiClient.post("/auth/logout", { refresh_token: refreshToken });
    }
  } finally {
    clearTokens();
  }
}