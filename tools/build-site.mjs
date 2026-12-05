// Public website build for www.porcelanosavietnam.com.
//
//   node tools/build-site.mjs
//
// Output: web/site/ — upload its contents to the web root of the site.
//   index.html                       home page (web/home/index.html)
//   brand/                           logos and Lato 2.015 (Brand Kit)
//   projects/the-galleria/           anonymous public version of this tour
//   library/                         catalogues and publications (web/library/library.json)
//   news/                            events, trade fairs, product updates (web/news/news.json)
//   robots.txt, sitemap.xml
//
// The tour data stays the source of truth (data/). This script only derives a
// public copy: no unit number, owner, contractor, drawings, prices, quantities
// or internal notes, and only Porcelanosa Grupo products confirmed for the
// project. It stops if anything that looks internal is left in the output.
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync, readdirSync, statSync, copyFileSync, chmodSync } from 'node:fs';
import { dirname, join } from 'node:path';

const SITE = 'https://www.porcelanosavietnam.com';
const OUT = 'web/site';
const TOUR_PATH = 'projects/the-galleria';
const TOUR = `${OUT}/${TOUR_PATH}`;
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const write = (f, data) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data)); };

rmSync(OUT, { recursive: true, force: true });
mkdirSync(TOUR, { recursive: true });

// ---------------------------------------------------------------- data
const project = read('data/project.json');
const catalog = read('data/catalog.json');
const pub = read('web/content-public.json');

const GROUP = new Set(['org-porcelanosa', 'org-noken', 'org-butech']);
const isGroupConfirmed = (x) => GROUP.has(x.manufacturerId) && x.verification?.status === 'confirmed' && x.visibility !== 'owner';
const stripRefs = (s) => typeof s !== 'string' ? s : s
  .replace(/\s*\((?:sheet\s+)?ID-[0-9]+[a-z]?(?:\s*[/,]\s*ID-[0-9]+[a-z]?)*\)/gi, '')
  .replace(/\s+per ID-[0-9]+[a-z]?/gi, '')
  .replace(/;\s*bed head wall return/i, '')
  .trim();

const keep = new Map();
for (const coll of ['materials', 'products']) {
  for (const x of catalog[coll]) if (isGroupConfirmed(x)) keep.set(x.id, coll);
}
// custom furniture made with a group material: its point shows that material
const retarget = {};
for (const p of catalog.products) {
  if (keep.has(p.id) || p.verification?.status !== 'confirmed') continue;
  const m = (p.materialIds || []).find((id) => keep.has(id));
  if (m) retarget[p.id] = m;
}

const hotspots = [];
const seen = new Set();
for (const h of project.hotspots) {
  if (h.visible === false) continue;
  if (h.type === 'NAVIGATION') { hotspots.push(h); continue; }
  let target = h.target?.id;
  let type = h.type;
  if (retarget[target]) { target = retarget[target]; type = 'MATERIAL'; }
  if (!keep.has(target)) continue;
  const k = `${h.sceneId}|${target}`;
  if (retarget[h.target.id] && seen.has(k)) continue; // already pointed in this view
  seen.add(k);
  hotspots.push({ ...h, type, target: { kind: keep.get(target) === 'materials' ? 'material' : 'product', id: target } });
}
const used = new Set(hotspots.filter((h) => h.type !== 'NAVIGATION').map((h) => h.target.id));
const vi = (s, dict) => (dict[s] ? { en: s, vi: dict[s] } : s);

const outProject = {
  schemaVersion: project.schemaVersion,
  project: { ...pub.project, heroSceneId: project.project.heroSceneId },
  floors: project.floors.map((f, i) => ({ id: `floor-${i + 1}`, name: f.name, plan: { image: f.plan.image, width: f.plan.width, height: f.plan.height } })),
  spaces: project.spaces.map((s) => {
    const p = pub.spaces[s.id] || {};
    const { floorId, ...rest } = s;
    return { ...rest, floorId: 'floor-1', name: p.name || s.name, summary: p.summary || stripRefs(s.summary), ...(p.planLabel ? { planLabel: p.planLabel } : {}) };
  }),
  scenes: project.scenes.map(({ sourceFile, ...s }) => ({ ...s, title: vi(s.title, pub.sceneTitles) })),
  hotspots: hotspots.map((h) => ({ ...h, label: vi(h.label, pub.labels) })),
  guidedTours: [{ id: 'intro', title: pub.guided.title, demo: false, steps: pub.guided.steps }],
};
// every guided step must point at a view and a point that exist
for (const s of outProject.guidedTours[0].steps) {
  if (!outProject.scenes.some((x) => x.id === s.sceneId)) throw new Error(`guided ${s.id}: scene ${s.sceneId} missing`);
  if (s.hotspotId && !hotspots.some((h) => h.id === s.hotspotId)) throw new Error(`guided ${s.id}: hotspot ${s.hotspotId} missing`);
}

