// Content repository. The UI only talks to this module, never to JSON files.
// Swap JsonSource for an API / CMS source with the same load() contract.
import { storage } from '../core/storage.js';

const DRAFT_KEY = 'galleria-tour.draft.v1';

export const JsonSource = {
  async load(base = 'data') {
    const get = async (f) => {
      const r = await fetch(`${base}/${f}`, { cache: 'no-cache' });
      if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
      return r.json();
    };
    const [project, catalog] = await Promise.all([get('project.json'), get('catalog.json')]);
    return { project, catalog };
  }
};

// Future: export const ApiSource = { async load() { /* GET /api/projects/:id */ } };

export async function createRepository({ source = JsonSource, audience = 'public' } = {}) {
  const original = await source.load();
  const draft = storage.get(DRAFT_KEY);
  let raw = draft?.project && draft?.catalog ? draft : structuredClone(original);
  let idx;

  const visible = (rec) => !rec || !rec.visibility || rec.visibility === 'public' || audience === 'owner';

  function index() {
    const p = raw.project, c = raw.catalog;
    const byId = (arr = []) => new Map(arr.map((x) => [x.id, x]));
    idx = {
      spaces: byId(p.spaces), scenes: byId(p.scenes), hotspots: byId(p.hotspots),
      materials: byId(c.materials), products: byId(c.products),
      documents: byId(c.documents), orgs: byId(c.organizations),
      hotspotsByScene: new Map(), usage: new Map()
    };
    for (const hs of p.hotspots) {
      if (!idx.hotspotsByScene.has(hs.sceneId)) idx.hotspotsByScene.set(hs.sceneId, []);
      idx.hotspotsByScene.get(hs.sceneId).push(hs);
      if (hs.target && (hs.target.kind === 'material' || hs.target.kind === 'product')) {
        const key = `${hs.target.kind}:${hs.target.id}`;
        if (!idx.usage.has(key)) idx.usage.set(key, []);
        idx.usage.get(key).push(hs);
      }
    }
  }
  index();

  const api = {
    hasDraft: () => !!storage.get(DRAFT_KEY),
    project: () => raw.project.project,
    roadmap: () => raw.project.roadmap,
    floor: (id) => raw.project.floors.find((f) => f.id === id) || raw.project.floors[0],
    spaces: ({ includeContext = false } = {}) => raw.project.spaces
      .filter((s) => s.status === 'active' || (includeContext && s.status === 'context'))
      .sort((a, b) => a.order - b.order),
    space: (idOrSlug) => idx.spaces.get(idOrSlug) || raw.project.spaces.find((s) => s.slug === idOrSlug) || null,
    scenes: (spaceId) => raw.project.scenes.filter((s) => s.spaceId === spaceId && s.disabled !== true).sort((a, b) => a.order - b.order),
    allScenes: () => raw.project.scenes.filter((s) => s.disabled !== true),
    scene: (id) => idx.scenes.get(id) || null,
    sceneBySlug(spaceSlug, sceneSlug) {
      const sp = api.space(spaceSlug);
      if (!sp) return null;
      return api.scenes(sp.id).find((s) => s.slug === sceneSlug) || null;
    },
    hotspots: (sceneId) => (idx.hotspotsByScene.get(sceneId) || []).filter((h) => h.visible !== false && visible(api.target(h))),
    hotspot: (id) => idx.hotspots.get(id) || null,

    target(hs) {
      if (!hs?.target) return null;
      return api.entity(hs.target.kind, hs.target.id);
    },
    entity(kind, id) {
      const map = kind === 'material' ? idx.materials : kind === 'product' ? idx.products : kind === 'document' ? idx.documents : null;
      const rec = map?.get(id) || null;
      return visible(rec) ? rec : null;
    },
    kindOf(id) { return idx.materials.has(id) ? 'material' : idx.products.has(id) ? 'product' : null; },
    items({ includeUnlisted = false } = {}) {
      const mats = raw.catalog.materials.map((m) => ({ kind: 'material', rec: m }));
      const prds = raw.catalog.products.map((p) => ({ kind: 'product', rec: p }));
      return [...mats, ...prds].filter(({ rec }) => visible(rec) && (includeUnlisted || rec.listed !== false));
    },
    documents: (ids = []) => ids.map((id) => idx.documents.get(id)).filter((d) => d && visible(d)),
    org: (id) => idx.orgs.get(id) || null,

    // Where is it used: hotspots linking to the item, plus products whose
    // materialIds include a material (e.g. TL-05 on the coffee table).
    whereUsed(kind, id) {
      const direct = (idx.usage.get(`${kind}:${id}`) || []).filter((h) => h.visible !== false);
      const out = direct.map((h) => ({ hotspot: h, scene: idx.scenes.get(h.sceneId), via: null }));
      if (kind === 'material') {
        for (const p of raw.catalog.products) {
          if (!p.materialIds?.includes(id)) continue;
          for (const h of idx.usage.get(`product:${p.id}`) || []) out.push({ hotspot: h, scene: idx.scenes.get(h.sceneId), via: p });
        }
      }
      return out
        .filter((u) => u.scene && !u.scene.disabled)
        .map((u) => ({ ...u, space: idx.spaces.get(u.scene.spaceId) }))
        .filter((u) => u.space?.status === 'active');
    },
    spacesFor(kind, id) { return [...new Set(api.whereUsed(kind, id).map((u) => u.space.id))]; },

    // Editor support
    snapshot: () => structuredClone(raw),
    original: () => structuredClone(original),
    commit(next) { raw = next; index(); storage.set(DRAFT_KEY, raw); },
    discardDraft() { storage.remove(DRAFT_KEY); raw = structuredClone(original); index(); }
  };
  return api;
}
