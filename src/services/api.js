const env = import.meta.env;
const BASE_URL = (env.VITE_API_BASE_URL || env.VITE_API_URL || env.VITE_BASE_URL || "")
  .replace(/\/+$/, "")
  .replace(/\/api(\/v1)?$/, "");

const KEY = "paysplit_token";

export const getToken = () => localStorage.getItem(KEY) || "";
export const setToken = (token) => localStorage.setItem(KEY, token);
export const clearToken = () => localStorage.removeItem(KEY);

export async function api(path, { method = "GET", body } = {}) {
  if (!BASE_URL) throw new Error("API address is missing from .env");

  const headers = { "Content-Type": "application/json" };
  const token = body?.setupToken||getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(BASE_URL + path, {
    method,
    headers,
    body: body ? JSON.stringify({ ...body, setupToken: undefined, confirmPassword: path.endsWith("/password/set") ? body.password : undefined }) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = [].concat(data.message || data.error?.message || data.error || []).join(", ");
    throw new Error(message || `Request failed (${res.status})`);
  }
  return data;
}