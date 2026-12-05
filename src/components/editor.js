// Lightweight visual editor. Works on a copy of the data, stores it as a
// browser draft through repo.commit(), and exports JSON for the project.
import { h, clear, src } from '../core/dom.js';
import { t, loc } from '../core/i18n.js';

const TYPES = ['MATERIAL', 'PRODUCT', 'FURNITURE', 'LIGHTING', 'ARCHITECTURE', 'INFORMATION', 'DOCUMENT', 'EXTERNAL_LINK', 'NAVIGATION'];
const ENTITY_FIELDS = ['name', 'code', 'category', 'material', 'brand', 'collection', 'model', 'reference', 'colour', 'finish', 'dimensions', 'description', 'url', 'price'];
const STATUSES = ['confirmed', 'partial', 'observed', 'pending', 'demo'];

export function renderEditor(app) {
  const { repo, store } = app;
  let data = repo.snapshot();
  const ui = store.get().editor || { tab: 'hotspots', sceneId: data.project.scenes[0]?.id, hotspotId: null, entity: null };
  const setUi = (patch) => { Object.assign(ui, patch); store.set({ editor: { ...ui } }); paint(); };
  const save = () => { repo.commit(data); app.toast(t('ed.saved')); };
  const root = h('div', { class: 'page editor' });

  const field = (label, input) => h('label', { class: 'ed-field' }, h('span', {}, label), input);
  const text = (id, value, onInput, multiline = false) => {
    const el = h(multiline ? 'textarea' : 'input', { id, value: multiline ? null : (value ?? ''), rows: multiline ? 3 : null });
    if (multiline) el.value = value ?? '';
    el.addEventListener('change', (e) => onInput(e.target.value));
    return el;
  };
  const select = (id, value, options, onChange) => h('select', { id, onchange: (e) => onChange(e.target.value) },
    options.map(([v, l]) => h('option', { value: v, selected: v === value ? true : null }, l)));

  function targetsFor(type) {
    if (type === 'NAVIGATION') return data.project.scenes.map((s) => [`scene:${s.id}`, `${s.id} · ${loc(s.title)}`]);
    const mats = data.catalog.materials.map((m) => [`material:${m.id}`, `${m.code ? `${m.code} · ` : ''}${loc(m.name)}`]);
    const prds = data.catalog.products.map((p) => [`product:${p.id}`, loc(p.name)]);
    return [['', '—'], ...mats, ...prds];
  }

  function hotspotTab() {
    const scene = data.project.scenes.find((s) => s.id === ui.sceneId) || data.project.scenes[0];
    const hsList = data.project.hotspots.filter((x) => x.sceneId === scene.id);
    const sel = data.project.hotspots.find((x) => x.id === ui.hotspotId);

    const canvas = h('div', { class: 'ed-canvas', style: { aspectRatio: `${scene.image.width} / ${scene.image.height}` } },
      h('img', { src: src(scene.image, 1280), alt: loc(scene.alt), draggable: 'false' }));
    canvas.addEventListener('click', (e) => {
      if (e.target.closest('.ed-hs')) return;
      const r = canvas.getBoundingClientRect();
      const x = +((e.clientX - r.left) / r.width).toFixed(3), y = +((e.clientY - r.top) / r.height).toFixed(3);
      const id = `hs-${scene.id}-${Date.now().toString(36)}`;
      data.project.hotspots.push({ id, sceneId: scene.id, type: 'MATERIAL', x, y, label: 'New hotspot', target: null, visible: true });
      save(); setUi({ hotspotId: id });
    });
    hsList.forEach((hs) => {
      const dot = h('button', { type: 'button', class: `ed-hs${hs.id === ui.hotspotId ? ' is-sel' : ''}${hs.visible === false ? ' is-off' : ''}`, style: { left: `${hs.x * 100}%`, top: `${hs.y * 100}%` }, 'aria-label': loc(hs.label), title: loc(hs.label) });
      dot.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        ui.hotspotId = hs.id;
        canvas.querySelectorAll('.ed-hs').forEach((d) => d.classList.toggle('is-sel', d === dot));
        const r = canvas.getBoundingClientRect();
        let moved = false;
        const move = (ev) => {
          moved = true;
          hs.x = +Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)).toFixed(3);
          hs.y = +Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height)).toFixed(3);
          dot.style.left = `${hs.x * 100}%`; dot.style.top = `${hs.y * 100}%`;
        };
        const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); if (moved) save(); setUi({ hotspotId: hs.id }); };
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
      });
      dot.dataset.id = hs.id;
      canvas.append(dot);
    });

    const form = sel ? h('div', { class: 'ed-form' },
      h('p', { class: 'eyebrow' }, sel.id, h('span', { class: 'mono' }, ` x ${sel.x} · y ${sel.y}`)),
      field(t('ed.label'), text('ed-label', loc(sel.label), (v) => { sel.label = v; save(); paint(); })),
      field(t('ed.type'), select('ed-type', sel.type, TYPES.map((x) => [x, x]), (v) => { sel.type = v; save(); paint(); })),
      field(t('ed.link'), select('ed-target', sel.target ? `${sel.target.kind}:${sel.target.id}` : '', targetsFor(sel.type), (v) => {
        sel.target = v ? { kind: v.split(':')[0], id: v.split(':').slice(1).join(':') } : null; save(); paint();
      })),
      h('label', { class: 'ed-check' }, h('input', { type: 'checkbox', id: 'ed-visible', checked: sel.visible !== false ? true : null, onchange: (e) => { sel.visible = e.target.checked; save(); paint(); } }), h('span', {}, t('ed.visible'))),
      h('button', { type: 'button', class: 'btn btn-quiet danger', onclick: () => { data.project.hotspots = data.project.hotspots.filter((x) => x.id !== sel.id); save(); setUi({ hotspotId: null }); } }, t('ed.delete'))
    ) : h('p', { class: 'ed-empty' }, t('ed.select'));

    return h('div', { class: 'ed-grid' },
      h('div', { class: 'ed-list' },
        h('h3', {}, t('ed.scenes')),
        data.project.spaces.filter((s) => s.status === 'active').map((sp) => h('div', { class: 'ed-group' },
          h('p', { class: 'eyebrow' }, loc(sp.name)),
          data.project.scenes.filter((s) => s.spaceId === sp.id).sort((a, b) => a.order - b.order).map((s, k, arr) => h('div', { class: `ed-scene${s.id === scene.id ? ' is-sel' : ''}${s.disabled ? ' is-off' : ''}` },
            h('button', { type: 'button', class: 'ed-scene-pick', onclick: () => setUi({ sceneId: s.id, hotspotId: null }) },
              h('img', { src: src(s.image, 640), alt: '' }), h('span', {}, `${s.slug} · ${loc(s.title)}`)),
            h('div', { class: 'ed-scene-tools' },
              h('button', { type: 'button', 'aria-label': t('ed.moveUp'), disabled: k === 0 ? true : null, onclick: () => { [arr[k - 1].order, s.order] = [s.order, arr[k - 1].order]; save(); paint(); } }, '↑'),
              h('button', { type: 'button', 'aria-label': t('ed.moveDown'), disabled: k === arr.length - 1 ? true : null, onclick: () => { [arr[k + 1].order, s.order] = [s.order, arr[k + 1].order]; save(); paint(); } }, '↓'),
              h('label', { title: t('ed.visible') }, h('input', { type: 'checkbox', checked: s.disabled ? null : true, onchange: (e) => { s.disabled = !e.target.checked; save(); paint(); } })))
          ))
        ))
      ),
      h('div', { class: 'ed-main' },
        h('p', { class: 'ed-hint' }, t('ed.addHint')),
        canvas,
        h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => app.goScene(repo.scene(scene.id) || scene) }, t('ed.openTour'))
      ),
      h('div', { class: 'ed-side' }, h('h3', {}, t('ed.hotspots')), form,
        h('ul', { class: 'ed-hs-list' }, hsList.map((x) => h('li', {}, h('button', { type: 'button', class: x.id === ui.hotspotId ? 'is-sel' : '', onclick: () => setUi({ hotspotId: x.id }) },
          h('span', { class: 'mono' }, x.type.slice(0, 4)), ' ', loc(x.label))))))
    );
  }

  function catalogTab() {
    const all = [...data.catalog.materials.map((r) => ['materials', r]), ...data.catalog.products.map((r) => ['products', r])];
    const cur = all.find(([, r]) => r.id === ui.entity);
    const add = (coll) => {
      const id = `${coll === 'materials' ? 'mat' : 'prd'}-new-${Date.now().toString(36)}`;
      data.catalog[coll].push({ id, name: coll === 'materials' ? 'New material' : 'New product', category: '', verification: { status: 'pending', source: '' }, visibility: 'public' });
      save(); setUi({ entity: id });
    };
    return h('div', { class: 'ed-grid two' },
      h('div', { class: 'ed-list' },
        h('div', { class: 'ed-row' },
          h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => add('materials') }, t('ed.newItem')),
          h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => add('products') }, t('ed.newProduct'))),
        h('ul', { class: 'ed-hs-list' }, all.map(([coll, r]) => h('li', {}, h('button', { type: 'button', class: r.id === ui.entity ? 'is-sel' : '', onclick: () => setUi({ entity: r.id }) },
          h('span', { class: 'mono' }, coll === 'materials' ? (r.code || 'MAT') : 'PRD'), ' ', loc(r.name)))))
      ),
      cur ? h('div', { class: 'ed-form wide' },
        h('p', { class: 'eyebrow' }, cur[1].id),
        ENTITY_FIELDS.map((k) => field(k, text(`ed-e-${k}`, loc(cur[1][k]), (v) => { if (v) cur[1][k] = v; else delete cur[1][k]; save(); }, k === 'description'))),
        field('verification.status', select('ed-e-status', cur[1].verification?.status || 'pending', STATUSES.map((s) => [s, s]), (v) => { cur[1].verification = { ...(cur[1].verification || {}), status: v }; save(); })),
        field('verification.source', text('ed-e-source', cur[1].verification?.source, (v) => { cur[1].verification = { ...(cur[1].verification || {}), source: v }; save(); }))
      ) : h('p', { class: 'ed-empty' }, t('ed.select'))
    );
  }

  function projectTab() {
    const p = data.project.project;
    return h('div', { class: 'ed-form wide' },
      field('name', text('ed-p-name', loc(p.name), (v) => { p.name = v; save(); })),
      field('unit', text('ed-p-unit', loc(p.unit), (v) => { p.unit = v; save(); })),
      field('kicker', text('ed-p-kicker', loc(p.kicker), (v) => { p.kicker = v; save(); })),
      field('intro', text('ed-p-intro', loc(p.intro), (v) => { p.intro = v; save(); }, true)),
      h('h3', {}, t('ed.addScene')),
      (() => {
        const sp = select('ed-ns-space', 'dry-kitchen', data.project.spaces.filter((s) => s.status === 'active').map((s) => [s.id, loc(s.name)]), () => {});
        const base = h('input', { id: 'ed-ns-base', placeholder: 'assets/scenes/k05' });
        const title = h('input', { id: 'ed-ns-title', placeholder: 'New view' });
        return h('div', { class: 'ed-row wrap' }, field('space', sp), field(t('ed.imageBase'), base), field(t('ed.sceneTitle'), title),
          h('button', { type: 'button', class: 'btn', onclick: () => {
            if (!base.value) return;
            const list = data.project.scenes.filter((s) => s.spaceId === sp.value);
            const n = list.length + 1;
            data.project.scenes.push({ id: `${sp.value}-${Date.now().toString(36)}`, slug: `view-${String(n).padStart(2, '0')}`, spaceId: sp.value, order: n, title: title.value || `View ${n}`, image: { base: base.value, sizes: [640, 1280, 2400], width: 3000, height: 2000 }, alt: '', viewpoint: null });
            save(); paint();
          } }, t('ed.addScene')));
      })()
    );
  }

  function paint() {
    clear(root).append(
      h('header', { class: 'page-top' },
        h('button', { type: 'button', class: 'ghost back', onclick: () => app.backToTour() }, h('span', {}, `← ${t('app.back')}`)),
        h('nav', { class: 'page-nav' }, ['hotspots', 'catalog', 'project'].map((tab) => h('button', { type: 'button', class: `ghost${ui.tab === tab ? ' is-current' : ''}`, onclick: () => setUi({ tab }) }, t(`ed.${tab}`))))
      ),
      h('div', { class: 'page-head' }, h('h1', { class: 'page-title' }, t('ed.title')), h('p', { class: 'page-sub' }, t('ed.note'))),
      ui.tab === 'hotspots' ? hotspotTab() : ui.tab === 'catalog' ? catalogTab() : projectTab(),
      exportBlock()
    );
  }

  function exportBlock() {
    const out = h('textarea', { class: 'ed-export mono', id: 'ed-export', rows: 8, readonly: true, hidden: true });
    const confirmBox = h('div', { class: 'ed-confirm', hidden: true },
      h('span', {}, t('ed.resetConfirm')),
      h('button', { type: 'button', class: 'btn danger', onclick: () => { repo.discardDraft(); data = repo.snapshot(); paint(); } }, t('ed.confirm')),
      h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => { confirmBox.hidden = true; } }, t('ed.cancel')));
    return h('footer', { class: 'ed-foot' },
      h('div', { class: 'ed-row' },
        h('button', { type: 'button', class: 'btn', onclick: async () => {
          out.hidden = false;
          out.value = JSON.stringify({ 'data/project.json': data.project, 'data/catalog.json': data.catalog }, null, 2);
          out.select();
          try { await navigator.clipboard.writeText(out.value); app.toast(t('app.copied')); } catch (_) { app.toast(t('app.copyFailed')); }
        } }, t('ed.export')),
        h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => { confirmBox.hidden = false; } }, t('ed.reset'))
      ),
      confirmBox,
      h('p', { class: 'ed-hint' }, t('ed.exportHint')),
      out
    );
  }

  paint();
  return root;
}
