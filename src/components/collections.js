// Library, My selection and Compare views. They share card and page chrome.
import { h, clear, icon, src } from '../core/dom.js';
import { t, loc } from '../core/i18n.js';
import { track } from '../core/analytics.js';
import { fieldValue, statusBadge, codeTag } from './sheet.js';

function pageShell(app, title, subtitle, ...content) {
  return h('div', { class: 'page' },
    h('header', { class: 'page-top' },
      h('button', { type: 'button', class: 'ghost back', onclick: () => app.backToTour() }, icon('prev'), h('span', {}, t('app.back'))),
      h('nav', { class: 'page-nav' },
        ['library', 'selection', 'compare'].map((v) => h('button', {
          type: 'button', class: `ghost${app.store.get().view === v ? ' is-current' : ''}`, onclick: () => app.go({ view: v })
        }, t(`app.${v}`), v === 'selection' && app.favorites.list().length ? h('span', { class: 'count' }, app.favorites.list().length) : null,
          v === 'compare' && (app.store.get().compare || []).length ? h('span', { class: 'count' }, app.store.get().compare.length) : null))
      )
    ),
    h('div', { class: 'page-head' }, h('h1', { class: 'page-title' }, title), subtitle ? h('p', { class: 'page-sub' }, subtitle) : null),
    ...content
  );
}

function card(app, kind, rec) {
  const { repo, favorites } = app;
  const used = repo.whereUsed(kind, rec.id);
  const spaces = [...new Map(used.map((u) => [u.space.id, u.space])).values()];
  const img = rec.images?.[0] || rec.swatch;
  const thumb = img ? src(img, 480) : used[0] ? src(used[0].scene.image, 640) : null;
  const saved = favorites.has(kind, rec.id);
  return h('article', { class: 'card' },
    h('button', { type: 'button', class: 'card-hit', onclick: () => app.openSheet({ kind, id: rec.id }), 'aria-label': loc(rec.name) },
      h('div', { class: `card-media${img ? '' : ' is-context'}` }, thumb ? h('img', { src: thumb, alt: '', loading: 'lazy', decoding: 'async' }) : h('span', { class: 'card-noimg' }, rec.code || '—')),
      h('div', { class: 'card-body' },
        h('p', { class: 'eyebrow' }, `${t(`lib.kind.${kind}`)} · ${loc(rec.category)}`),
        h('h2', { class: 'card-title' }, loc(rec.name)),
        h('p', { class: 'card-spaces' }, spaces.map((s) => loc(s.name)).join(' · ') || '—')
      )
    ),
    h('div', { class: 'card-foot' }, codeTag(rec.code), statusBadge(rec),
      h('button', { type: 'button', class: `fav${saved ? ' is-saved' : ''}`, 'aria-pressed': String(saved), 'aria-label': saved ? t('sheet.saved') : t('sheet.save'),
        onclick: () => { favorites.toggle(kind, rec.id); app.store.set({ favVersion: Date.now() }); } }, icon(saved ? 'heartFill' : 'heart')))
  );
}

export function renderLibrary(app) {
  const { repo, store } = app;
  const st = store.get();
  const f = st.libFilters || {};
  const all = repo.items({ includeUnlisted: !!f.demo });
  const opt = (values) => [...new Set(values.filter(Boolean))].sort();
  const manuOf = ({ kind, rec }) => (kind === 'material' ? fieldValue(repo, rec, 'manufacturer') : rec.brand) || t('lib.notSpecified');
  const filters = {
    space: { label: t('lib.space'), options: repo.spaces().map((s) => [s.id, loc(s.name)]), get: ({ kind, rec }) => repo.spacesFor(kind, rec.id) },
    category: { label: t('lib.category'), options: opt(all.map((x) => loc(x.rec.category))).map((v) => [v, v]), get: ({ rec }) => [loc(rec.category)] },
    manufacturer: { label: t('lib.manufacturer'), options: opt(all.map(manuOf)).map((v) => [v, v]), get: (x) => [manuOf(x)] },
    material: { label: t('lib.materialType'), options: opt(all.filter((x) => x.kind === 'material').map((x) => loc(x.rec.material))).map((v) => [v, v]), get: ({ rec }) => [loc(rec.material)] },
    status: { label: t('lib.status'), options: ['confirmed', 'partial', 'observed', 'pending', 'demo'].map((v) => [v, t(`status.${v}`)]), get: ({ rec }) => [rec.verification?.status || 'pending'] }
  };
  if (globalThis.TOUR_CONFIG?.public) delete filters.status; // the public site only lists items specified for the project
  const items = all.filter((x) => Object.entries(filters).every(([k, def]) => !f[k] || def.get(x).includes(f[k])));
  const setF = (k, v) => { store.set({ libFilters: { ...f, [k]: v || null } }); track('library_filtered', { [k]: v }); };

  const bar = h('div', { class: 'filters', role: 'search' },
    Object.entries(filters).map(([k, def]) => h('label', { class: 'filter' },
      h('span', {}, def.label),
      h('select', { id: `f-${k}`, onchange: (e) => setF(k, e.target.value) },
        h('option', { value: '' }, t('lib.any')),
        def.options.map(([v, l]) => h('option', { value: v, selected: f[k] === v ? true : null }, l)))
    )),
    globalThis.TOUR_CONFIG?.public ? null : h('label', { class: 'filter check' }, h('input', { type: 'checkbox', id: 'f-demo', checked: f.demo ? true : null, onchange: (e) => setF('demo', e.target.checked) }), h('span', {}, t('lib.showDemo'))),
    h('p', { class: 'filter-count', 'aria-live': 'polite' }, t('lib.count', { n: items.length }))
  );

  return pageShell(app, t('lib.title'), t('lib.subtitle'), bar,
    items.length ? h('div', { class: 'cards' }, items.map(({ kind, rec }) => card(app, kind, rec))) : h('p', { class: 'empty' }, t('lib.empty')));
}

