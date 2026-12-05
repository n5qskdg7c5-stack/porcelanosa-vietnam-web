// Safe key/value storage. localStorage can be missing or throw (private
// windows, blocked site data, previews), so every call is guarded and the app
// keeps working in memory.
const memory = new Map();

export const storage = {
  get(key, fallback = null) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) return JSON.parse(raw);
    } catch (_) { /* fall through */ }
    return memory.has(key) ? memory.get(key) : fallback;
  },
  set(key, value) {
    memory.set(key, value);
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* memory only */ }
  },
  remove(key) {
    memory.delete(key);
    try { window.localStorage.removeItem(key); } catch (_) { /* ignore */ }
  }
};
