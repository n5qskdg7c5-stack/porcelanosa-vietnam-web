// Interactive plan. Active spaces are clickable; context spaces are drawn
// muted; everything else stays as the faded drawing. Viewpoint markers and
// direction cones use the approximate positions stored on each scene.
import { h, clear } from '../core/dom.js';
import { t, loc } from '../core/i18n.js';
import { track } from '../core/analytics.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) el.setAttribute(k, v);
  return el;
};

export function createMap(app) {
  const { repo, store } = app;
  const root = h('aside', { class: 'map-panel', 'aria-label': t('map.title'), hidden: true });

  function render() {
    const st = store.get();
    const current = repo.scene(st.sceneId);
    const space = current ? repo.space(current.spaceId) : null;
    const floor = repo.floor(space?.floorId);
    const { width: W, height: H, image } = floor.plan;
    clear(root);

    const svgEl = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'plan-svg', role: 'img', 'aria-label': t('map.title') });
    // mask: dim the whole drawing except active spaces
    const defs = s('defs');
    const mask = s('mask', { id: 'plan-mask' });
    mask.append(s('rect', { x: 0, y: 0, width: W, height: H, fill: 'white' }));
    const pts = (poly) => poly.map(([x, y]) => `${x * W},${y * H}`).join(' ');
    repo.spaces().forEach((sp) => mask.append(s('polygon', { points: pts(sp.planPolygon), fill: 'black' })));
    defs.append(mask);
    svgEl.append(defs);
    svgEl.append(s('image', { href: image, x: 0, y: 0, width: W, height: H, class: 'plan-img' }));
    svgEl.append(s('rect', { x: 0, y: 0, width: W, height: H, class: 'plan-veil', mask: 'url(#plan-mask)' }));

    for (const sp of repo.spaces({ includeContext: true })) {
      const active = sp.status === 'active';
      const g = s('g', { class: `plan-space ${active ? 'is-active' : 'is-context'}${space && sp.id === space.id ? ' is-current' : ''}` });
      const poly = s('polygon', { points: pts(sp.planPolygon) });
      g.append(poly);
      const [lx, ly] = sp.labelAt;
      const label = s('text', { x: lx * W, y: ly * H, 'text-anchor': 'middle', class: 'plan-label' });
      label.textContent = (loc(sp.planLabel) || loc(sp.name)).toUpperCase();
      g.append(label);
      if (!active) {
        const sub = s('text', { x: lx * W, y: ly * H + 34, 'text-anchor': 'middle', class: 'plan-sublabel' });
        sub.textContent = t('map.context');
        g.append(sub);
      }
      if (active) {
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', loc(sp.name));
        const go = () => { track('map_space_clicked', { spaceId: sp.id }); app.goSpace(sp); };
        g.addEventListener('click', go);
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      }
      svgEl.append(g);
    }

    // viewpoints of the current space
    if (space) {
      for (const sc of repo.scenes(space.id)) {
        const vp = sc.viewpoint;
        if (!vp || vp.x == null) continue;
        const cx = vp.x * W, cy = vp.y * H;
        const isCur = sc.id === current.id;
        const g = s('g', { class: `vp${isCur ? ' is-current' : ''}`, tabindex: '0', role: 'button', 'aria-label': `${loc(sc.title)}${isCur ? ` (${t('map.current')})` : ''}` });
        if (typeof vp.direction === 'number') {
          // cone: 60° field, plan "up" = 0°, clockwise
          const r = isCur ? 120 : 70, a = (vp.direction - 90) * Math.PI / 180, half = 30 * Math.PI / 180;
          const p1 = [cx + r * Math.cos(a - half), cy + r * Math.sin(a - half)];
          const p2 = [cx + r * Math.cos(a + half), cy + r * Math.sin(a + half)];
          g.append(s('path', { d: `M${cx},${cy} L${p1} A${r},${r} 0 0 1 ${p2} Z`, class: 'vp-cone' }));
        }
        g.append(s('circle', { cx, cy, r: isCur ? 15 : 11, class: 'vp-dot' }));
        const go = () => app.goScene(sc);
        g.addEventListener('click', (e) => { e.stopPropagation(); go(); });
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
        svgEl.append(g);
      }
    }

    root.append(
      h('div', { class: 'map-head' },
        h('div', {},
          h('p', { class: 'eyebrow' }, t('map.title')),
          h('p', { class: 'map-scale' }, t('map.scale'))
        ),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('app.close'), onclick: () => app.toggleMap(false) }, h('span', { html: '&times;', 'aria-hidden': 'true', class: 'x' }))
      ),
      h('div', { class: 'map-canvas' }, svgEl),
      h('p', { class: 'map-note' }, t('map.approx'))
    );
  }

  store.subscribe((st, prev) => {
    root.hidden = !st.mapOpen || st.view !== 'tour';
    if (!root.hidden && (st.sceneId !== prev.sceneId || st.mapOpen !== prev.mapOpen || st.lang !== prev.lang)) render();
  });

  return { el: root, render };
}
