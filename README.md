# Galleria A11.12A — Tour (Dry Kitchen, Dining, Living Area, Corridor, Master Bedroom, Master Bathroom, Common Bathroom, Bedroom, En-suite Bathroom)

Run locally (any static server):

    python3 -m http.server 8000      # then open http://localhost:8000/

Single-file build for hosting:

    node tools/build.mjs             # writes dist/ (index.html + data + assets)

Edit content in data/project.json and data/catalog.json, or open #editor in the browser,
make changes, and use "Export JSON". Architecture notes: docs/ARCHITECTURE.md

To view without a server, open the published link, or run the server command above from this folder.

## Copy to Tour Studio

This app is the source. Tour Studio (projects.porcelanosavietnam.com) holds a copy as project
`the-galleria-residences-a11-12a`. Only Porcelanosa Grupo products with a product code are copied
(see data/tourstudio-map.json); quantities come from the specification, prices are entered in Tour Studio.

1. `node tools/export-tourstudio.mjs` → tourstudio/galleria.tourstudio.json
2. New photos only: add them to tourstudio/photos (NN prefix) and drag them into the Tour Studio editor. NN never changes for a scene (data/tourstudio-map.json → photoKeys); new scenes take the next free number.
3. In Tour Studio, on the projects list, run tools/tourstudio-import.js with the exported JSON, then reload.
   Hotspots of this project in Tour Studio are replaced, so edit them here, not there.
