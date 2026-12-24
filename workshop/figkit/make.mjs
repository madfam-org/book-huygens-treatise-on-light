// Makes the folder of a figure from its source: node make.mjs <source.js> <out figures folder>
// The same drawing function gives the live figure and its plates.
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(join(here, f), 'utf8');
const [src, out, ...shared] = process.argv.slice(2);
const id = basename(src, '.js');
const source = [...shared, src].map((f) => readFileSync(f, 'utf8')).join('\n');
const helpers = read('helpers.js');
const F = vm.runInNewContext(`${helpers}\n${source}\nFIGURE`, { console });
const dir = join(out, id);
mkdirSync(join(dir, 'plates'), { recursive: true });
const [w, h] = F.size;
const first = Object.keys(F.text)[0];
const indent = (s) => s.split('\n').map((l) => (l ? `  ${l}` : l)).join('\n');
writeFileSync(join(dir, 'figure.js'), `// ${F.about}\n// No dependency: the figure's folder is all it needs. Made from its source by the edition's figure kit.\n(() => {\n  'use strict';\n\n${indent(helpers)}\n${indent(source)}\n${indent(read('runtime.js'))}\n})();\n`.replace(/\n{3,}/g, '\n\n'));
// A name used twice, once by the figure and once by the frame, stops the figure in the browser: find it here.
new vm.Script(readFileSync(join(dir, 'figure.js'), 'utf8'), { filename: `${id}/figure.js` });
writeFileSync(join(dir, 'figure.css'), read('figure.css'));
writeFileSync(join(dir, 'index.html'), `<!doctype html>
<html lang="${first}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${F.text[first].title}</title>
    <link rel="stylesheet" href="figure.css">
    <!-- A classic script: a module is fetched with CORS, which a frame with an opaque origin does not pass. -->
    <script src="figure.js" defer></script>
  </head>
  <body>
    <main>
      <svg id="drawing" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMin meet" role="img" xmlns="http://www.w3.org/2000/svg"></svg>
      <div id="controls"></div>
    </main>
  </body>
</html>
`);
const plates = F.plates.map(({ id: pid, params, label, lang = first }) => {
  const state = { ...F.defaults, ...params };
  const body = F.draw(state, F.text[F.plateLang ?? lang], 1);
  if (/NaN|undefined/.test(body)) throw new Error(`${id}/${pid}: a value is missing in the drawing`);
  writeFileSync(join(dir, 'plates', `${pid}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" color="#1b1b1b">${body}</svg>\n`);
  return { id: pid, label, params, file: `plates/${pid}.svg`, format: 'svg' };
});
const manifest = {
  schemaVersion: '0.1-draft', id, version: '0.1.0', entry: 'index.html', renderTier: 'svg', usesWasm: false,
  aspectRatio: `${w}/${h}`, minHeightPx: F.minHeightPx, maxPayloadKb: 0, parameters: F.parameters, plates,
  accessibility: { summary: F.summary, dataTable: true, reducedMotion: 'instant' },
};
// The budget: what the folder weighs, up to the next 16 kB.
const bytes = ['figure.js', 'figure.css', 'index.html', ...plates.map((q) => q.file)].reduce((sum, f) => sum + statSync(join(dir, f)).size, 0) + JSON.stringify(manifest, null, 2).length * 1.05 + 1024;
manifest.maxPayloadKb = Math.ceil(bytes / 1024 / 16) * 16;
writeFileSync(join(dir, 'figure.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(id, plates.length, 'plates', manifest.maxPayloadKb, 'kB');
