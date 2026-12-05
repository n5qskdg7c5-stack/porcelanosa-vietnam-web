# Galleria A11.12A — Interactive Material Experience

Prototype covering nine spaces: Dry Kitchen, Dining, Living Area, Corridor, Master Bedroom, Master Bathroom, Common Bathroom, Bedroom and En-suite Bathroom (35 views, 49 public products). The repo also holds the public website (home, Library, News) that wraps the tour: see `docs/DEPLOY.md`, §11 and §12.

Project folder: `Marketing/Web/` (código y datos de la web). Las fotos originales del apartamento NO forman parte de este repo: siguen en `The GalleriaApartment/` (`Living & Kitchen/`, `Master bedroom/`, `Master Bathroom/`, `Common bathroom/`, `bedroom/`, Excel de especificación).

## 1. Source analysis (what the files allow)

| Source | Content | Use in the tour |
|---|---|---|
| `260305_A11.22_BAN VE UPDATE.pdf` | 36 construction sheets by AA Decor, 05-03-2026 | Layout (ID-101), floor / wall finishes (ID-103, ID-105), ceiling (ID-104), feature walls (ID-301/301a/302/303), kitchen door (ID-402), furniture (ID-700, ID-711, ID-712) |
| 58 photos Living & Kitchen (Nikon Z7 II, Sep–Oct 2026) | Conventional photos, no panoramas | 14 scenes (kitchen, dining, living, corridor), 8 close-ups |
| 10 photos Master bedroom | Conventional photos | 5 scenes (MDT_7000 2, 7080, 7097, 7010, 7099), 3 close-ups (7097, 7147, 7154); MDT_7000 is a duplicate of MDT_7000 2 |
| 30 photos Master Bathroom | Conventional photos | 7 scenes (MDT_7216, 6884, 7191, 6939, 6857, 6840, 7211), 5 product close-ups |
| 32 photos bedroom (added 04-12-2026) | Conventional photos: Bedroom 1 and its en-suite (Bathroom 1) | 6 scenes (MDT_7233, 7279, 7261 bedroom; 7316, 7338, 7350 en-suite), 4 close-ups (7284 Deco Treccia, 7295 Treccia, 7342 Sphere Copper, 7331 basin); 7281–7299 are further wall-texture close-ups, 7263/7271/7275/7276/7278 and 7317–7341 repeat framings |
| 13 photos Common bathroom (added 04-12-2026) | Conventional photos, all portrait | 3 scenes (MDT_7358, 7376, 7378), 3 close-ups (7510 basin and mixer, 7530 Gravity mosaic, 7521 Deco Taranto relief); 7371/7372/7373 repeat the shower framing of 7376; 7514/7515/7523 and 7724 unused |
| `251103 … Specification Porcelanosa and Butech copy.xlsx` | Sheets TILES, NOKEN, BUTECH with codes, product lines, sizes, finishes, links, grouts, quantities and prices | Commercial names, product codes, URLs and manufacturer images for the materials in the rooms of the tour; prices stored as internal data only |

Photos used as scenes:

