// Contextual sheet for a material or product. Right panel on desktop,
// bottom sheet on mobile. Renders only fields that exist in the record.
import { h, clear, append, icon, src, srcset } from '../core/dom.js';
import { t, loc } from '../core/i18n.js';
import { track } from '../core/analytics.js';

const MATERIAL_FIELDS = ['code', 'category', 'material', 'manufacturer', 'collection', 'reference', 'colour', 'finish', 'dimensions', 'laying', 'installation', 'edgeTrim', 'grout', 'specLocations', 'price', 'notes'];
const PRODUCT_FIELDS = ['category', 'brand', 'collection', 'designer', 'model', 'reference', 'madeBy', 'colour', 'dimensions', 'specLocations', 'price', 'notes'];

export function fieldValue(repo, rec, key) {
  if (key === 'manufacturer') return rec.manufacturerId ? loc(repo.org(rec.manufacturerId)?.name) : null;
  const v = rec[key];
  if (v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)) return null;
  return Array.isArray(v) ? v.map(loc).join(', ') : loc(v);
}

export function statusBadge(rec) {
  const st = rec?.verification?.status || 'pending';
  return h('span', { class: `status status--${st}` }, t(`status.${st}`));
}

export function codeTag(code) { return code ? h('span', { class: 'code-tag' }, code) : null; }

