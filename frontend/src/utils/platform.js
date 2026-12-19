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
    const trimmed = configured.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      try {
        const url = new URL(trimmed);
        // Use origin + clean pathname only; drop query/hash to prevent malformed joins.
        const pathname = url.pathname.replace(/\/+$/, '');
        const basePath = /\/api$/i.test(pathname) ? pathname : `${pathname}/api`.replace(/\/+/g, '/');
        return `${url.origin}${basePath}`;
      } catch {
        // Fall through to string normalization.
      }
    }
    const cleaned = trimmed.split(/[?#]/)[0].replace(/\/+$/, '');
    if (/^https?:\/\//i.test(cleaned) && !/\/api$/i.test(cleaned)) {
      return `${cleaned}/api`;
    }
    return cleaned || '/api';
  }
  return '/api';
}
