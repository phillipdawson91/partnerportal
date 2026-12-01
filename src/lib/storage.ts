/**
 * Per-viewer conveniences (remembered filters, open panels). Browser storage can be missing
 * or blocked (private windows, strict settings), so every access is guarded and optional.
 */
export function readPref<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(`yavrio:${key}`);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}
export function writePref(key: string, value: unknown) {
  try {
    window.localStorage.setItem(`yavrio:${key}`, JSON.stringify(value));
  } catch {
    /* storage unavailable: the preference just isn't remembered */
  }
}
