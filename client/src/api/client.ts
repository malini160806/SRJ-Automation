import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

export const adminApiClient = axios.create({
  baseURL: API_BASE_URL,
});

// Held only in memory (not localStorage/sessionStorage) so a full page reload
// or reopening /admin always requires signing in again, instead of silently
// resuming a previous admin session.
let adminToken: string | null = null;

export function setAdminToken(token: string | null): void {
  adminToken = token;
}

adminApiClient.interceptors.request.use((config) => {
  if (adminToken) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  }
  return config;
});

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string | string[] } | undefined;
    if (Array.isArray(data?.message)) return data.message.join(', ');
    if (typeof data?.message === 'string') return data.message;
  }
  return fallback;
}
