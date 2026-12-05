// Imports tourstudio/galleria.tourstudio.json into Tour Studio.
// Run in the browser console of projects.porcelanosavietnam.com while
// signed in, on the projects list (no project open), then reload the page:
//
//   await galleriaImport(<contents of galleria.tourstudio.json>, { projectId: 'the-galleria-residences-a11-12a' })
//
// Safe to run again after any change in this app (this app is the source):
// - photos are matched by their "NN " prefix and get title, zone and order;
// - materials are found by product code (Código) or created from Product Finder
//   with their image; "Info adicional" is only rewritten on materials this import
//   created (source.createdBy), other library materials are left as they are;
// - a material whose code was corrected here (previousCodes) is refreshed from
//   Product Finder in place, keeping its MAT id and quotation line;
// - this project's hotspots are replaced; other projects are not touched;
// - quotation quantities are set, prices already entered are kept.
async function galleriaImport(data, { projectId, dryRun = false } = {}) {
  const H = { 'Content-Type': 'application/json', 'X-Lang': 'es' };
  const api = async (url, opts = {}) => {
    const r = await fetch(url, opts);
    const j = await r.json();
    if (!j.ok) throw new Error(`${url}: ${j.error}`);
    return j;
  };
  const post = (url, body) => api(url, { method: 'POST', headers: H, body: JSON.stringify(body) });
  const { materialFromProduct } = await import('/js/pf.js');
  const report = { createdMaterials: [], linkedMaterials: [], warnings: [] };

  // 1. Project and uploaded photos
  const p = await api(`api/projects/${encodeURIComponent(projectId)}`);
  const proj = p.project;
  const byKey = {};
  for (const f of p.files || []) { const m = /^(\d{2}) /.exec(f); if (m) byKey[m[1]] = f; }
  const missing = data.photos.filter((ph) => !byKey[ph.key]).map((ph) => ph.file);
  if (missing.length) return { error: 'Photos not uploaded yet', missing };

  // 2. Shared material library
  const lib = (await api('api/library')).library.materials;
  const nextId = () => {
    const max = lib.reduce((mx, x) => { const r = /^MAT-(\d+)$/.exec(x.id); return r ? Math.max(mx, +r[1]) : mx; }, 0);
    return `MAT-${String(max + 1).padStart(3, '0')}`;
  };
  const ORIGIN = 'galleria-tour-import';
  const ours = (rec, m) => rec.source?.createdBy === ORIGIN || (data.ownedIds || []).includes(rec.id) || rec.info?.startsWith(m.key + ' ');
  const code = (x) => String(x.properties?.['Código'] || '').trim();
  const matId = {};
  for (const m of data.materials) {
    let rec = lib.find((x) => code(x) === m.code);
    // code corrected in this app: refresh the material this import created under the old code
    const old = !rec && m.previousCodes?.length && lib.find((x) => m.previousCodes.includes(code(x)) && ours(x, m));
    if (old) {
      const pr = (await api(`api/pf/product?code=${encodeURIComponent(m.code)}`)).product;
      const fresh = { id: old.id, ...materialFromProduct(pr), info: m.info };
      fresh.source = { ...(fresh.source || {}), createdBy: ORIGIN };
      if (!dryRun && pr.image) {
        try {
          const img = await post('api/images/fetch', { key: m.code, image: pr.image });
          Object.assign(fresh, { image: img.path, imageSource: 'productfinder', imageUpdatedAt: new Date().toISOString() });
        } catch (e) { report.warnings.push(`${m.key} image: ${e.message}`); }
      }
      Object.keys(old).forEach((k) => delete old[k]);
      Object.assign(old, fresh);
      (report.updatedMaterials ||= []).push(`${old.id} ${m.key}: ${m.previousCodes.join('/')} → ${m.code} ${old.name}`);
      matId[m.key] = old.id;
      continue;
    }
    if (rec) {
      if (!rec.info || ours(rec, m)) {
        rec.info = m.info;
        if (rec.source?.createdBy !== ORIGIN) rec.source = { ...(rec.source || {}), createdBy: ORIGIN };
      }
      report.linkedMaterials.push(`${rec.id} ${m.key}`);
    } else {
      let pr = null;
      try { pr = (await api(`api/pf/product?code=${encodeURIComponent(m.code)}`)).product; }
      catch (e) {
        if (!m.fallback) throw e;
        report.warnings.push(`${m.key}: not in Product Finder, created from the specification`);
      }
      rec = pr
        ? { id: nextId(), ...materialFromProduct(pr), info: m.info }
        : { id: nextId(), name: m.fallback.name, description: m.fallback.description || '', info: m.info, properties: { 'Código': m.code }, source: { provider: 'Specification' } };
      rec.source = { ...(rec.source || {}), createdBy: ORIGIN };
      pr = pr || {};
      if (!dryRun && pr.image) {
        try {
          const img = await post('api/images/fetch', { key: m.code, image: pr.image });
          Object.assign(rec, { image: img.path, imageSource: 'productfinder', imageUpdatedAt: new Date().toISOString() });
        } catch (e) { report.warnings.push(`${m.key} image: ${e.message}`); }
      }
      lib.push(rec);
      report.createdMaterials.push(`${rec.id} ${m.key} ${rec.name}`);
    }
    matId[m.key] = rec.id;
  }

  // 3. Photos, hotspots and quotation quantities
  const photos = (proj.photos || []).map((ph) => ({ ...ph }));
  for (const d of data.photos) {
    const file = byKey[d.key];
    let ph = photos.find((x) => x.file === file);
    if (!ph) { ph = { id: file, file }; photos.push(ph); }
    Object.assign(ph, { title: d.title, zone: d.zone, order: d.order, notes: d.notes });
  }
  let nH = 0, nN = 0;
  const hotspots = data.hotspots.map((h) => (h.type === 'nav'
    ? { id: `NAV-${String(++nN).padStart(3, '0')}`, type: 'nav', photoId: byKey[h.photo], x: h.x, y: h.y, targetPhotoId: byKey[h.target], label: h.label, notes: '' }
    : { id: `HS-${String(++nH).padStart(3, '0')}`, type: 'material', photoId: byKey[h.photo], x: h.x, y: h.y, materialId: matId[h.material], notes: h.notes || '' }));
  const quotation = proj.quotation || {};
  const lines = { ...(quotation.lines || {}) };
  for (const m of data.materials) {
    const id = matId[m.key];
    lines[id] = { qty: m.qty, unit: m.unit, unitPrice: lines[id]?.unitPrice ?? null };
  }
  const body = {
    ...proj,
    project: { ...(proj.project || {}), name: data.project.name, description: data.project.description },
    photos, hotspots, quotation: { ...quotation, lines },
  };
  report.summary = `${photos.length} photos, ${hotspots.length} hotspots (${nH} material, ${nN} navigation), ${data.materials.length} materials`;
  if (dryRun) return { dryRun: true, ...report };

  await post('api/library', { materials: lib, deletedIds: [] });
  await post(`api/projects/${encodeURIComponent(projectId)}`, body);
  return report;
}