| Scene | File | Space | Camera (approx.) |
|---|---|---|---|
| k01 | Galleria-1977 | Dry Kitchen | Dining side, facing the island (east) |
| k02 | Galleria-1928 | Dry Kitchen | Living room, facing south to kitchen |
| k03 | MDT_6651 | Dry Kitchen | End of island, facing dining wall |
| k04 | MDT_6487 | Dry Kitchen | Island worktop detail |
| d01 | MDT_6657 | Dining | From the island, facing the Navona Texture wall (west) |
| d02 | Galleria-1703 | Dining | Evening, north-east of the table, facing south-west |
| d03 | MDT_6643 | Dining | East of the table, facing the wine cabinet corner (south-west) |
| l01 | Galleria-1908-2 | Living Area | TV wall side, facing the sofa wall |
| l02 | MDT_7390 | Living Area | Sofa corner, facing façade and TV wall |
| l03 | MDT_6264 | Living Area | Sofa, facing TV wall, kitchen beyond |
| l04 | Galleria-2053 | Living Area | Dusk, facing the façade |
| c01 | MDT_6277 | Corridor | Living-room end, facing east down the corridor |
| c02 | MDT_7438 | Corridor | Further back in the living room, same direction |
| c03 | MDT_7447 | Corridor | Inside the corridor, facing west to the living room |
| m01 | MDT_7000 2 | Master Bedroom | Door (south-west), facing the corner glazing |
| m02 | MDT_7080 | Master Bedroom | Bed side, facing north towards the bridge |
| m03 | MDT_7097 | Master Bedroom | Window side, facing the bed head wall (south) |
| m04 | MDT_7010 | Master Bedroom | North glazing, facing east |
| m05 | MDT_7099 | Master Bedroom | East side, facing the Krion Arco wall (west) |
| b01 | MDT_7216 | Master Bathroom | Door, facing north to the bath and the river |
| b02 | MDT_6884 | Master Bathroom | WC and bath |
| b03 | MDT_7191 | Master Bathroom | Freestanding bath, facing west |
| b04 | MDT_6939 | Master Bathroom | Walk-in shower, facing east |
| b05 | MDT_6857 | Master Bathroom | Vanity (TL-23 cladding, Cross basin mixer) |
| b06 | MDT_6840 | Master Bathroom | WC wall, facing west |
| b07 | MDT_7211 | Master Bathroom | Bath and river view, facing north-west |
| cb01 | MDT_7358 | Common Bathroom | Hall outside the door (east), facing west to WC and vanity |
| cb02 | MDT_7376 | Common Bathroom | North of the shower, facing south to the Gravity mosaic |
| cb03 | MDT_7378 | Common Bathroom | Inside the shower, facing the column on the west wall |
| bd01 | MDT_7233 | Bedroom | West side of the bed, facing east to the window |
| bd02 | MDT_7279 | Bedroom | Window side, facing west to the wardrobes and the en-suite door |
| bd03 | MDT_7261 | Bedroom | Beside the bed head, Deco Treccia wall and bedside lamp |
| eb01 | MDT_7316 | En-suite Bathroom | Wardrobe passage, facing west through the door to the vanity |
| eb02 | MDT_7338 | En-suite Bathroom | South end, facing north to the shower |
| eb03 | MDT_7350 | En-suite Bathroom | Shower end, facing south to the WC |

Positions and directions were deduced by matching the photos to ID-101 (TV wall TL-03 on the
east side of the living room, TL-06 wall on the west, glazing to the balcony on the north,
island 2800 × 850 mm running north–south). They are flagged `confirmation: approximate`.

Dining close-ups used in the sheets: MDT_6658 (linear pendant), MDT_6659 (dining table and chair), MDT_6686 (TL-06).
Unused photo groups: Galleria-1956 (same framing as Galleria-1703), soft-furnishing details (MDT_6699–6740, MDT_7360–7364,
MDT_7434/7442/7444), white textured close-ups MDT_7718/7719/7721 (material not identified).

## 2. Tour type chosen

Options considered:

1. **Connected photo viewpoints (chosen).** Each photo is a viewpoint placed on the plan;
   hotspots sit on the real image; navigation hotspots link views that face each other.
   Works with the photos as they are and never shows anything the camera did not see.
2. 360° panorama tour (Pannellum / Marzipano). Not possible: no equirectangular captures.
3. Pseudo-3D / partial reconstruction (photogrammetry, Gaussian splats). Needs dozens of
   overlapping shots per room; the set is editorial photography, so the result would invent
   geometry.

## 3. Technology

| Option | Pros | Cons |
|---|---|---|
| **Vanilla ES modules + JSON (chosen)** | No build needed, runs on any static host, small (≈90 KB inline), easy to hand over | No component framework; larger teams may prefer React |
| React + Vite + TypeScript | Typed models, ecosystem, good for a full CMS | Build pipeline required, more code for an MVP |
| Pannellum / Marzipano viewer | Mature 360° viewers | Built for panoramas; no value with flat photos |

Migration path: the data layer (`services/repository.js`) and model are framework-neutral;
components can be ported one by one to React without touching the data.

## 4. Structure

```
index.html                 dev entry (loads src/ as modules)
dist/index.html            single-file build (tools/build.mjs)
data/
  project.json             project, floors, spaces, scenes, hotspots, guided tours, roadmap
  catalog.json             materials, products, organisations, documents
  i18n/en.json, es.json    UI strings
assets/
  scenes/<id>-{640,1280,2400}.webp   responsive scene images
  details/<id>-{480,1200}.webp       material close-ups
  docs/id-*.webp                     drawing sheets (from the PDF)
  plan/layout.webp                   plan base (ID-101)
src/
  main.js                  bootstrap, routing, app API
  core/                    dom, store, router, i18n, analytics, storage
  services/                repository (data access), favorites
  components/              tour, map, sheet, collections (library/selection/compare),
                           guided, landing, editor
  styles/main.css
tools/build.mjs            bundles src + css into dist/index.html
```

