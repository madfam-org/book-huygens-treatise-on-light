// node huygens/figures/build.mjs [only…]: makes every figure of Huygens’s Treatise on Light, and measures what it claims over a grid of its states.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
const here = dirname(fileURLToPath(import.meta.url));
// In the book's own repository the figures are at its root; in the run folder, under manuscripts/.
const out = existsSync(join(here, '../../../work.yaml')) ? join(here, '../../../figures') : join(here, '../../../manuscripts/huygens-treatise-on-light/figures');
const src = join(here, 'made'); mkdirSync(src, { recursive: true }); mkdirSync(out, { recursive: true });
const only = process.argv.slice(2);
const helpers = readFileSync(join(here, '../../figkit/helpers.js'), 'utf8'); const geo = readFileSync(join(here, 'kit.js'), 'utf8');
const files = only.filter((a) => a.endsWith('.js'));
const parts = (files.length ? files : ['waves.js', 'bending.js', 'crystal.js', 'curves.js']).flatMap((f) => { try { return readFileSync(join(here, f), 'utf8').split(/^\/\/== /m).slice(1); } catch { return []; } }).map((p) => [p.slice(0, p.indexOf('\n')).trim(), p.slice(p.indexOf('\n') + 1)]);
const plates = {}; const told = new Map(); let states = 0; let claims = 0;
const say = (...w) => { const k = w.slice(0, 3).join(' '); if (!told.has(k)) told.set(k, [0, w.slice(3).join(' ')]); told.get(k)[0] += 1; };
for (const [id, code] of parts) {
  if (only.length && !files.length && !only.includes(id)) continue;
  let F; try { F = vm.runInNewContext(`${helpers}\n${geo}\n${code}\nFIGURE`, { console }); } catch (e) { say(id, String(e), ''); continue; }
  plates[id] = F.plates.map((q) => q.id);
  const [w, h] = F.size;
  // Of a figure with very many states, some two thousand, evenly spread.
  const count = Object.values(F.parameters).reduce((n, q) => n * (q.type === 'enum' ? q.values.length : q.type === 'boolean' ? 2 : 5), 1);
  let seed = 7; const chance = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const grid = count > 4000 ? Array.from({ length: 2000 }, () => Object.fromEntries(Object.entries(F.parameters).map(([k, q]) => [k, q.type === 'enum' ? q.values[Math.floor(chance() * q.values.length)] : q.type === 'boolean' ? chance() < 0.5 : q.min + Math.round(chance() * 4) * (q.max - q.min) / 4]))) : Object.entries(F.parameters).reduce((list, [k, q]) => list.flatMap((s) => (q.type === 'enum' ? q.values : q.type === 'boolean' ? [true, false] : q.step === 1 && q.max - q.min < 7 ? [...Array.from({ length: q.max - q.min + 1 }, (_, i) => q.min + i), q.min + 0.4] : [0, 0.25, 0.5, 0.75, 1].map((f) => q.min + (q.max - q.min) * f)).map((v) => ({ ...s, [k]: v }))), [{}]);
  for (const s of [F.defaults, ...grid]) {
    states += 1;
    const st = JSON.stringify(s);
    for (const [lang, t] of Object.entries(F.text)) {
      let p; try { p = F.spec.place(s, lang); } catch (e) { say(id, 'place', e.message, st); continue; }
      let n; try { n = F.spec.measure ? F.spec.measure(p, s, lang) : p; F.say(s, t); F.rows(s, t); F.draw(s, t); for (const c of F.controls) { c.label?.(t, s); c.value?.(t, s); c.options?.(t); } } catch (e) { say(id, 'fails', e.message, st); continue; }
      for (const [name, a, b, tol = 1e-6] of F.spec.claims?.(p, s, n, lang) ?? []) { claims += 1; if (!(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)))) say(id, 'is not so:', name, a, b, lang, st); }
      if (/NaN|undefined|Infinity/.test(F.draw(s, t))) say(id, 'a value is missing', '', st);
    }
    for (const t of Object.values(F.text)) { const q = F.say(s, t); if (/NaN|undefined|Infinity/.test(q)) say(id, 'words', t.lang, q, st); if (q.length > 150) say(id, 'long words', t.lang, q.length, q); if (/NaN|undefined|Infinity/.test(JSON.stringify(F.rows(s, t)))) say(id, 'rows', t.lang, JSON.stringify(F.rows(s, t)), st); }
  }
  const file = join(src, `${id}.js`); writeFileSync(file, code);
  try { execFileSync('node', [join(here, '../../figkit/make.mjs'), file, out, join(here, 'kit.js')], { stdio: ['ignore', 'ignore', 'pipe'] }); } catch (e) { say(id, 'not made', String(e.stderr).split('\n').find((l) => /Error/.test(l)) ?? '', ''); }
}
if (!only.length) writeFileSync(join(here, 'plates.json'), JSON.stringify(plates, null, 1));
for (const [k, v] of told) console.log('!!', k, '|', ...v);
console.log(`${Object.keys(plates).length} figures; ${claims} claims measured in ${states} states; ${told.size} kinds of problem`);
