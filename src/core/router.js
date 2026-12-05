// Routing. The app works with route objects; adapters turn them into URLs.
//
// Route objects:
//   { view: 'landing' }
//   { view: 'tour', space: 'dry-kitchen', scene: 'view-01' }
//   { view: 'item', kind: 'material' | 'product', id }
//   { view: 'library' } | { view: 'selection' } | { view: 'compare' }
//   { view: 'guided', step: 1 } | { view: 'editor' }
//
// HashAdapter (used now): flat hashes with letters, digits and hyphens so they
// survive any host, e.g. #dry-kitchen-view-01, #material-mat-tl07.
// toPath() gives the canonical path form for a future history-based router
// on a real server: /tour/dry-kitchen/view-01, /material/mat-tl07.

export function createRouter({ spaceSlugs, onChange }) {
  const slugs = [...spaceSlugs].sort((a, b) => b.length - a.length);

  function parse(hash) {
    const hsh = (hash || '').replace(/^#/, '').trim();
    if (!hsh) return { view: 'landing' };
    if (hsh === 'tour') return { view: 'tour' };
    if (hsh === 'library') return { view: 'library' };
    if (hsh === 'selection') return { view: 'selection' };
    if (hsh === 'compare') return { view: 'compare' };
    if (hsh === 'editor') return { view: 'editor' };
    let m = hsh.match(/^guided(?:-(\d+))?$/);
    if (m) return { view: 'guided', step: m[1] ? Number(m[1]) : 1 };
    m = hsh.match(/^(material|product)-(.+)$/);
    if (m) return { view: 'item', kind: m[1], id: m[2] };
    for (const s of slugs) {
      if (hsh === s) return { view: 'tour', space: s };
      if (hsh.startsWith(`${s}-`)) return { view: 'tour', space: s, scene: hsh.slice(s.length + 1) };
    }
    return { view: 'landing', unknown: hsh };
  }

  function toHash(r) {
    switch (r.view) {
      case 'landing': return '';
      case 'tour': return r.space ? (r.scene ? `${r.space}-${r.scene}` : r.space) : 'tour';
      case 'item': return `${r.kind}-${r.id}`;
      case 'guided': return `guided-${r.step || 1}`;
      default: return r.view;
    }
  }

  function toPath(r) {
    switch (r.view) {
      case 'tour': return ['/tour', r.space, r.scene].filter(Boolean).join('/');
      case 'item': return `/${r.kind}/${r.id}`;
      case 'landing': return '/';
      default: return `/${r.view}`;
    }
  }

  let current = parse(location.hash);
  let silent = false;

  window.addEventListener('hashchange', () => {
    if (silent) { silent = false; return; }
    current = parse(location.hash);
    onChange(current);
  });

  return {
    current: () => current,
    go(route, { replace = false } = {}) {
      const hash = toHash(route);
      current = { ...route };
      const target = hash ? `#${hash}` : location.pathname + location.search;
      if (`#${hash}` === location.hash || (!hash && !location.hash)) { onChange(current); return; }
      try {
        if (replace) history.replaceState(null, '', hash ? `#${hash}` : target);
        else if (hash) { silent = true; location.hash = hash; }
        else history.pushState(null, '', target);
      } catch (_) { silent = false; /* sandboxed history: state still updates */ }
      onChange(current);
    },
    // Update the URL without re-rendering (e.g. scene change inside the tour).
    sync(route) {
      current = { ...route };
      const hash = toHash(route);
      try { history.replaceState(null, '', hash ? `#${hash}` : location.pathname + location.search); } catch (_) { /* sandboxed */ }
    },
    href: (route) => {
      const hash = toHash(route);
      return `${location.origin}${location.pathname}${location.search}${hash ? `#${hash}` : ''}`;
    },
    toHash, toPath, parse
  };
}