## 5. Data model

```
Project ─┬─ Floor ── plan
         ├─ Space (status: active | context)  ── planPolygon (normalised)
         │    └─ Scene ── image {base, sizes, width, height}, focal, viewpoint {x, y, direction, confidence}
         │         └─ Hotspot {id, sceneId, type, x, y, label, target {kind, id}, visible}
         ├─ GuidedTour ── steps {sceneId, hotspotId?, text (DEMO)}
         └─ roadmap

Catalog ─┬─ Material {id, code, name, category, material, manufacturerId, dimensions, …,
         │             documentIds, verification {status, source, note}, visibility}
         ├─ Product  {…, materialIds, alternativeIds, …}
         ├─ Organization
         └─ Document {sheet, file | null, visibility}
```

* Hotspots reference materials/products by id; a record exists once and appears in
  any number of scenes and spaces ("Where is it used?" is computed from hotspots and from
  `product.materialIds`).
* Coordinates are normalised 0–1 relative to the full image. The stage computes the
  cover/contain transform and places the hotspot layer on the same box, so positions hold
  on any screen; on narrow screens the photo can be dragged.
* `verification.status`: confirmed (stated in drawings), partial, observed, pending, demo.
  DEMO records carry `status: demo` and `listed: false`.
* `visibility`: public | owner. The repository filters by audience; owner mode only needs a
  login and `createRepository({ audience: 'owner' })`.

### Digital-twin extension (no schema break)

Add optional blocks to Material/Product:

```json
"installed": { "date": "2026-05-12", "location": "Living Area / Decorative Wall 01", "installer": "org-…" },
"warranty": { "until": "2031-05-12", "documentId": "doc-…", "visibility": "owner" },
"maintenance": [{ "task": "Clean with neutral pH detergent", "interval": "weekly" }],
"spares": [{ "reference": "…", "supplierId": "org-…" }],
"supplierId": "org-…"
```

Annotations: a separate `annotations` collection `{ id, target: { sceneId, hotspotId | x,y }, author, text, createdAt, visibility }`.

Visual options: `scene.variants: [{ id, label, image, replaces: { materialId } }]` (needs renders
from the same camera). Before / after: `scene.before: { image }` (needs pre-works photos from
the same position).

## 6. Routing / deep links

Hash routes (safe on any host): `#dry-kitchen`, `#dry-kitchen-view-02`, `#living-area-view-01`,
`#material-mat-tl07`, `#product-prd-dining-table`, `#library`, `#selection`, `#compare`,
`#guided-3`, `#editor`. `router.toPath()` gives the server form
(`/tour/dry-kitchen/view-02`, `/material/mat-tl07`) for a later history-mode router.

## 7. Analytics events

`space_viewed, scene_viewed, hotspot_clicked, material_viewed, product_viewed,
favourite_added, favourite_removed, external_link_clicked, document_opened,
guided_tour_started, guided_tour_step, compare_opened, map_opened, library_filtered,
link_copied`. Register a provider with `registerProvider({ send(evt) { … } })`.

## 8. Roadmap

| Available now | Requires additional assets | Future functionality |
|---|---|---|
| 35 viewpoints in 9 spaces, plan with viewpoints, hotspots with layers, Discover / Clean view, Materials mode, sheets, library + filters, Where is it used, My selection (browser), Compare, deep links, guided tour (DEMO copy), editor with JSON export, EN/ES UI | Visual options (renders from the same camera), Before / after (pre-works photos), 360° (panoramic captures), manufacturer sheets and URLs | Owner mode (auth), annotations, synced selections, remaining rooms |

## 9. Specification mapping (rooms in the tour)