const cleanRec = (x) => {
  const { pricing, documentIds, verification, notes, visibility, alternatives, madeBy, ...r } = x;
  for (const k of ['description', 'dimensions', 'specLocations']) if (r[k]) r[k] = stripRefs(r[k]);
  if (r.swatch) r.swatch = { ...r.swatch, alt: 'Manufacturer product image' };
  if (r.materialIds) r.materialIds = r.materialIds.filter((id) => keep.has(id) && used.has(id));
  return { ...r, verification: { status: 'confirmed' }, visibility: 'public', alternatives: [] };
};
const outCatalog = {
  schemaVersion: catalog.schemaVersion,
  organizations: catalog.organizations.filter((o) => GROUP.has(o.id)).map(({ source, ...o }) => o),
  documents: [],
  materials: catalog.materials.filter((x) => keep.has(x.id) && used.has(x.id)).map(cleanRec),
  products: catalog.products.filter((x) => keep.has(x.id) && used.has(x.id)).map(cleanRec),
};
write(`${TOUR}/data/project.json`, outProject);
write(`${TOUR}/data/catalog.json`, outCatalog);

// ---------------------------------------------------------------- i18n
const over = read('web/i18n/public-overrides.json');
// editor and DEMO strings are not used on the public site
const pubKeys = (d) => Object.fromEntries(Object.entries(d).filter(([k]) => !k.startsWith('ed.') && k !== 'guide.demo' && k !== 'lib.showDemo'));
write(`${TOUR}/data/i18n/en.json`, pubKeys({ ...read('data/i18n/en.json'), ...over.en }));
write(`${TOUR}/data/i18n/es.json`, pubKeys({ ...read('data/i18n/es.json'), ...over.es }));
write(`${TOUR}/data/i18n/vi.json`, pubKeys(read('web/i18n/vi.json')));

// ---------------------------------------------------------------- assets (only what the public data uses)
const assets = new Set([...outProject.floors.map((f) => f.plan.image)]);
for (const s of outProject.scenes) for (const n of s.image.sizes) assets.add(`${s.image.base}-${n}.webp`);
for (const r of [...outCatalog.materials, ...outCatalog.products]) {
  for (const img of [...(r.images || []), ...(r.swatch ? [r.swatch] : [])]) for (const n of img.sizes) assets.add(`${img.src}-${n}.webp`);
}
for (const a of assets) {
  if (!existsSync(a)) throw new Error(`missing asset ${a}`);
  mkdirSync(dirname(`${TOUR}/${a}`), { recursive: true });
  cpSync(a, `${TOUR}/${a}`);
}

