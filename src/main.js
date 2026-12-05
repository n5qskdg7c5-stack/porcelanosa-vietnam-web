// App bootstrap and orchestration. Components receive the `app` object and
// never import each other's internals.
import { h, clear, icon } from './core/dom.js';
import { createStore } from './core/store.js';
import { createRouter } from './core/router.js';
import { loadLocale, t, loc, currentLang } from './core/i18n.js';
import { track, registerProvider, ConsoleProvider } from './core/analytics.js';
import { storage } from './core/storage.js';
import { createRepository } from './services/repository.js';
import { createFavorites, LocalAdapter } from './services/favorites.js';
import { createTour } from './components/tour.js';
import { createMap } from './components/map.js';
import { createSheet } from './components/sheet.js';
import { createGuided } from './components/guided.js';
import { renderLanding } from './components/landing.js';
import { renderLibrary, renderSelection, renderCompare } from './components/collections.js';
import { renderEditor } from './components/editor.js';

const PREFS_KEY = 'galleria-tour.prefs.v1';
const CONFIG = globalThis.TOUR_CONFIG || {};
const firstLang = () => {
  const ids = (CONFIG.languages || []).map((l) => l.id);
  const nav = (navigator.language || '').slice(0, 2).toLowerCase();
  return ids.includes(nav) ? nav : 'en';
};
const mount = document.getElementById('app');
registerProvider(ConsoleProvider);

function screen(title, text, action) {
  clear(mount).append(h('div', { class: 'state-screen' },
    h('p', { class: 'eyebrow' }, 'The Galleria Residences'),
    h('h1', {}, title), text ? h('p', {}, text) : null, action || null));
}