| Code | Product | Line | Where in the tour |
|---|---|---|---|
| TL-03 | Nuit, polished, 1200 × 2700 × 6 | XLIGHT | TV feature wall |
| TL-04A | Liem Dark Nature, 1600 × 3200 × 6 | XTONE | Kitchen backsplash |
| TL-04B | Liem Dark Nature, 1600 × 3200 × 12 | XTONE | Island worktop |
| TL-05 | Liem Dark Polished, 12 mm | XTONE | Dining and coffee table tops |
| TL-06 | Navona Texture, 1600 × 3200 × 6 | XTONE | Long living / dining wall, TV base |
| TL-07 | Calacatta Antico Polished, 1600 × 3200 × 6 | XTONE | Living, dining and kitchen floor |
| TL-23 | Vendome Nature, 1200 × 2700 × 6 | XLIGHT | Master bed head wall (ID-304) |
| WD-01 | Forest Herringbone Nude, 127 × 635 × 15 | L'Antic Colonial | Master bedroom floor (ID-103) |
| WC-01 | Krion Arco White Sand, 1185 × 3290 | KRION | Master bedroom side wall (location confirmed by the project team) |
| WP-01 | Skins Empyreal Fizzy Marfil | L'Antic Colonial | Corridor walls (confirmed by the project team) |
| WP-02 | Skins Fabrics Fumes Pearl | L'Antic Colonial | In the library, no point in the photos |
| 100285068 | Pro-Part Cast Iron 7 mm | Butech | TV wall edge profile |
| 100284536 | Round Inox sink mixer | Noken | Kitchen tap |
| TL-12 | Calacatta Antico Nature, 1600 × 3200 × 6 (pieces 02/03/04: 100347293/94/95) | XTONE | Master bathroom floor (ID-607) |
| TL-13 | Calacatta Antico Polished, 1600 × 3200 × 6 (set 100347287/88/89) | XTONE | Shower and vanity walls, tile shelves (ID-608) |
| TL-14 | Calacatta Antico Striped, 1600 × 3200 × 6 (set 100370350/51/52) | XTONE | Bath and WC walls (ID-608) |
| TL-23 | Vendome Nature (as above) | XLIGHT | Also the vanity cladding (ID-610) |
| 100148595 | Tile-in linear drain kit with frame, 80 × 9.3 cm | Butech | Walk-in shower |
| 100379592 | Lignage N Cross 3-hole wall-mounted basin mixer (+ clicker waste 100299400, bottle trap 100201538) | Noken | Vanity (code confirmed by the project team; the specification lists 100379596) |
| 100311367 | Cross floor-mounted bath shower mixer | Noken | Bath |
| 100311341 | Oval freestanding bathtub 150 × 75 (+ trap 100304809) | Noken | Bath |
| 100308056 | Rondo ceiling rain shower | Noken | Shower |
| 100327526 | Thermostatic control (+ 100238318, 100238407) | Noken | Shower |
| 100330776 | Minimal hand shower (+ 100299391, 100299357, 100299356) | Noken | Shower |
| 100304821 | Square sanitary shower (+ 100357087) | Noken | WC |
| 100311255 | Lounge N rimless wall-hung pan (+ seat 100283412, cistern 100159557) | Noken | WC |
| 100274895 | Tono double flush button | Noken | WC |
| 100299344 | Roll holder with cover | Noken | WC |
| 100299338 | Robe hook | Noken | In the library, not identified in the photos |

Collections, colours and product pages of the Noken and Butech items come from Product Finder (international market), consulted 15-11-2026.

Prices from the specification are stored under `pricing` with `visibility: owner` and are never rendered in public mode.

### Common Bathroom (specification: "Bathroom 2")

Identified as Bathroom 2 of the specification: exposed Lounge shower column, built stone basin (no ceramic
basin specified) and Gravity mosaic only appear in the Bathroom 2 rows; Bathroom 1 has a concealed shower,
a Slender basin and the Sphere Copper mosaic. Plan position: room south of the corridor, door on its east wall.
Codes checked in Product Finder (international) on 04-12-2026.

| Code | Item | Brand | Where |
|---|---|---|---|
| TL-19 100371049 | Taranto Bianco Antislip 596 × 1200 × 8.5 mm | Porcelanosa | Floor and shower floor |
| TL-20 100371218 | Taranto Bianco 596 × 1500 × 10.5 mm, matt | Porcelanosa | Walls |
| TL-21 100371166 | Deco Taranto Bianco 596 × 1500 × 12.5 mm, relief | Porcelanosa | Shower wall with the column |
| TL-22 100245672 | Gravity Aluminium Trace Copper | L'Antic Colonial | Shower back wall |
| TL-06 | Navona Texture | XTONE | Countertop basin |
| 100358285 | Lounge Fluid basin mixer (+ clicker waste 100291447, bottle trap 100201538) | Noken | Basin |
| 100343448 | Lounge thermostatic shower column, brushed titanium | Noken | Shower |
| 100274942 | Tono double flush button, brushed titanium | Noken | WC wall |
| 100340443 | Hotels roll holder without cover, brushed titanium | Noken | WC wall |
| 100311255 (+100159557, 100283412) | Lounge N rimless wall-hung WC | Noken | WC (same as master bathroom) |
| 100148593 | Tile-in linear drain kit with frame, 59.6 cm | Butech | Shower |

