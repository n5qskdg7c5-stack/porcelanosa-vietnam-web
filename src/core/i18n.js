// UI strings come from data/i18n/<lang>.json. Content fields may be plain
// strings or { en, es, ... } objects; loc() resolves either.
let dict = {};
let fallback = {};
let lang = 'en';

export async function loadLocale(next, base = 'data/i18n') {
  const get = (l) => fetch(`${base}/${l}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  if (!Object.keys(fallback).length) fallback = await get('en');
  dict = next === 'en' ? fallback : await get(next);
  lang = next;
  document.documentElement.lang = next;
}

export function t(key, vars) {
  let s = dict[key] ?? fallback[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
  return s;
}

export function loc(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object' && !Array.isArray(value)) return value[lang] ?? value.en ?? Object.values(value)[0] ?? '';
  return String(value);
}

export const currentLang = () => lang;
// The public site passes its own list in window.TOUR_CONFIG.languages.
export const availableLangs = globalThis.TOUR_CONFIG?.languages || [{ id: 'en', label: 'EN' }, { id: 'es', label: 'ES' }];
