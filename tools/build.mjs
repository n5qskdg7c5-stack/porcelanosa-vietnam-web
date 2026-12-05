// Single-file build: bundles src/ into one inline script and inlines the CSS.
// Output: dist/index.html + copies of data/ and assets/.
// Usage: npx esbuild@0.24.0 --version && node tools/build.mjs
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
const js = execSync('npx --yes esbuild@0.24.0 src/main.js --bundle --format=esm --minify --target=es2020', { encoding: 'utf8', maxBuffer: 1e8 });
const css = readFileSync('src/styles/main.css', 'utf8');
let html = readFileSync('index.html', 'utf8');
html = html
  .replace('<link rel="stylesheet" href="src/styles/main.css">', () => `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="src/main.js"></script>', () => `<script type="module">\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`);
writeFileSync('dist/index.html', html);
cpSync('data', 'dist/data', { recursive: true });
// Public build: strip internal data (prices, owner-only records) from the published catalogue.
const cat = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const strip = (arr = []) => arr.filter((x) => x.visibility !== 'owner').map(({ pricing, ...rest }) => rest);
cat.materials = strip(cat.materials); cat.products = strip(cat.products); cat.documents = strip(cat.documents);
writeFileSync('dist/data/catalog.json', JSON.stringify(cat, null, 2));
cpSync('assets', 'dist/assets', { recursive: true });
console.log('dist/index.html', (html.length / 1024).toFixed(1), 'KB');