export function createSheet(app) {
  const { repo, store, favorites } = app;
  const panel = h('aside', { class: 'sheet', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'sheet-title', hidden: true });
  const handle = h('button', { type: 'button', class: 'sheet-handle', 'aria-label': t('app.close'), onclick: () => app.closeSheet() });
  const body = h('div', { class: 'sheet-body' });
  panel.append(handle, body);
  let lastFocus = null;

  function render() {
    const st = store.get();
    const ref = st.sheet;
    panel.hidden = !ref;
    if (!ref) return;
    const rec = repo.entity(ref.kind, ref.id);
    clear(body);
    const closeBtn = h('button', { type: 'button', class: 'icon-btn sheet-close', 'aria-label': t('app.close'), onclick: () => app.closeSheet() }, icon('close'));

    if (!rec) {
      body.append(closeBtn, h('div', { class: 'sheet-empty' }, h('h2', { id: 'sheet-title' }, t('sheet.notFound')), h('p', {}, ref.id || '')));
      return;
    }
    track(ref.kind === 'material' ? 'material_viewed' : 'product_viewed', { id: rec.id });

    const saved = favorites.has(ref.kind, rec.id);
    const inCompare = (st.compare || []).some((c) => c.id === rec.id);
    const fields = (ref.kind === 'material' ? MATERIAL_FIELDS : PRODUCT_FIELDS)
      .map((k) => [k, fieldValue(repo, rec, k)])
      .filter(([k, v]) => v && !(k === 'category'));
    const img = rec.images?.[0] || rec.swatch;
    const swatch = rec.images?.[0] && rec.swatch ? rec.swatch : null;
    const used = repo.whereUsed(ref.kind, rec.id);
    const docs = repo.documents(rec.documentIds || []);
    const linkedMaterials = (rec.materialIds || []).map((id) => repo.entity('material', id)).filter(Boolean);
    const alternatives = (rec.alternativeIds || []).map((id) => ({ kind: repo.kindOf(id), rec: repo.entity(repo.kindOf(id), id) })).filter((x) => x.rec);

    append(body, [
      closeBtn,
      h('header', { class: 'sheet-head' },
        h('p', { class: 'eyebrow' }, [loc(rec.category), rec.subcategory ? loc(rec.subcategory) : null].filter(Boolean).join(' · ')),
        h('h2', { id: 'sheet-title', class: 'sheet-title' }, loc(rec.name)),
        h('div', { class: 'sheet-badges' }, codeTag(rec.code), statusBadge(rec))
      ),
      img ? h('figure', { class: `sheet-figure${img === rec.swatch ? ' is-swatch' : ''}` },
        h('img', { src: src(img, 480), srcset: srcset(img), sizes: '(max-width: 760px) 100vw, 420px', alt: loc(img.alt), loading: 'lazy', decoding: 'async' }),
        swatch ? h('span', { class: 'sheet-swatch', title: t('sheet.swatch') }, h('img', { src: src(swatch, 480), alt: t('sheet.swatch'), loading: 'lazy' }), h('span', {}, t('sheet.swatch'))) : null
      ) : null,
      h('div', { class: 'sheet-actions' },
        h('button', {
          type: 'button', class: `btn${saved ? ' is-saved' : ''}`, 'aria-pressed': String(saved),
          onclick: () => { favorites.toggle(ref.kind, rec.id); store.set({ favVersion: Date.now() }); render(); }
        }, icon(saved ? 'heartFill' : 'heart'), h('span', {}, saved ? t('sheet.saved') : t('sheet.save'))),
        h('button', {
          type: 'button', class: `btn btn-quiet${inCompare ? ' is-on' : ''}`, 'aria-pressed': String(inCompare),
          onclick: () => { app.toggleCompare(ref.kind, rec.id); render(); }
        }, icon('compare'), h('span', {}, inCompare ? t('sheet.inCompare') : t('sheet.addCompare'))),
        h('button', { type: 'button', class: 'btn btn-quiet icon-only', 'aria-label': t('app.share'), title: t('app.share'), onclick: () => app.copyLink({ view: 'item', kind: ref.kind, id: rec.id }) }, icon('link'))
      ),
      rec.description ? h('p', { class: 'sheet-desc' }, loc(rec.description)) : null,
      fields.length ? h('dl', { class: 'spec' }, fields.map(([k, v]) => [h('dt', {}, t(`field.${k}`)), h('dd', { class: k === 'code' || k === 'dimensions' ? 'mono' : '' }, v)])) : null,
      rec.materials?.length ? section(t('field.materials'), h('ul', { class: 'plain-list' }, rec.materials.map((m) => h('li', {}, loc(m))))) : null,
      linkedMaterials.length ? section(t('sheet.materialsUsed'), h('div', { class: 'link-chips' }, linkedMaterials.map((m) =>
        h('button', { type: 'button', class: 'link-chip', onclick: () => app.openSheet({ kind: 'material', id: m.id }) }, codeTag(m.code), loc(m.name))))) : null,
      used.length ? section(t('sheet.whereUsed'), whereUsedList(used)) : null,
      docs.length ? section(t('sheet.documents'), h('ul', { class: 'doc-list' }, docs.map((d) => h('li', {},
        d.file
          ? h('button', { type: 'button', class: 'doc', onclick: () => { track('document_opened', { id: d.id }); app.openDoc(d); } }, icon('doc'), h('span', {}, h('b', {}, d.sheet || ''), ' ', loc(d.title)), h('span', { class: 'doc-go' }, t('sheet.openDoc')))
          : h('div', { class: 'doc is-unavailable', 'aria-disabled': 'true' }, icon('doc'), h('span', {}, loc(d.title)), h('span', { class: 'doc-go' }, t('sheet.unavailable')))
      )))) : null,
      alternatives.length ? section(t('sheet.alternatives'), h('div', { class: 'link-chips' }, alternatives.map((a) =>
        h('button', { type: 'button', class: 'link-chip', onclick: () => app.openSheet({ kind: a.kind, id: a.rec.id }) }, loc(a.rec.name), statusBadge(a.rec))))) : null,
      links(rec),
      globalThis.TOUR_CONFIG?.public ? null : h('p', { class: 'sheet-source' }, `${t('sheet.source')}: ${loc(rec.verification?.source) || '—'}`, rec.verification?.note ? h('span', { class: 'sheet-note' }, loc(rec.verification.note)) : null)
    ]);
  }

  function section(title, content) { return h('section', { class: 'sheet-section' }, h('h3', {}, title), content); }

  function whereUsedList(used) {
    const bySpace = new Map();
    for (const u of used) {
      if (!bySpace.has(u.space.id)) bySpace.set(u.space.id, { space: u.space, rows: [] });
      bySpace.get(u.space.id).rows.push(u);
    }
    return h('div', { class: 'used' }, [...bySpace.values()].map(({ space, rows }) => h('div', { class: 'used-group' },
      h('p', { class: 'used-space' }, loc(space.name)),
      h('ul', {}, rows.map((u) => h('li', {}, h('button', { type: 'button', class: 'used-row', onclick: () => app.locate(u.hotspot) },
        h('img', { src: src(u.scene.image, 640), alt: '', loading: 'lazy' }),
        h('span', {}, h('b', {}, loc(u.scene.title)), h('span', {}, u.via ? `${loc(u.via.name)} · ${loc(u.hotspot.label)}` : loc(u.hotspot.label))),
        icon('arrow')
      ))))
    )));
  }

  function links(rec) {
    const urls = [['url', rec.url], ['productUrl', rec.productUrl], ['manufacturerUrl', rec.manufacturerUrl]].filter(([, v]) => v);
    if (!urls.length) return null;
    return h('div', { class: 'ext-links' }, urls.map(([k, u]) => h('a', { href: u, target: '_blank', rel: 'noopener', onclick: () => track('external_link_clicked', { url: u, field: k }) }, icon('link'), new URL(u).hostname)));
  }

  store.subscribe((st, prev) => {
    if (st.sheet !== prev.sheet || st.lang !== prev.lang) {
      if (st.sheet && !prev.sheet) lastFocus = document.activeElement;
      render();
      if (st.sheet) requestAnimationFrame(() => panel.querySelector('.sheet-close')?.focus({ preventScroll: true }));
      else if (prev.sheet && lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
    }
  });

  return { el: panel, render };
}
