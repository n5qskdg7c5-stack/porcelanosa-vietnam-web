// Minimal DOM helpers. No framework: every component is a function that
// builds nodes and exposes update(state). Keeps the prototype dependency-free.

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  append(el, children);
  return el;
}

export function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

export function svg(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstChild;
}

// Thin-line icon set drawn for this project (24px grid, 1.5 stroke).
const P = 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';
export const icons = {
  plan: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M3.5 4.5h17v15h-17z"/><path d="M10 4.5v6h-6.5M14 19.5v-5h6.5M10 14.5v5"/></svg>`,
  close: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  prev: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>`,
  next: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M12 19.5s-7.5-4.4-7.5-9.7A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4c0 5.3-7.5 9.7-7.5 9.7z"/></svg>`,
  heartFill: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 19.5s-7.5-4.4-7.5-9.7A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4c0 5.3-7.5 9.7-7.5 9.7z"/></svg>`,
  link: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>`,
  grid: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/></svg>`,
  expand: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`,
  shrink: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>`,
  compare: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M8 4v16M16 4v16M4 8h4M16 16h4"/></svg>`,
  route: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/></svg>`,
  doc: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M6.5 3.5h7l4 4v13h-11z"/><path d="M13.5 3.5v4h4M9 12h6M9 15.5h6"/></svg>`,
  arrow: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" ${P} aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>`
};

export const icon = (name) => svg(icons[name]);

// Image records: { base | src, sizes: [w...] } -> files "<base>-<w>.webp".
const baseOf = (image) => image.base || image.src;
export function srcset(image) {
  if (!image?.sizes) return '';
  return image.sizes.map((w) => `${baseOf(image)}-${w}.webp ${w}w`).join(', ');
}
export function src(image, w) {
  if (!image?.sizes) return '';
  const size = w ? image.sizes.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a)) : image.sizes[image.sizes.length - 1];
  return `${baseOf(image)}-${size}.webp`;
}

export const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