async function boot() {
  const prefs = storage.get(PREFS_KEY, {});
  await loadLocale(prefs.lang || firstLang());
  screen(t('app.loading'));

  let repo;
  try { repo = await createRepository(); } catch (err) {
    console.error(err);
    screen(t('app.error'), t('app.errorHint'), h('button', { type: 'button', class: 'btn', onclick: boot }, t('app.retry')));
    return;
  }

  const store = createStore({
    view: 'landing', sceneId: null, mode: 'explore', discover: !!prefs.discover, layer: 'ALL', layersOpen: false,
    matCategory: 'ALL', fit: 'cover', sheet: null, mapOpen: false, focus: null, guidedStep: null,
    compare: storage.get('galleria-tour.compare.v1', []), libFilters: {}, favVersion: 0, lang: currentLang(), editor: null
  });
  const favorites = createFavorites(LocalAdapter(repo.project().id));
  const view = h('main', { id: 'view' });
  const toastEl = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite', hidden: true });
  const lightbox = h('div', { class: 'lightbox', role: 'dialog', 'aria-modal': 'true', hidden: true });
  let lastTourRoute = null;

  const app = { repo, store, favorites };
  const router = createRouter({ spaceSlugs: repo.spaces().map((s) => s.slug), onChange: handleRoute });
  app.router = router;

  // ---------- app API used by components ----------
  app.go = (route) => router.go(route);
  app.goSpace = (space) => {
    const scene = repo.scene(space.defaultSceneId) || repo.scenes(space.id)[0];
    router.go({ view: 'tour', space: space.slug, scene: scene?.slug });
  };
  app.goScene = (scene) => {
    const space = repo.space(scene.spaceId);
    const route = { view: 'tour', space: space.slug, scene: scene.slug };
    if (store.get().view === 'tour' && !store.get().guidedStep) {
      router.sync(route);
      showTourScene(scene);
    } else router.go(route);
  };
  app.openSheet = (ref) => store.set({ sheet: ref && ref.id ? { ...ref } : null });
  app.closeSheet = () => {
    store.set({ sheet: null });
    if (store.get().view === 'item') router.go({ view: 'library' });
  };
  app.locate = (hotspot) => {
    const scene = repo.scene(hotspot.sceneId);
    if (!scene) return;
    const narrow = window.matchMedia('(max-width: 760px)').matches;
    store.set({ sheet: narrow ? null : store.get().sheet, guidedStep: null });
    app.goScene(scene);
    requestAnimationFrame(() => store.set({ focus: hotspot.id, layer: 'ALL' }));
  };
  app.toggleMap = (force) => {
    const open = typeof force === 'boolean' ? force : !store.get().mapOpen;
    store.set({ mapOpen: open });
    if (open) track('map_opened', { sceneId: store.get().sceneId });
  };
  app.toggleCompare = (kind, id) => {
    const list = store.get().compare || [];
    const next = list.some((c) => c.id === id) ? list.filter((c) => c.id !== id) : [...list, { kind, id }].slice(-4);
    storage.set('galleria-tour.compare.v1', next);
    store.set({ compare: next });
  };
  app.backToTour = () => router.go(lastTourRoute || { view: 'tour' });
  app.endGuided = () => {
    const sc = repo.scene(store.get().sceneId);
    store.set({ guidedStep: null });
    if (sc) router.go({ view: 'tour', space: repo.space(sc.spaceId).slug, scene: sc.slug });
  };
  app.setLang = async (lang) => {
    await loadLocale(lang);
    storage.set(PREFS_KEY, { ...storage.get(PREFS_KEY, {}), lang });
    store.set({ lang });
    handleRoute(router.current());
  };
  let toastTimer;
  app.toast = (msg, extra) => {
    clear(toastEl).append(...[h('span', {}, msg), extra].filter(Boolean));
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, extra ? 6000 : 2200);
  };
  app.copyLink = async (route) => {
    const url = router.href(route);
    track('link_copied', { route: router.toHash(route) });
    try { await navigator.clipboard.writeText(url); app.toast(t('app.copied')); }
    catch (_) {
      const field = h('input', { class: 'toast-field', value: url, readonly: true, 'aria-label': 'Link' });
      app.toast(t('app.copyFailed'), field);
      requestAnimationFrame(() => field.select());
    }
  };
  app.openDoc = (doc) => {
    clear(lightbox).append(
      h('div', { class: 'lightbox-bar' },
        h('p', {}, h('b', { class: 'mono' }, doc.sheet || ''), ' ', loc(doc.title)),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('app.close'), onclick: closeDoc }, icon('close'))),
      h('div', { class: 'lightbox-scroll' }, h('img', { src: doc.file, alt: `${doc.sheet || ''} ${loc(doc.title)}`, onclick: (e) => e.currentTarget.classList.toggle('is-zoom') }))
    );
    lightbox.hidden = false;
    lightbox.querySelector('button').focus();
  };
  function closeDoc() { lightbox.hidden = true; }

  // ---------- components ----------
  const tour = createTour(app);
  const map = createMap(app);
  const sheet = createSheet(app);
  const guided = createGuided(app);

  clear(mount).append(view, map.el, guided.el, sheet.el, toastEl, lightbox);
  if (repo.hasDraft()) document.documentElement.classList.add('has-draft');

  function showTourScene(scene) {
    const prev = store.get().sceneId;
    const prevSpace = prev && repo.scene(prev)?.spaceId;
    if (!tour.el.isConnected) clear(view).append(tour.el);
    store.set({ view: 'tour', sceneId: scene.id });
    tour.showScene(scene);
    lastTourRoute = { view: 'tour', space: repo.space(scene.spaceId).slug, scene: scene.slug };
    if (prevSpace !== scene.spaceId) track('space_viewed', { spaceId: scene.spaceId });
  }

  function setPage(name, render) {
    store.set({ view: name, mapOpen: false });
    clear(view).append(render(app));
    window.scrollTo(0, 0);
  }

  function resolveScene(route) {
    const space = (route.space && repo.space(route.space)) || repo.spaces()[0];
    return (route.scene && repo.sceneBySlug(space.slug, route.scene)) || repo.scene(space.defaultSceneId) || repo.scenes(space.id)[0];
  }

  function handleRoute(route) {
    document.documentElement.classList.toggle('is-tour', route.view === 'tour' || route.view === 'guided');
    if (route.view !== 'item' && store.get().view === 'item') store.set({ sheet: null });
    switch (route.view) {
      case 'tour': {
        const scene = resolveScene(route);
        store.set({ guidedStep: null });
        showTourScene(scene);
        router.sync({ view: 'tour', space: repo.space(scene.spaceId).slug, scene: scene.slug });
        break;
      }
      case 'guided': {
        const g = guided.tour();
        if (!g) { router.go({ view: 'tour' }); return; }
        const i = Math.min(Math.max(route.step || 1, 1), g.steps.length);
        const s = g.steps[i - 1];
        const scene = repo.scene(s.sceneId);
        if (!scene) return;
        if (i === 1) track('guided_tour_started', { tourId: g.id });
        track('guided_tour_step', { step: i });
        store.set({ sheet: null, mapOpen: false });
        showTourScene(scene);
        store.set({ guidedStep: i, focus: s.hotspotId || null, layer: 'ALL', mode: 'explore' });
        break;
      }
      case 'library': setPage('library', renderLibrary); break;
      case 'selection': setPage('selection', renderSelection); break;
      case 'compare': setPage('compare', renderCompare); break;
      case 'editor': if (CONFIG.public) { router.go({ view: 'landing' }); break; } setPage('editor', renderEditor); break;
      case 'item': {
        setPage('item', renderLibrary);
        store.set({ sheet: { kind: route.kind, id: route.id } });
        break;
      }
      default:
        store.set({ view: 'landing', sheet: null, mapOpen: false, guidedStep: null });
        clear(view).append(renderLanding(app));
    }
  }

  // Re-render list pages when their inputs change.
  store.subscribe((st, prev) => {
    const pageViews = { library: renderLibrary, item: renderLibrary, selection: renderSelection, compare: renderCompare };
    if (pageViews[st.view] && (st.favVersion !== prev.favVersion || st.compare !== prev.compare || st.libFilters !== prev.libFilters)) {
      const y = window.scrollY;
      const focusId = document.activeElement?.id;
      clear(view).append(pageViews[st.view](app));
      window.scrollTo(0, y);
      if (focusId) document.getElementById(focusId)?.focus();
    }
    if (st.discover !== prev.discover) storage.set(PREFS_KEY, { ...storage.get(PREFS_KEY, {}), discover: st.discover });
    document.documentElement.classList.toggle('sheet-open', !!st.sheet);
  });

  // Keyboard
  window.addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea, select')) return;
    const st = store.get();
    if (e.key === 'Escape') {
      if (!lightbox.hidden) return closeDoc();
      if (st.sheet) return app.closeSheet();
      if (st.mapOpen) return app.toggleMap(false);
      if (st.guidedStep) return app.endGuided();
    }
    if (st.view !== 'tour' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight') tour.step(1);
    else if (e.key === 'ArrowLeft') tour.step(-1);
    else if (e.key.toLowerCase() === 'm') app.toggleMap();
    else if (e.key.toLowerCase() === 'd') store.set({ discover: !st.discover });
  });
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeDoc(); });

  window.__tour = app; // handy for debugging in the console
  handleRoute(router.current());
}

boot();