### Bedroom ("Bedroom 1") and En-suite Bathroom ("Bathroom 1")

The `bedroom/` folder holds Bedroom 1 and its en-suite. The bathroom matches the Bathroom 1 rows: Slender
countertop basin, concealed Oxo thermostatic shower with Oxo Cascada head and Minimal hand shower, Sphere Copper
mosaic, Smart Line Glass flush button. The leaf pattern behind the bed is Deco Treccia Natural (ceramic), not
wallpaper. Codes checked in Product Finder (international) on 04-12-2026; the matt black finish of the Noken
items is read from the specification images and the photos.

| Code | Item | Brand | Where |
|---|---|---|---|
| TL-11 100240770 | Nobu Arce 193 × 1800 × 11.5 mm | Porcelanosa | Bedroom floor |
| TL-25 100314015 | Treccia Natural 596 × 1500 × 10.5 mm | Porcelanosa | Bedroom walls |
| TL-24 100320033 | Deco Treccia Natural 596 × 1500 × 10.5 mm | Porcelanosa | Bed head wall |
| TL-15 100355178 | Cancun Caliza Antislip 596 × 1200 × 8.5 mm | Porcelanosa | En-suite floor |
| TL-16 100354964 | Cancun Caliza 450 × 1200 × 10 mm | Porcelanosa | En-suite walls |
| TL-17 100354986 | Canal Cancun Caliza 450 × 1200 × 11 mm | Porcelanosa | Behind basin, WC and in the shower |
| TL-18 100347821 | Sphere Copper | L'Antic Colonial | Shower wall |
| TL-06 | Navona Texture | XTONE | Vanity countertop |
| 100272306 | Oxo high-spout basin mixer, matt black | Noken | Basin |
| 100283407 | Slender countertop basin 60 × 40 | Noken | Vanity |
| 100282679 (+100282733) | Oxo three-way thermostatic trim and concealed valve | Noken | Shower |
| 100284314 | Oxo Cascada rain and cascade shower head | Noken | Shower |
| 100213256 (+100213290, 100362457) | Minimal hand shower, Cota bracket, hose | Noken | Shower |
| 100267536 (+100319737) | Square sanitary shower | Noken | WC |
| 100360514 | Oxo roll holder without cover | Noken | WC |
| 100303015 | Smart Line Glass double flush button | Noken | WC |
| 100311255 | Lounge N rimless wall-hung WC | Noken | WC |
| 100148593 | Tile-in linear drain kit, 59.6 cm | Butech | Shower |

## 10. Open data points to confirm

1. Which code covers the island cladding and tall-unit fronts (TL-04A or TL-04B).
2. WD-03 laminate decor (not in the specification).
3. Which walls carry WP-02 in the master bedroom.
4. Loose furniture, lighting and appliances: brands and models.
5. Corridor door used for the 'Go to Master Bedroom' link (deduced from ID-101).
6. Close-ups MDT_7718/7719/7721: possibly TL-14 striped tile (MDT_7721 shows a washbasin); not confirmed.
7. Basin mixer: resolved. Installed code 100379592 (Lignage N Cross), confirmed by the project team on 15-11-2026; the specification (100379596) and drawing ID-610 (100311391) differ.
8. TL-13 size: drawing ID-608 says 1200 × 3200; the specified codes are 1600 × 3200 × 6 mm in Product Finder. Size installed on site to be confirmed.
9. Robe hook 100299338: specified, not visible in the photos.
10. Master bathroom viewpoints and directions are approximate (read from ID-101 and the photos).
11. Dining: the full-height cabinet behind the table looks like the kitchen tall units in the photos (TL-04A or TL-04B, see point 1). Chairs, linear pendant, wine cabinet brand and artwork are not in the specification.
12. Common Bathroom: the Lounge Fluid mixer finish is read from the specification image (brushed titanium, like the other fittings); Product Finder shows the collection but not the finish for this code.
13. Common Bathroom: specified but not visible in the photos: Square sanitary shower 100284632 with valve 100357085, robe hook 100340429, towel rail 100340445. The vanity cabinet, mirror cabinet and soap dispenser are not in the specification.
14. Common Bathroom viewpoints and directions are approximate (read from ID-101 and the photos).
15. Bedroom / En-suite: double robe hook 100360513 and towel rail 100360519 are specified; a black hook is visible in MDT_7350 but the code was not checked, so it is not linked. Butech Pro-Part Caliza 100367299 (Bedroom 1 tile wall edge) is not visible in the photos.
16. Bedroom / En-suite viewpoints and directions are approximate (read from ID-101 and the photos).

