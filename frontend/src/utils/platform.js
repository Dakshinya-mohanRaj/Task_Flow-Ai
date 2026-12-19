export function isNativeCapacitor() {
  if (typeof window === 'undefined') return false;
  const cap = window.Capacitor;
  if (!cap) return false;
  if (typeof cap.isNativePlatform === 'function') {
    return Boolean(cap.isNativePlatform());
  }
  return Boolean(cap.platform && cap.platform !== 'web');
}

export function getApiBaseUrl() {
  const configured = import.meta.env.VITE_API_URL;
  if (configured) {
    const trimmed = configured.trim().replace(/\/+$/, '');
    if (/^https?:\/\//i.test(trimmed) && !/\/api$/i.test(trimmed)) {
      return `${trimmed}/api`;
    }
    return trimmed;
  }
  return '/api';
}
