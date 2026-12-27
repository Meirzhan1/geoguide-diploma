/** Expo inlines EXPO_PUBLIC_* variables at bundle time, so the name must be written out in full. */
export const API_URL = normalizeApiUrl(process.env.EXPO_PUBLIC_API_URL);

export function normalizeApiUrl(value: string | undefined): string | null {
  const trimmed = (value ?? '').trim().replace(/\/+$/, '');
  return /^https?:\/\/[^/\s]+/.test(trimmed) ? trimmed : null;
}