## 11. Website Library (catalogues and publications)

Added 04-12-2026. Lives in `web/library/`, outside the tour app; `tools/build-site.mjs` renders it.

```
web/library/
  library.json                 list of publications (newest first)
  index.html                   page template: {{HOME_CSS}}, {{PUBLICATIONS}}, {{OG_IMAGE}}
  covers/<id>-480.webp, -960.webp, -og.jpg (optional, 1200×630 for link previews)
  pubs/<id>/                   files of each publication, copied as they are to /library/<id>/
```

Publication record: `id` (lower-case-with-hyphens, also the URL), `kind` (`interactive` | `pdf` | `external`),
`featured` (shown large; the first one also appears on the home page), `publisher`, `year`, `title`,
`summary {en, vi}`, `language` (`en` | `vi`), `pages`, `cover {base, width, height}`, `entry` (interactive: HTML file),
`pdf` (optional file name; adds "Download PDF · size"), `url` (external only, https), `openLabel {en, vi}` (optional).
`back {after}` (interactive only, optional): the build inserts a "← Library" link right after that HTML in the
published copy of the entry page (the string must appear exactly once, or the build stops); the source is not changed.

To add a publication: put its files in `web/library/pubs/<id>/`, make the two cover sizes
(e.g. `pdftoppm -f 1 -l 1 -r 170 -png file.pdf` then resize to 480 and 960 px wide WebP), add the record to
`library.json`, run the build, preview, publish.

The home page styles are copied into the Library page at build time (paths rewritten to `../brand/`), so a design
change on the home carries over. The privacy check allows `.pdf` only under `library/` and stops the build if a
file name or text there looks like a price list or an internal document.

## 12. Website News (events, trade fairs, product updates)

Added 05-12-2026. Lives in `web/news/`, outside the tour app; `tools/build-site.mjs` renders it (same approach as Library).

```
web/news/
  news.json                    list of posts (newest first)
  index.html                   listing template: {{HOME_CSS}}, {{POSTS}}, {{OG_IMAGE}}
  post.html                    single-post template: {{TITLE}}, {{SUMMARY}}, {{CATEGORY}}, {{DATE_EN}}, {{DATE_VI}},
                               {{DATE_ISO}}, {{LOCATION}}, {{STACK}}, {{BODY}}, {{PHOTOS}}, {{CANONICAL}},
                               {{OG_TITLE}}, {{OG_DESC}}, {{OG_IMAGE}}, {{HOME_CSS}}
  covers/<id>-640.webp, -960.webp, -og.jpg   hand-made cover (og = 1200×630 for link previews)
  photos/<id>/NN-{640,1280,1920}.webp        gallery photos (any sizes listed in `sizes`)
```

Output: `/news/` (listing) and `/news/<id>/` (one page per post), plus an entry per post in `sitemap.xml`.

Post record (`news.json` → `posts[]`): `id` (`YYYY-MM-DD-slug`, lower-case words with hyphens; also the URL),
`date` (ISO), `category {en, vi}`, `title {en, vi}`, `summary {en, vi}`, `location {en, vi}` (optional),
`body {en: [paragraphs], vi: [paragraphs]}`, `cover` (index into `photos`; the build stops if out of range),
`photos[]` = `{base, width, height, sizes, alt {en, vi}}` (`base` is the path without size suffix, e.g.
`photos/<id>/01`). The first four photos form the header stack; all of them appear in the gallery with the lightbox.

The cover is a separate hand-made file, not derived from `photos`: to change it, regenerate the three files in `covers/`
(crop with ImageMagick) and update `cover`, which only affects alt text. The build stops if any cover, any photo size
or the `id` format is wrong.

The home shows the three latest posts (by order in the file; no manual `featured` flag) in the "Latest news" band, and
the menu has a "News" link between Library and Contact. The listing has no pagination yet. Styles are copied from the
home at build time (one source), as in Library.

To add a post: create `web/news/photos/<id>/` with resized WebP photos, prepare the three cover files, add the record at
the top of `posts` in `news.json` (EN and VI texts), run `node tools/build-site.mjs`, preview, publish (`docs/DEPLOY.md`).
Source material for new posts: `Marketing/News/<date>_<slug>/` (photos and optional `notas.txt`).
