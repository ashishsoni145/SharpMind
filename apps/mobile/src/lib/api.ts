import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveApiBaseUrl(): string {
  const configured = (
    process.env.EXPO_PUBLIC_API_URL || 'https://api.sharpmind.live/api/v1'
  ).replace(/\/$/, '');

  // On a physical phone, "localhost" points to the phone itself — rewrite to the PC's LAN IP from Expo.
  if (Platform.OS !== 'web' && /\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(configured)) {
    const hostUri = Constants.expoConfig?.hostUri;
    const lanHost = hostUri ? hostUri.split(':')[0] : '';
    if (lanHost && lanHost !== 'localhost' && lanHost !== '127.0.0.1') {
      return configured.replace(/\/\/(localhost|127\.0\.0\.1)/i, `//${lanHost}`);
    }
  }
  return configured;
}

export const API_BASE_URL = resolveApiBaseUrl();

export async function apiRequest<T>(
  path: string,
  options: { method?: string; token?: string | null; body?: unknown } = {}
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error?.message || json?.message || `Request failed (${res.status})`);
  }
  return (json?.data ?? json) as T;
}
