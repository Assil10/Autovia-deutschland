import axios, { AxiosError } from "axios";

export const TOKEN_KEY = "autovia_token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api/v1",
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token && !window.location.pathname.startsWith("/anmelden")) {
        localStorage.removeItem(TOKEN_KEY);
        window.dispatchEvent(new Event("autovia:unauthorized"));
      }
    }
    return Promise.reject(error);
  },
);

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    fields?: Record<string, string> | null;
  };
}

export function getApiError(error: unknown, fallback = "Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut."): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiErrorBody | undefined;
    if (data?.error?.message) return data.error.message;
    if (error.code === "ECONNABORTED") return "Die Anfrage hat zu lange gedauert.";
    if (!error.response) return "Der Server ist nicht erreichbar. Läuft das Backend?";
  }
  return fallback;
}

export function getApiFields(error: unknown): Record<string, string> {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiErrorBody | undefined;
    return data?.error?.fields ?? {};
  }
  return {};
}

export default api;
