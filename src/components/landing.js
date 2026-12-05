// Entry screen: one photograph, the project name, and three ways in.
import { h, srcset, src } from '../core/dom.js';
import { t, loc, availableLangs, currentLang } from '../core/i18n.js';

export function renderLanding(app) {
  const { repo } = app;
  const home = globalThis.TOUR_CONFIG?.home;
  const p = repo.project();
  const hero = repo.scene(p.heroSceneId) || repo.allScenes()[0];
  const spaces = repo.spaces();
  const nScenes = spaces.reduce((n, s) => n + repo.scenes(s.id).length, 0);
  const nMaterials = repo.items().filter((x) => x.kind === 'material').length;
  const nConfirmed = repo.items().filter((x) => x.rec.verification?.status === 'confirmed').length;

  return h('section', { class: 'landing' },
    hero ? h('img', { class: 'landing-img', src: src(hero.image, 1280), srcset: srcset(hero.image), sizes: '100vw', alt: loc(hero.alt), fetchpriority: 'high' }) : null,
    h('div', { class: 'landing-shade', 'aria-hidden': 'true' }),
    home ? h('a', { class: 'landing-home', href: home.url, 'aria-label': home.label },
      home.logo ? h('img', { src: home.logo, alt: home.label }) : home.label) : null,
    h('div', { class: 'landing-lang', role: 'group', 'aria-label': t('app.language') },
      availableLangs.map((l) => h('button', { type: 'button', class: currentLang() === l.id ? 'is-on' : '', 'aria-pressed': String(currentLang() === l.id), onclick: () => app.setLang(l.id) }, l.label))),
    h('div', { class: 'landing-copy' },
      h('p', { class: 'eyebrow light' }, loc(p.kicker)),
      h('h1', { class: 'landing-title' }, loc(p.name)),
      h('p', { class: 'landing-unit' }, loc(p.unit)),
      h('p', { class: 'landing-intro' }, loc(p.intro)),
      h('div', { class: 'landing-cta' },
        h('button', { type: 'button', class: 'btn btn-light', onclick: () => app.goSpace(spaces[0]) }, t('app.enter'))
      ),
      h('nav', { class: 'landing-links', 'aria-label': 'Sections' },
        spaces.map((s) => h('button', { type: 'button', onclick: () => app.goSpace(s) },
          h('span', { class: 'll-name' }, loc(s.name)), h('span', { class: 'll-meta' }, t('landing.views', { n: repo.scenes(s.id).length })))),
        h('button', { type: 'button', onclick: () => app.go({ view: 'library' }) },
          h('span', { class: 'll-name' }, t('app.materials')), h('span', { class: 'll-meta' }, t('landing.finishes', { n: nMaterials })))
      ),
      h('p', { class: 'landing-foot' },
        `${t('app.scope')} ${t('landing.views', { n: nScenes })} · ${t('landing.confirmed', { n: nConfirmed })}`)
    )
  );
}
