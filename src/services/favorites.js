// "My selection". Adapter pattern so a signed-in user can later sync to an
// API (RemoteAdapter) while anonymous visitors keep LocalAdapter.
import { storage } from '../core/storage.js';
import { track } from '../core/analytics.js';

export const LocalAdapter = (projectId) => {
  const key = `galleria-tour.selection.${projectId}`;
  return { read: () => storage.get(key, []), write: (list) => storage.set(key, list) };
};

// export const RemoteAdapter = (userId, projectId) => ({ read: async () => ..., write: async (list) => ... });

export function createFavorites(adapter) {
  let list = adapter.read() || [];
  const subs = new Set();
  const emit = () => subs.forEach((fn) => fn(list));
  const key = (kind, id) => `${kind}:${id}`;
  return {
    list: () => list.slice(),
    has: (kind, id) => list.some((x) => key(x.kind, x.id) === key(kind, id)),
    toggle(kind, id) {
      if (this.has(kind, id)) {
        list = list.filter((x) => key(x.kind, x.id) !== key(kind, id));
        track('favourite_removed', { kind, id });
      } else {
        list = [...list, { kind, id, addedAt: new Date().toISOString() }];
        track('favourite_added', { kind, id });
      }
      adapter.write(list); emit();
    },
    remove(kind, id) { list = list.filter((x) => key(x.kind, x.id) !== key(kind, id)); adapter.write(list); emit(); },
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
  };
}
