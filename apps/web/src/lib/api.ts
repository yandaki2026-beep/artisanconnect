import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';

export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
});

let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

let refreshing: Promise<string> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const url = original?.url ?? '';
    const isAuthEndpoint = url.includes('/auth/refresh') || url.includes('/auth/login');

    if (error.response?.status === 401 && original && !original._retry && !isAuthEndpoint) {
      original._retry = true;
      try {
        refreshing =
          refreshing ??
          api
            .post<{ data: { accessToken: string } }>('/auth/refresh')
            .then((res) => res.data.data.accessToken)
            .finally(() => {
              refreshing = null;
            });
        const token = await refreshing;
        setAccessToken(token);
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch {
        setAccessToken(null);
        // Only bounce to the login page from protected app routes. Public pages
        // (/, /browse, /how-it-works, ...) must render for guests, and already
        // being on /login must not trigger a reload loop.
        const path = window.location.pathname;
        if (path.startsWith('/app')) {
          window.location.assign('/login');
        }
      }
    }
    return Promise.reject(error);
  }
);