export function renderSelection(app) {
  const { repo, favorites, store } = app;
  const list = favorites.list().map((x) => ({ kind: x.kind, rec: repo.entity(x.kind, x.id) })).filter((x) => x.rec);
  const actions = list.length >= 2 ? h('div', { class: 'page-actions' },
    h('button', { type: 'button', class: 'btn', onclick: () => { store.set({ compare: list.map(({ kind, rec }) => ({ kind, id: rec.id })) }); app.go({ view: 'compare' }); } }, icon('compare'), h('span', {}, t('sel.compare')))) : null;
  return pageShell(app, t('sel.title'), t('sel.note'), actions,
    list.length ? h('div', { class: 'cards' }, list.map(({ kind, rec }) => card(app, kind, rec))) : h('p', { class: 'empty' }, t('sel.empty')));
}

export function renderCompare(app) {
  const { repo, store } = app;
  const sel = (store.get().compare || []).map((c) => ({ kind: c.kind, rec: repo.entity(c.kind, c.id) })).filter((x) => x.rec);
  if (sel.length < 2) {
    return pageShell(app, t('cmp.title'), t('cmp.hint'), h('p', { class: 'empty' }, t('cmp.empty')),
      sel.length ? h('div', { class: 'cards' }, sel.map(({ kind, rec }) => card(app, kind, rec))) : null);
  }
  track('compare_opened', { ids: sel.map((x) => x.rec.id) });
  const rows = [
    ['field.code', (x) => x.rec.code],
    ['field.category', (x) => loc(x.rec.category)],
    ['field.material', (x) => loc(x.rec.material)],
    ['field.manufacturer', (x) => (x.kind === 'material' ? fieldValue(repo, x.rec, 'manufacturer') : x.rec.brand)],
    ['field.collection', (x) => loc(x.rec.collection)],
    ['field.model', (x) => x.rec.model],
    ['field.reference', (x) => x.rec.reference],
    ['field.finish', (x) => loc(x.rec.finish)],
    ['field.colour', (x) => loc(x.rec.colour)],
    ['field.dimensions', (x) => loc(x.rec.dimensions)],
    ['field.price', (x) => loc(x.rec.price)],
    ['field.url', (x) => x.rec.url],
    ['lib.status', (x) => t(`status.${x.rec.verification?.status || 'pending'}`)],
    ['sheet.source', (x) => loc(x.rec.verification?.source)]
  ].filter(([, get]) => sel.some((x) => get(x)));

  const table = h('div', { class: 'table-wrap' }, h('table', { class: 'cmp' },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, ''), sel.map((x) => h('th', { scope: 'col' },
      h('button', { type: 'button', class: 'cmp-name', onclick: () => app.openSheet({ kind: x.kind, id: x.rec.id }) }, loc(x.rec.name)),
      h('button', { type: 'button', class: 'cmp-remove', 'aria-label': `${t('sel.remove')} ${loc(x.rec.name)}`, onclick: () => app.toggleCompare(x.kind, x.rec.id) }, icon('close')))))),
    h('tbody', {}, rows.map(([key, get]) => h('tr', {}, h('th', { scope: 'row' }, t(key)), sel.map((x) => {
      const v = get(x);
      return h('td', { class: v ? (key === 'field.dimensions' || key === 'field.code' ? 'mono' : '') : 'is-missing' }, v || '—');
    }))))
  ));
  return pageShell(app, t('cmp.title'), t('cmp.hint'),
    h('div', { class: 'page-actions' }, h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => { store.set({ compare: [] }); app.go({ view: 'compare' }); } }, t('cmp.clear'))),
    table);
}
