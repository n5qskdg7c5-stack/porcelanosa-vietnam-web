// Tour view: full-bleed photo stage, hotspots, scene navigation, modes.
import { h, clear, icon, srcset, src, prefersReducedMotion } from '../core/dom.js';
import { t, loc } from '../core/i18n.js';
import { track } from '../core/analytics.js';

export const HOTSPOT_LAYERS = ['ALL', 'MATERIAL', 'FURNITURE', 'LIGHTING', 'PRODUCT', 'ARCHITECTURE'];
const MATERIAL_MODE_TYPES = new Set(['MATERIAL', 'PRODUCT', 'FURNITURE', 'LIGHTING']);

export function createTour(app) {
  const { repo, store } = app;
  const stage = h('div', { class: 'stage', tabindex: '-1' });
  const hint = h('div', { class: 'stage-hint', hidden: true }, t('scene.dragHint'));
  const top = h('header', { class: 'tour-top' });
  const bottom = h('div', { class: 'tour-bottom' });
  const chips = h('div', { class: 'chips', role: 'toolbar', 'aria-label': t('app.materials') });
  const root = h('section', { class: 'tour', 'aria-label': 'Tour' }, stage, hint, top, chips, bottom);

  let frame = null;          // current frame record
  let sceneId = null;
  let pan = { x: 0, y: 0 };
  let focusTimer = null;

  // ---------- geometry ----------
  function layoutFrame(f) {
    if (!f) return;
    const W = stage.clientWidth, H = stage.clientHeight;
    const { width: iw, height: ih } = f.scene.image;
    const fit = store.get().fit;
    const scale = fit === 'contain' ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih);
    const fw = iw * scale, fh = ih * scale;
    const fx = f.scene.focal?.x ?? 0.5, fy = f.scene.focal?.y ?? 0.5;
    const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
    let left = fw > W ? clamp(W / 2 - fx * fw + pan.x, W - fw, 0) : (W - fw) / 2;
    let topPx = fh > H ? clamp(H / 2 - fy * fh + pan.y, H - fh, 0) : (H - fh) / 2;
    // store the effective pan so dragging continues from the clamped value
    if (fw > W) pan.x = left - (W / 2 - fx * fw);
    if (fh > H) pan.y = topPx - (H / 2 - fy * fh);
    Object.assign(f.el.style, { width: `${fw}px`, height: `${fh}px`, transform: `translate3d(${left}px, ${topPx}px, 0)` });
    f.img.sizes = `${Math.ceil(fw)}px`;
    f.geom = { W, H, fw, fh, left, top: topPx };
    const pannable = fw > W + 2 || fh > H + 2;
    stage.classList.toggle('is-pannable', pannable);
    hint.hidden = !pannable || f.hintShown;
    if (pannable && !f.hintShown) { f.hintShown = true; setTimeout(() => { hint.hidden = true; }, 2600); }
  }

  function centerOn(f, x, y) {
    if (!f?.geom) return;
    const { W, H, fw, fh } = f.geom;
    const fx = f.scene.focal?.x ?? 0.5, fy = f.scene.focal?.y ?? 0.5;
    if (fw > W) pan.x = (fx - x) * fw;
    if (fh > H) pan.y = (fy - y) * fh;
    layoutFrame(f);
  }

  // ---------- drag to pan ----------
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.hs') || !stage.classList.contains('is-pannable')) return;
    drag = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || !frame) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    pan.x = drag.px + dx; pan.y = drag.py + dy;
    frame.el.classList.add('no-anim');
    layoutFrame(frame);
  });
  const endDrag = () => { if (frame) frame.el.classList.remove('no-anim'); drag = null; };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  new ResizeObserver(() => layoutFrame(frame)).observe(stage);

  // ---------- frames ----------
  function buildFrame(scene) {
    const ph = h('img', { class: 'frame-ph', src: src(scene.image, 640), alt: '', 'aria-hidden': 'true' });
    const img = h('img', { class: 'frame-img', alt: loc(scene.alt), srcset: srcset(scene.image), sizes: '100vw', decoding: 'async' });
    const layer = h('div', { class: 'hs-layer' });
    const el = h('div', { class: 'frame' }, ph, img, layer);
    const f = { scene, el, img, layer, hintShown: false };
    img.addEventListener('error', () => {
      el.classList.add('is-missing');
      el.append(h('p', { class: 'frame-missing' }, t('scene.imageMissing')));
    });
    return f;
  }

  function showScene(scene) {
    if (!scene) return;
    const changed = scene.id !== sceneId;
    sceneId = scene.id;
    if (!changed) { renderHotspots(); renderChrome(); return; }
    pan = { x: 0, y: 0 };
    const f = buildFrame(scene);
    const old = frame;
    frame = f;
    f.el.classList.add('is-entering');
    stage.append(f.el);
    layoutFrame(f);
    renderHotspots();
    const reveal = () => requestAnimationFrame(() => {
      f.el.classList.remove('is-entering');
      if (old) { old.el.classList.add('is-leaving'); setTimeout(() => old.el.remove(), prefersReducedMotion() ? 0 : 520); }
    });
    const timeout = new Promise((r) => setTimeout(r, 900));
    Promise.race([f.img.decode?.().catch(() => {}) ?? Promise.resolve(), timeout]).then(reveal);
    preloadNeighbours(scene);
    renderChrome();
    track('scene_viewed', { sceneId: scene.id, spaceId: scene.spaceId });
  }

  const preloaded = new Set();
  function preloadNeighbours(scene) {
    const list = repo.scenes(scene.spaceId);
    const i = list.findIndex((s) => s.id === scene.id);
    const ids = [list[i + 1], list[i - 1]].filter(Boolean).map((s) => s.id);
    repo.hotspots(scene.id).filter((x) => x.type === 'NAVIGATION').forEach((x) => ids.push(x.target.id));
    const w = Math.min(2400, stage.clientWidth * (window.devicePixelRatio || 1) * 1.2);
    const run = () => ids.forEach((id) => {
      if (preloaded.has(id)) return;
      const s = repo.scene(id); if (!s) return;
      preloaded.add(id);
      const im = new Image(); im.src = src(s.image, w);
    });
    (window.requestIdleCallback || ((fn) => setTimeout(fn, 600)))(run);
  }

  // ---------- hotspots ----------
  function hotspotVisible(hs, st) {
    if (hs.type === 'NAVIGATION') return st.mode !== 'materials';
    if (st.mode === 'materials') {
      if (!MATERIAL_MODE_TYPES.has(hs.type)) return false;
      if (st.matCategory && st.matCategory !== 'ALL') return repo.target(hs)?.category === st.matCategory;
      return true;
    }
    if (st.layer === 'ALL') return true;
    if (st.layer === 'MATERIAL') return hs.type === 'MATERIAL';
    return hs.type === st.layer;
  }

  function renderHotspots() {
    if (!frame) return;
    const st = store.get();
    clear(frame.layer);
    const list = repo.hotspots(frame.scene.id).filter((hs) => hotspotVisible(hs, st));
    for (const hs of list) {
      const tgt = hs.type === 'NAVIGATION' ? repo.scene(hs.target.id) : repo.target(hs);
      const unknown = hs.type !== 'NAVIGATION' && !tgt;
      const label = loc(hs.label) || (tgt && loc(tgt.name)) || '';
      const isNav = hs.type === 'NAVIGATION';
      const btn = h('button', {
        class: `hs hs--${hs.type.toLowerCase()}${unknown ? ' is-unknown' : ''}${st.focus === hs.id ? ' is-focus' : ''}${st.sheet && st.sheet.hotspotId === hs.id ? ' is-active' : ''}`,
        style: { left: `${hs.x * 100}%`, top: `${hs.y * 100}%` },
        type: 'button',
        'data-id': hs.id,
        'aria-label': isNav ? label : `${label}. ${t(`layer.${hs.type}`) !== `layer.${hs.type}` ? t(`layer.${hs.type}`) : ''}`,
        onclick: (e) => { e.stopPropagation(); activate(hs); }
      },
        isNav ? [h('span', { class: 'hs-nav-icon' }, icon('arrow')), h('span', { class: 'hs-label' }, label)]
              : [h('span', { class: 'hs-dot' }), h('span', { class: 'hs-label' }, label)]
      );
      if (hs.x > 0.72) btn.classList.add('label-left');
      frame.layer.append(btn);
    }
    const empty = list.filter((x) => x.type !== 'NAVIGATION').length === 0;
    stage.classList.toggle('is-empty', empty);
    if (empty && repo.hotspots(frame.scene.id).length === 0) {
      frame.layer.append(h('p', { class: 'stage-empty' }, t('scene.noHotspots')));
    }
  }

  function activate(hs) {
    track('hotspot_clicked', { hotspotId: hs.id, type: hs.type, sceneId: hs.sceneId });
    if (hs.type === 'NAVIGATION') {
      const s = repo.scene(hs.target.id);
      if (s) app.goScene(s);
      return;
    }
    if (hs.target?.kind === 'url' && hs.target.url) {
      track('external_link_clicked', { url: hs.target.url });
      window.open(hs.target.url, '_blank', 'noopener');
      return;
    }
    app.openSheet({ kind: hs.target?.kind, id: hs.target?.id, hotspotId: hs.id });
  }

  function focusHotspot(id) {
    const hs = repo.hotspot(id);
    if (!hs || !frame) return;
    centerOn(frame, hs.x, hs.y);
    clearTimeout(focusTimer);
    focusTimer = setTimeout(() => { if (store.get().focus === id) store.set({ focus: null }); }, 3200);
  }

  // ---------- chrome ----------
  function renderChrome() {
    const st = store.get();
    const scene = repo.scene(sceneId);
    if (!scene) return;
    const space = repo.space(scene.spaceId);
    const scenes = repo.scenes(space.id);
    const i = scenes.findIndex((s) => s.id === scene.id);
    const project = repo.project();
    const favCount = app.favorites.list().length;

    root.classList.toggle('mode-materials', st.mode === 'materials');
    root.classList.toggle('is-discover', st.discover || st.mode === 'materials');
    root.classList.toggle('has-sheet', !!st.sheet);

    // top bar
    clear(top).append(
      h('a', { class: 'brand', href: '#', onclick: (e) => { e.preventDefault(); app.go({ view: 'landing' }); } },
        h('span', { class: 'brand-name' }, loc(project.name)),
        h('span', { class: 'brand-unit' }, loc(project.unit))
      ),
      h('nav', { class: 'space-tabs', 'aria-label': 'Spaces' },
        repo.spaces().map((sp) => h('button', {
          type: 'button', class: `space-tab${sp.id === space.id ? ' is-current' : ''}`,
          'aria-current': sp.id === space.id ? 'page' : null,
          onclick: () => app.goSpace(sp)
        }, loc(sp.name)))
      ),
      h('div', { class: 'top-actions' },
        h('button', { type: 'button', class: 'ghost', onclick: () => app.go({ view: 'guided', step: 1 }) }, icon('route'), h('span', {}, t('app.guided'))),
        h('button', { type: 'button', class: 'ghost', onclick: () => app.go({ view: 'library' }) }, icon('grid'), h('span', {}, t('app.library'))),
        h('button', { type: 'button', class: 'ghost', onclick: () => app.go({ view: 'selection' }), 'aria-label': `${t('app.selection')} (${favCount})` },
          icon(favCount ? 'heartFill' : 'heart'), h('span', {}, t('app.selection')), favCount ? h('span', { class: 'count' }, favCount) : null)
      )
    );

    // keep the current space visible when the tabs scroll (narrow screens)
    requestAnimationFrame(() => {
      const nav = top.querySelector('.space-tabs');
      const cur = nav && nav.querySelector('.is-current');
      if (cur && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = cur.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2;
    });

    // category chips for Materials mode, layer chips otherwise
    clear(chips);
    if (st.mode === 'materials') {
      const cats = new Set();
      for (const sc of scenes) for (const hs of repo.hotspots(sc.id)) {
        if (!MATERIAL_MODE_TYPES.has(hs.type)) continue;
        const c = repo.target(hs)?.category; if (c) cats.add(c);
      }
      ['ALL', ...[...cats].sort()].forEach((c) => chips.append(h('button', {
        type: 'button', class: `chip${(st.matCategory || 'ALL') === c ? ' is-on' : ''}`,
        'aria-pressed': String((st.matCategory || 'ALL') === c),
        onclick: () => store.set({ matCategory: c })
      }, c === 'ALL' ? t('layer.ALL') : c)));
    } else if (st.layersOpen) {
      HOTSPOT_LAYERS.forEach((l) => chips.append(h('button', {
        type: 'button', class: `chip${st.layer === l ? ' is-on' : ''}`, 'aria-pressed': String(st.layer === l),
        onclick: () => store.set({ layer: l })
      }, t(`layer.${l}`))));
    }
    chips.hidden = !chips.childElementCount;

    // bottom bar
    const pad = (n) => String(n).padStart(2, '0');
    clear(bottom).append(
      h('div', { class: 'scene-meta' },
        h('div', { class: 'scene-kicker' }, loc(space.name), h('span', { class: 'scene-count' }, `${pad(i + 1)} / ${pad(scenes.length)}`)),
        h('h1', { class: 'scene-title' }, loc(scene.title))
      ),
      h('div', { class: 'scene-strip', role: 'list', 'aria-label': t('scene.views') },
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('scene.prev'), onclick: () => step(-1) }, icon('prev')),
        scenes.map((s, k) => h('button', {
          type: 'button', role: 'listitem', class: `thumb${s.id === scene.id ? ' is-current' : ''}`,
          'aria-label': `${pad(k + 1)} ${loc(s.title)}`, 'aria-current': s.id === scene.id ? 'true' : null,
          onclick: () => app.goScene(s)
        }, h('img', { src: src(s.image, 640), alt: '', loading: 'lazy', decoding: 'async' }))),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('scene.next'), onclick: () => step(1) }, icon('next'))
      ),
      h('div', { class: 'tools' },
        h('div', { class: 'seg', role: 'group', 'aria-label': 'Mode' },
          h('button', { type: 'button', class: st.mode === 'explore' ? 'is-on' : '', 'aria-pressed': String(st.mode === 'explore'), onclick: () => store.set({ mode: 'explore' }) }, t('mode.explore')),
          h('button', { type: 'button', class: st.mode === 'materials' ? 'is-on' : '', 'aria-pressed': String(st.mode === 'materials'), onclick: () => store.set({ mode: 'materials', matCategory: 'ALL' }) }, t('mode.materials'))
        ),
        h('button', { type: 'button', class: `tool${st.discover ? ' is-on' : ''}`, 'aria-pressed': String(!!st.discover), title: 'D', onclick: () => store.set({ discover: !st.discover }), disabled: st.mode === 'materials' },
          icon('eye'), h('span', {}, st.discover ? t('mode.discover') : t('mode.clean'))),
        st.mode === 'explore' ? h('button', { type: 'button', class: `tool${st.layersOpen ? ' is-on' : ''}`, 'aria-expanded': String(!!st.layersOpen), onclick: () => store.set({ layersOpen: !st.layersOpen }) },
          h('span', { class: 'layer-dot' }), h('span', {}, t(`layer.${st.layer}`))) : null,
        h('button', { type: 'button', class: 'tool icon-only', 'aria-label': st.fit === 'contain' ? t('mode.fill') : t('mode.fit'), title: st.fit === 'contain' ? t('mode.fill') : t('mode.fit'), onclick: () => store.set({ fit: st.fit === 'contain' ? 'cover' : 'contain' }) },
          icon(st.fit === 'contain' ? 'expand' : 'shrink')),
        h('button', { type: 'button', class: 'tool icon-only', 'aria-label': t('app.share'), title: t('app.share'), onclick: () => app.copyLink({ view: 'tour', space: space.slug, scene: scene.slug }) }, icon('link')),
        h('button', { type: 'button', class: `tool map-btn${st.mapOpen ? ' is-on' : ''}`, 'aria-expanded': String(!!st.mapOpen), title: 'M', onclick: () => app.toggleMap() }, icon('plan'), h('span', {}, t('app.map')))
      )
    );
  }

  function step(dir) {
    const scene = repo.scene(sceneId); if (!scene) return;
    const list = repo.scenes(scene.spaceId);
    const i = list.findIndex((s) => s.id === scene.id);
    const next = list[(i + dir + list.length) % list.length];
    app.goScene(next);
  }

  // ---------- state wiring ----------
  store.subscribe((st, prev) => {
    if (!root.isConnected) return;
    if (st.fit !== prev.fit) layoutFrame(frame);
    if (st.mode !== prev.mode || st.layer !== prev.layer || st.matCategory !== prev.matCategory || st.focus !== prev.focus || st.sheet !== prev.sheet) renderHotspots();
    if (st.focus && st.focus !== prev.focus) focusHotspot(st.focus);
    if (['mode', 'discover', 'layer', 'layersOpen', 'fit', 'mapOpen', 'sheet', 'matCategory', 'favVersion', 'lang'].some((k) => st[k] !== prev[k])) renderChrome();
  });

  return {
    el: root,
    showScene,
    step,
    sceneId: () => sceneId,
    stageEl: stage,
    frame: () => frame
  };
}
