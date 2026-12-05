// Guided tour card. Steps come from project.guidedTours; copy is DEMO until
// the final script is written.
import { h, clear } from '../core/dom.js';
import { t, loc } from '../core/i18n.js';

export function createGuided(app) {
  const { repo, store } = app;
  const root = h('aside', { class: 'guided', 'aria-live': 'polite', hidden: true });

  function tour() { return repo.snapshot().project.guidedTours?.[0]; }

  function render() {
    const st = store.get();
    const g = tour();
    root.hidden = !st.guidedStep || !g || st.view !== 'tour';
    if (root.hidden) return;
    const n = g.steps.length;
    const i = Math.min(Math.max(st.guidedStep, 1), n);
    const s = g.steps[i - 1];
    clear(root).append(
      h('div', { class: 'guided-head' },
        h('p', { class: 'eyebrow' }, t('guide.step', { i: String(i).padStart(2, '0'), n: String(n).padStart(2, '0') })),
        g.demo ? h('span', { class: 'status status--demo' }, t('guide.demo')) : null,
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('app.close'), onclick: () => app.endGuided() }, h('span', { class: 'x', 'aria-hidden': 'true', html: '&times;' }))
      ),
      h('h2', { class: 'guided-title' }, loc(s.title)),
      h('p', { class: 'guided-text' }, loc(s.text)),
      h('div', { class: 'guided-progress', 'aria-hidden': 'true' }, g.steps.map((_, k) => h('span', { class: k < i ? 'is-done' : '' }))),
      h('div', { class: 'guided-nav' },
        h('button', { type: 'button', class: 'btn btn-quiet', disabled: i === 1 ? true : null, onclick: () => app.go({ view: 'guided', step: i - 1 }) }, t('guide.prev')),
        i < n ? h('button', { type: 'button', class: 'btn', onclick: () => app.go({ view: 'guided', step: i + 1 }) }, t('guide.next'))
              : h('button', { type: 'button', class: 'btn', onclick: () => app.endGuided() }, t('guide.finish'))
      )
    );
  }

  store.subscribe((st, prev) => { if (st.guidedStep !== prev.guidedStep || st.view !== prev.view || st.lang !== prev.lang) render(); });
  return { el: root, tour, render };
}