// ---------------------------------------------------------------- tour page
const js = execSync('npx --yes esbuild@0.24.0 src/main.js --bundle --format=esm --minify --target=es2020', { encoding: 'utf8', maxBuffer: 1e8 });
const css = readFileSync('src/styles/main.css', 'utf8') + '\n' + readFileSync('web/tour-brand.css', 'utf8');
const config = {
  public: true,
  languages: [{ id: 'en', label: 'EN' }, { id: 'vi', label: 'VI' }, { id: 'es', label: 'ES' }],
  home: { url: '../../index.html', label: 'Porcelanosa Vietnam', logo: '../../brand/logo-stacked-white.png' },
};
const title = 'The Galleria Residences · Interactive material tour · Porcelanosa Vietnam';
const desc = 'Walk through nine spaces of a private residence at The Galleria Residences and discover the Porcelanosa Grupo surfaces and bathroom equipment chosen for each one.';
const head = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="${desc}">
<link rel="canonical" href="${SITE}/${TOUR_PATH}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Porcelanosa Vietnam">
<meta property="og:title" content="The Galleria Residences · Interactive material tour">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${SITE}/${TOUR_PATH}/">
<meta property="og:image" content="${SITE}/${TOUR_PATH}/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#24272c">
<link rel="icon" href="../../brand/favicon.png">
<link rel="preload" as="font" type="font/woff2" href="../../brand/lato-regular.woff2" crossorigin>
<link rel="preload" as="fetch" href="data/project.json" crossorigin>
<script>window.TOUR_CONFIG = ${JSON.stringify(config)};</script>
<style>
${css}
</style>
</head>
<body>
<div id="app" aria-live="polite"></div>
<noscript><p style="padding:24px">This tour needs JavaScript.</p></noscript>
<script type="module">
${js.replace(/<\/script/gi, '<\\/script')}
</script>
</body>
</html>
`;
write(`${TOUR}/index.html`, head);

// ---------------------------------------------------------------- library (catalogues and publications)
// web/library/library.json lists the publications; each one's files sit in web/library/pubs/<id>/
// and are copied as they are to library/<id>/. The page and the home band are rendered from the list.
const LIB = 'web/library';
const lib = read(`${LIB}/library.json`);
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const bi = (o) => `<span lang="en">${esc(o.en)}</span><span lang="vi">${esc(o.vi)}</span>`;
const copyTree = (from, to) => { // file by file, like brand/ (a recursive cp fails on synced folders)
  for (const f of readdirSync(from)) {
    if (f.startsWith('.')) continue;
    const a = join(from, f); const b = join(to, f);
    if (statSync(a).isDirectory()) copyTree(a, b); else { mkdirSync(to, { recursive: true }); copyFileSync(a, b); }
  }
};
const LANG_NAMES = { en: { en: 'English', vi: 'Tiếng Anh' }, vi: { en: 'Vietnamese', vi: 'Tiếng Việt' } };
const KINDS = {
  interactive: { name: { en: 'Interactive catalogue', vi: 'Catalogue tương tác' }, open: { en: 'Open the catalogue', vi: 'Mở catalogue' } },
  pdf: { name: { en: 'PDF', vi: 'PDF' }, open: { en: 'View the PDF', vi: 'Xem PDF' } },
  external: { name: { en: 'External publication', vi: 'Ấn phẩm bên ngoài' }, open: { en: 'Open', vi: 'Mở' } },
};
const ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
const BACK_LINK = '<a class="pv-back" href="../index.html" aria-label="Back to the Porcelanosa Vietnam Library" title="Porcelanosa Vietnam · Library"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4"/></svg><span>Library</span></a>';
const BACK_CSS = `<style>
.pv-back{display:inline-flex;align-items:center;gap:7px;flex:none;min-height:44px;padding:0 14px 0 0;margin-right:2px;border-right:1px solid var(--line,#e5e5e5);color:inherit;font-size:14px;text-decoration:none;white-space:nowrap}
.pv-back svg{width:16px;height:16px;flex:none;transition:transform .3s ease}
.pv-back:hover svg{transform:translateX(-3px)}
.pv-back:hover span{text-decoration:underline;text-underline-offset:3px}
.pv-back:focus-visible{outline:2px solid currentColor;outline-offset:2px}
@media (max-width:520px){.pv-back{padding-right:10px;gap:0}.pv-back span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}
@media (prefers-reduced-motion:reduce){.pv-back svg{transition:none}}
</style>`;
const pubs = lib.publications.map((p) => {
  const kind = KINDS[p.kind];
  if (!kind) throw new Error(`library ${p.id}: unknown kind ${p.kind}`);
  if (!/^[a-z0-9-]+$/.test(p.id)) throw new Error(`library: id must be lower-case words with hyphens (${p.id})`);
  for (const n of [480, 960]) if (!existsSync(`${LIB}/${p.cover.base}-${n}.webp`)) throw new Error(`library ${p.id}: missing cover ${p.cover.base}-${n}.webp`);
  const src = `${LIB}/pubs/${p.id}`;
  let pdfSize = '';
  if (p.kind !== 'external') {
    const main = p.kind === 'interactive' ? p.entry : p.pdf;
    if (!main || !existsSync(`${src}/${main}`)) throw new Error(`library ${p.id}: missing ${src}/${main}`);
    if (p.pdf && !existsSync(`${src}/${p.pdf}`)) throw new Error(`library ${p.id}: missing ${src}/${p.pdf}`);
    if (p.pdf) pdfSize = `${Math.max(1, Math.round(statSync(`${src}/${p.pdf}`).size / 1048576))} MB`;
    copyTree(src, `${OUT}/library/${p.id}`);
    if (p.back) { // way back to the Library from inside a publication (only in the published copy)
      if (p.kind !== 'interactive') throw new Error(`library ${p.id}: back is only for interactive publications`);
      const f = `${OUT}/library/${p.id}/${p.entry}`;
      let page = readFileSync(f, 'utf8');
      if (page.split(p.back.after).length !== 2) throw new Error(`library ${p.id}: back.after must appear exactly once in ${p.entry}`);
      if (!page.includes('</head>')) throw new Error(`library ${p.id}: no </head> in ${p.entry}`);
      page = page.replace(p.back.after, () => `${p.back.after}\n    ${BACK_LINK}`).replace('</head>', () => `${BACK_CSS}\n</head>`);
      writeFileSync(f, page);
    }
  } else if (!/^https:\/\//.test(p.url || '')) throw new Error(`library ${p.id}: external publications need an https url`);
  return { ...p, kind, pdfSize, href: p.kind === 'external' ? p.url : `${p.id}/${p.kind === 'interactive' ? p.entry : p.pdf}` };
});
for (const p of pubs) for (const f of readdirSync(`${LIB}/covers`)) if (f.startsWith(`${p.cover.base.split('/').pop()}-`)) {
  mkdirSync(`${OUT}/library/covers`, { recursive: true });
  copyFileSync(`${LIB}/covers/${f}`, `${OUT}/library/covers/${f}`);
}
const facts = (p) => [p.kind.name, LANG_NAMES[p.language] || { en: p.language, vi: p.language }, ...(p.pages ? [{ en: `${p.pages} pages`, vi: `${p.pages} trang` }] : [])].map(bi).join(' · ');
const cover = (p, pre, sizes) => `<img src="${pre}${p.cover.base}-960.webp" srcset="${pre}${p.cover.base}-480.webp 480w, ${pre}${p.cover.base}-960.webp 960w" sizes="${sizes}" width="${p.cover.width}" height="${p.cover.height}" alt="${esc(`Cover of ${p.title}`)}" loading="lazy">`;
const ext = (p) => (p.kind === KINDS.external ? ' target="_blank" rel="noopener"' : '');
const renderPub = (p, big) => `    <article class="pub" data-reveal>
      <a class="pub-cover" href="${esc(p.href)}"${ext(p)} tabindex="-1" aria-hidden="true">${cover(p, '', big ? '(max-width: 900px) 360px, 34vw' : '(max-width: 600px) 280px, (max-width: 900px) 45vw, 28vw')}</a>
      <div class="pub-body">
        <p class="eyebrow">${esc(p.publisher)} · ${esc(p.year)}</p>
        <h2>${esc(p.title)}</h2>
        <p class="lead">${bi(p.summary)}</p>
        <dl class="spec">
          <div><dt><span lang="en">Format</span><span lang="vi">Định dạng</span></dt><dd>${bi(p.kind.name)}${p.pdfSize && p.kind !== KINDS.pdf ? ' · PDF' : ''}</dd></div>
          <div><dt><span lang="en">Language</span><span lang="vi">Ngôn ngữ</span></dt><dd>${bi(LANG_NAMES[p.language] || { en: p.language, vi: p.language })}</dd></div>
          ${p.pages ? `<div><dt><span lang="en">Pages</span><span lang="vi">Số trang</span></dt><dd>${esc(p.pages)}</dd></div>` : ''}
        </dl>
        <div class="pub-cta">
          <a class="btn btn-sand" href="${esc(p.href)}"${ext(p)}>${bi(p.openLabel || p.kind.open)}${ARROW}</a>
          ${p.pdfSize && p.kind !== KINDS.pdf ? `<a class="btn btn-line" href="${esc(`${p.id}/${p.pdf}`)}" download><span lang="en">Download PDF · ${p.pdfSize}</span><span lang="vi">Tải PDF · ${p.pdfSize}</span></a>` : ''}
        </div>
      </div>
    </article>`;
const featured = pubs.filter((p) => p.featured);
const rest = pubs.filter((p) => !p.featured);
const libHtml = [...featured.map((p) => renderPub(p, true)), ...(rest.length ? [`    <div class="pubs-grid">\n${rest.map((p) => renderPub(p, false)).join('\n')}\n    </div>`] : [])].join('\n');
const homeSrc = readFileSync('web/home/index.html', 'utf8');
const homeCss = homeSrc.match(/<style>([\s\S]*?)<\/style>/)[1].replaceAll('url("brand/', 'url("../brand/');
const ogPub = featured.find((p) => existsSync(`${LIB}/${p.cover.base}-og.jpg`));
write(`${OUT}/library/index.html`, readFileSync(`${LIB}/index.html`, 'utf8')
  .replace('{{HOME_CSS}}', () => homeCss)
  .replace('{{PUBLICATIONS}}', () => libHtml)
  .replace('{{OG_IMAGE}}', ogPub ? `${ogPub.cover.base}-og.jpg` : '../og.jpg'));
// home band: the first featured publication
const hp = featured[0] || pubs[0];
const libFeature = !hp ? '' : `  <section class="band" id="library">
    <div class="wrap lib-band-grid">
      <div data-reveal>
        <p class="eyebrow"><span lang="en">Library</span><span lang="vi">Thư viện</span></p>
        <h2><span lang="en">Catalogues and publications</span><span lang="vi">Catalogue và ấn phẩm</span></h2>
        <p class="lead"><span lang="en">Browse Porcelanosa Grupo catalogues online or download them for your project files.</span><span lang="vi">Xem catalogue của Porcelanosa Grupo trực tuyến hoặc tải về cho hồ sơ dự án của bạn.</span></p>
        <a class="lib-all u u-rest" href="library/index.html"><span lang="en">All publications</span><span lang="vi">Tất cả ấn phẩm</span></a>
      </div>
      <a class="lib-pick" data-reveal style="--d:.12s" href="${esc(hp.kind === KINDS.external ? hp.href : `library/${hp.href}`)}"${ext(hp)}>
        <span class="ph">${cover(hp, 'library/', '(max-width: 900px) 40vw, 20vw')}</span>
        <span class="lib-pick-t"><span class="eyebrow">${esc(hp.publisher)} · ${esc(hp.year)}</span><strong>${esc(hp.title)}</strong><span class="facts">${facts(hp)}</span>
          <span class="btn btn-sand">${bi(hp.openLabel || hp.kind.open)}${ARROW}</span></span>
      </a>
    </div>
  </section>`;

// ---------------------------------------------------------------- news (events, trade fairs, product updates)
// web/news/news.json lists the posts, newest first. Photos sit in web/news/photos/<id>/ (resized to
// -640/-1280/-1920.webp, or whatever sizes exist) and are copied as they are to news/photos/<id>/.
// Each post also has a hand-made cover (web/news/covers/<id>-640.webp, -960.webp, -og.jpg — same idea as
// a library cover) used for its thumbnail everywhere and for its Open Graph image. The listing, each
// post's own page and the home band (always the 3 most recent — no manual picking, unlike Library) are
// rendered from the list.
const NEWS = 'web/news';
const news = read(`${NEWS}/news.json`);
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dateEn = (d) => { const [y, m, day] = d.split('-').map(Number); return `${day} ${MONTHS_EN[m - 1]} ${y}`; };
const dateVi = (d) => { const [y, m, day] = d.split('-').map(Number); return `Ngày ${day} tháng ${m} năm ${y}`; };
const posts = news.posts.map((p) => {
  if (!/^[a-z0-9-]+$/.test(p.id)) throw new Error(`news: id must be lower-case words with hyphens (${p.id})`);
  for (const n of [640, 960]) if (!existsSync(`${NEWS}/covers/${p.id}-${n}.webp`)) throw new Error(`news ${p.id}: missing cover ${p.id}-${n}.webp`);
  if (!existsSync(`${NEWS}/covers/${p.id}-og.jpg`)) throw new Error(`news ${p.id}: missing cover ${p.id}-og.jpg`);
  if (!(p.cover >= 0 && p.cover < p.photos.length)) throw new Error(`news ${p.id}: cover index out of range`);
  for (const photo of p.photos) for (const n of photo.sizes) if (!existsSync(`${NEWS}/${photo.base}-${n}.webp`)) throw new Error(`news ${p.id}: missing ${photo.base}-${n}.webp`);
  return { ...p, href: `${p.id}/index.html` };
});
if (existsSync(`${NEWS}/photos`)) copyTree(`${NEWS}/photos`, `${OUT}/news/photos`);
copyTree(`${NEWS}/covers`, `${OUT}/news/covers`);

const newsCover = (p, pre, sizes) => `<img src="${pre}covers/${p.id}-960.webp" srcset="${pre}covers/${p.id}-640.webp 640w, ${pre}covers/${p.id}-960.webp 960w" sizes="${sizes}" width="960" height="504" alt="${esc(p.title.en)}" loading="lazy">`;
const photoSrc = (photo, pre, n) => `${pre}${photo.base}-${n}.webp`;
const renderGalleryPhoto = (photo, pre) => {
  const maxN = Math.max(...photo.sizes);
  const thumbN = photo.sizes.includes(640) ? 640 : photo.sizes[0];
  const srcset = photo.sizes.map((n) => `${photoSrc(photo, pre, n)} ${n}w`).join(', ');
  return `      <button type="button" class="post-photo" data-full="${esc(photoSrc(photo, pre, maxN))}" data-caption-en="${esc(photo.alt.en)}" data-caption-vi="${esc(photo.alt.vi)}">
        <img src="${esc(photoSrc(photo, pre, thumbN))}" srcset="${esc(srcset)}" sizes="(max-width: 600px) 46vw, (max-width: 900px) 30vw, 16vw" width="${photo.width}" height="${photo.height}" alt="${esc(photo.alt.en)}" loading="lazy">
      </button>`;
};
// post header "stack": a small, restrained set of overlapping prints beside the title (max 4, fixed presets)
const STACK_TRANSFORMS = [
  { r: -5, x: 0, y: 12 },
  { r: 4, x: 40, y: -14 },
  { r: -3, x: 78, y: 19 },
  { r: 6, x: -26, y: -7 },
];
const renderStackPhoto = (photo, pre, idx) => {
  const t = STACK_TRANSFORMS[idx % STACK_TRANSFORMS.length];
  const thumbN = photo.sizes.includes(640) ? 640 : photo.sizes[0];
  return `      <button type="button" class="post-stack-ph" data-stack-idx="${idx}" aria-label="${esc(photo.alt.en)}" style="--r:${t.r}deg; --x:${t.x}px; --y:${t.y}px; z-index:${idx + 1}">
        <img src="${esc(photoSrc(photo, pre, thumbN))}" alt="" loading="lazy">
      </button>`;
};
const renderNewsItem = (p) => `    <a class="news-item" data-reveal href="${esc(p.href)}">
      <span class="ph">${newsCover(p, '', '(max-width: 900px) 100vw, 40vw')}</span>
      <span class="news-item-text">
        <p class="eyebrow">${bi(p.category)} · <time datetime="${p.date}"><span lang="en">${esc(dateEn(p.date))}</span><span lang="vi">${esc(dateVi(p.date))}</span></time></p>
        <h2>${bi(p.title)}</h2>
        <p class="lead">${bi(p.summary)}</p>
        <span class="read-more"><span lang="en">Read more</span><span lang="vi">Đọc thêm</span>${ARROW}</span>
      </span>
    </a>`;

for (const p of posts) {
  const homeCss2 = homeSrc.match(/<style>([\s\S]*?)<\/style>/)[1].replaceAll('url("brand/', 'url("../../brand/');
  const coverPhoto = p.photos[p.cover];
  const bodyHtml = p.body.en.map((_, idx) => `      <p><span lang="en">${esc(p.body.en[idx])}</span><span lang="vi">${esc(p.body.vi[idx])}</span></p>`).join('\n');
  const photosHtml = p.photos.map((photo) => renderGalleryPhoto(photo, '../')).join('\n');
  const stackHtml = p.photos.slice(0, 4).map((photo, idx) => renderStackPhoto(photo, '../', idx)).join('\n');
  const locationHtml = p.location ? ` · <span class="post-loc">${bi(p.location)}</span>` : '';
  const page = readFileSync(`${NEWS}/post.html`, 'utf8')
    .replaceAll('{{HOME_CSS}}', () => homeCss2)
    .replaceAll('{{OG_TITLE}}', () => esc(p.title.en))
    .replaceAll('{{OG_DESC}}', () => esc(p.summary.en))
    .replaceAll('{{CANONICAL}}', () => `${SITE}/news/${p.id}/`)
    .replaceAll('{{OG_IMAGE}}', () => `${SITE}/news/covers/${p.id}-og.jpg`)
    .replaceAll('{{CATEGORY}}', () => bi(p.category))
    .replaceAll('{{DATE_ISO}}', () => p.date)
    .replaceAll('{{DATE_EN}}', () => esc(dateEn(p.date)))
    .replaceAll('{{DATE_VI}}', () => esc(dateVi(p.date)))
    .replaceAll('{{LOCATION}}', () => locationHtml)
    .replaceAll('{{TITLE}}', () => bi(p.title))
    .replaceAll('{{SUMMARY}}', () => bi(p.summary))
    .replaceAll('{{COVER_SRC}}', () => `../covers/${p.id}-960.webp`)
    .replaceAll('{{COVER_SRCSET}}', () => `../covers/${p.id}-640.webp 640w, ../covers/${p.id}-960.webp 960w`)
    .replaceAll('{{COVER_W}}', () => '960')
    .replaceAll('{{COVER_H}}', () => '504')
    .replaceAll('{{COVER_ALT}}', () => esc(coverPhoto.alt.en))
    .replaceAll('{{BODY}}', () => bodyHtml)
    .replaceAll('{{PHOTOS}}', () => photosHtml)
    .replaceAll('{{STACK}}', () => stackHtml);
  write(`${OUT}/news/${p.id}/index.html`, page);
}
write(`${OUT}/news/index.html`, readFileSync(`${NEWS}/index.html`, 'utf8')
  .replaceAll('{{HOME_CSS}}', () => homeCss)
  .replaceAll('{{POSTS}}', () => posts.map((p) => renderNewsItem(p)).join('\n'))
  .replaceAll('{{OG_IMAGE}}', () => (posts[0] ? `covers/${posts[0].id}-og.jpg` : '../og.jpg')));

const latestNews = posts.slice(0, 3);
const newsFeature = !latestNews.length ? '' : `  <section class="band" id="news">
    <div class="wrap">
      <div class="news-band-head" data-reveal>
        <div>
          <p class="eyebrow"><span lang="en">News</span><span lang="vi">Tin tức</span></p>
          <h2><span lang="en">Latest news</span><span lang="vi">Tin tức mới nhất</span></h2>
        </div>
        <a class="news-all u u-rest" href="news/index.html"><span lang="en">All news</span><span lang="vi">Tất cả tin tức</span></a>
      </div>
      <div class="news-cards">
${latestNews.map((p, idx) => `        <a class="news-card" data-reveal style="--d:${(idx * 0.09).toFixed(2)}s" href="news/${esc(p.href)}">
          <span class="ph">${newsCover(p, 'news/', '(max-width: 900px) 100vw, 30vw')}</span>
          <p class="eyebrow">${bi(p.category)} · <time datetime="${p.date}"><span lang="en">${esc(dateEn(p.date))}</span><span lang="vi">${esc(dateVi(p.date))}</span></time></p>
          <strong>${bi(p.title)}</strong>
        </a>`).join('\n')}
      </div>
    </div>
  </section>`;

// ---------------------------------------------------------------- home page, brand, SEO files
mkdirSync(`${OUT}/brand`, { recursive: true });
for (const f of readdirSync('web/brand')) if (!f.startsWith('.')) copyFileSync(`web/brand/${f}`, `${OUT}/brand/${f}`); // file by file: a recursive cp fails on synced folders
write(`${OUT}/index.html`, homeSrc
  .replaceAll('{{VIEWS}}', String(outProject.scenes.length))
  .replaceAll('{{PRODUCTS}}', String(outCatalog.materials.length + outCatalog.products.length))
  .replace('{{LIBRARY_FEATURE}}', () => libFeature)
  .replace('{{NEWS_FEATURE}}', () => newsFeature));
if (existsSync('web/home/og.jpg')) cpSync('web/home/og.jpg', `${OUT}/og.jpg`);
cpSync('web/home/tour-og.jpg', `${TOUR}/og.jpg`);
write(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
const today = new Date().toISOString().slice(0, 10);
write(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}/</loc><lastmod>${today}</lastmod></url>
  <url><loc>${SITE}/${TOUR_PATH}/</loc><lastmod>${today}</lastmod></url>
  <url><loc>${SITE}/library/</loc><lastmod>${today}</lastmod></url>
${pubs.filter((p) => p.kind === KINDS.interactive).map((p) => `  <url><loc>${SITE}/library/${p.id}/</loc><lastmod>${today}</lastmod></url>`).join('\n')}
  <url><loc>${SITE}/news/</loc><lastmod>${today}</lastmod></url>
${posts.map((p) => `  <url><loc>${SITE}/news/${p.id}/</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);

// ---------------------------------------------------------------- privacy check
const FORBIDDEN = [/A11[.\-_ ]?1?2A?/i, /a1112a/i, /\bAndy\b/i, /AA Decor/i, /Thanh Long/i, /\bID-[0-9]{3}/, /\.pdf\b/i, /BAN VE/i,
  /Specification 25/i, /\bpricing\b/i, /unitPrice/i, /\bDEMO copy/i, /project team/i, /contractor/i, /show.?apartment/i, /\{\{[A-Z_]+\}\}/];
// library publications are published documents: a .pdf there is expected, a price list or internal file is not
const PDF_RULE = FORBIDDEN.find((re) => re.source === '\\.pdf\\b');
const LIB_FORBIDDEN = [/price.?list/i, /pricelist/i, /unit.?price/i, /b[aả]ng gi[aá]/i, /confidential/i, /internal use/i];
const textFiles = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : /\.(html|json|txt|xml|css)$/.test(f) && textFiles.push(p); } };
walk(OUT);
const hits = [];
for (const f of textFiles) {
  let s = readFileSync(f, 'utf8');
  s = s.replace(/<script type="module">[\s\S]*?<\/script>/, ''); // the app code itself is not data
  const inLib = f.startsWith(`${OUT}/library/`);
  for (const re of FORBIDDEN) { if (inLib && re === PDF_RULE) continue; const m = s.match(re); if (m) hits.push(`${f}: ${m[0]}`); }
  if (inLib) for (const re of LIB_FORBIDDEN) { const m = s.match(re); if (m) hits.push(`${f}: ${m[0]}`); }
}
const libWalk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) libWalk(p); else for (const re of LIB_FORBIDDEN) if (re.test(f)) hits.push(`${p}: file name`); } };
if (existsSync(`${OUT}/library`)) libWalk(`${OUT}/library`);
if (hits.length) { console.error('Internal data found in the public build:\n' + hits.join('\n')); process.exit(1); }

// Normalise permissions (dirs 755, files 644): sources synced from other folders can be 600 and, copied as they
// are by rsync, nginx on the server could no longer read them. macOS openrsync has no --chmod (docs/DEPLOY.md).
const normalisePerms = (d) => { chmodSync(d, 0o755); for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) normalisePerms(p); else chmodSync(p, 0o644); } };
normalisePerms(OUT);

let size = 0; let files = 0;
const count = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) count(p); else { size += statSync(p).size; files += 1; } } };
count(OUT);
console.log(`web/site: ${files} files, ${(size / 1048576).toFixed(1)} MB · tour: ${outProject.scenes.length} views, ${hotspots.length} points, ${outCatalog.materials.length + outCatalog.products.length} products · library: ${pubs.length} publication(s) · news: ${posts.length} post(s)`);
