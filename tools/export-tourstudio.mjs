// Builds tourstudio/galleria.tourstudio.json from this app's data.
// This app is the source of truth; Tour Studio receives a copy.
//
//   node tools/export-tourstudio.mjs
//
// Then paste tools/tourstudio-import.js into Tour Studio (see README).
// Photos: tourstudio/photos/NN <Space> - <Title>.jpg (2400 px), uploaded once
// through the Tour Studio editor. NN is the key used to match them.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const project = JSON.parse(readFileSync('data/project.json', 'utf8'));
const map = JSON.parse(readFileSync('data/tourstudio-map.json', 'utf8'));

const SPACE_ORDER = ['dry-kitchen', 'dining', 'living-area', 'corridor', 'master-bedroom', 'master-bathroom'];
const ascii = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\/\\]/g, '-');
const spaceName = Object.fromEntries(project.spaces.map((s) => [s.id, s.name]));

const scenes = project.scenes
  .filter((s) => SPACE_ORDER.includes(s.spaceId) && !s.disabled)
  .sort((a, b) => SPACE_ORDER.indexOf(a.spaceId) - SPACE_ORDER.indexOf(b.spaceId) || a.order - b.order);

// The NN prefix is the key that matches photos already uploaded to Tour Studio,
// so it never changes for a scene: new scenes take the next free number and
// the keys are saved back into tourstudio-map.json (photoKeys).
const keys = { ...(map.photoKeys || {}) };
let next = Math.max(0, ...Object.values(keys).map(Number)) + 1;
for (const s of scenes) if (!keys[s.id]) keys[s.id] = String(next++).padStart(2, '0');
map.photoKeys = keys;
writeFileSync('data/tourstudio-map.json', JSON.stringify(map, null, 2) + '\n');

const photos = scenes.map((s, i) => {
  const nn = keys[s.id];
  return {
    key: nn,
    sceneId: s.id,
    file: ascii(`${nn} ${spaceName[s.spaceId]} - ${s.title}.jpg`),
    title: s.title,
    zone: spaceName[s.spaceId],
    order: i + 1,
    notes: `Source: ${s.sourceFile}`,
  };
});
const photoKey = Object.fromEntries(photos.map((p) => [p.sceneId, p.key]));

const fromToKey = {};
for (const m of map.materials) for (const id of m.from) fromToKey[id] = m.key;

const pct = (v) => Math.round(v * 10000) / 100;
const hotspots = [];
const skipped = {};
for (const h of project.hotspots) {
  if (h.visible === false || !photoKey[h.sceneId]) continue;
  if (h.type === 'NAVIGATION') {
    if (!photoKey[h.target.id]) continue;
    hotspots.push({ type: 'nav', photo: photoKey[h.sceneId], x: pct(h.x), y: pct(h.y), target: photoKey[h.target.id], label: h.label });
    continue;
  }
  const key = fromToKey[h.target?.id];
  if (!key) { skipped[h.target?.id] = (skipped[h.target?.id] || 0) + 1; continue; }
  hotspots.push({ type: 'material', photo: photoKey[h.sceneId], x: pct(h.x), y: pct(h.y), material: key, notes: h.label });
}

const out = {
  format: 'galleria-to-tourstudio',
  version: 1,
  exportedAt: new Date().toISOString(),
  project: map.project,
  ownedIds: map.tourStudioOwnedIds || [],
  photos: photos.map(({ sceneId, ...p }) => p),
  materials: map.materials.map(({ from, ...m }) => m),
  hotspots,
};
mkdirSync('tourstudio', { recursive: true });
writeFileSync('tourstudio/galleria.tourstudio.json', JSON.stringify(out));
console.log(`${photos.length} photos, ${out.materials.length} materials, ${hotspots.length} hotspots`);
console.log('Not copied (no Porcelanosa product code):', skipped);
