// node figkit/every.mjs <a book's folder, or a folder of books> [states]: draws, says and measures every made figure at many of its states, between them too, in each language.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root = process.argv[2]; const many = Number(process.argv[3] ?? 80);
const mark = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'runtime.js'), 'utf8').split('\n').find((l) => /^(const|let|function)/.test(l));
let seed = 7; const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let calls = 0; let bad = 0; let figures = 0;
for (const book of existsSync(join(root, 'work.yaml')) ? ['.'] : readdirSync(root)) {
  const dir = join(root, book, 'figures'); if (!existsSync(dir)) continue;
  for (const id of readdirSync(dir)) {
    const code = readFileSync(join(dir, id, 'figure.js'), 'utf8'); const at = code.indexOf(mark);
    if (at < 0) { console.log(id, 'has no runtime'); bad += 1; continue; }
    const F = vm.runInNewContext(`${code.slice(0, at)}\nreturn FIGURE; })()`, { console, Intl, matchMedia: () => ({ matches: false }) }); figures += 1;
    const pick = (q, how) => (q.type === 'number' ? (how < 0.15 ? q.min : how > 0.85 ? q.max : q.min + Math.round(((q.max - q.min) * chance()) / (q.step ?? 1)) * (q.step ?? 1)) : q.enum ? q.enum[Math.floor(chance() * q.enum.length)] : q.type === 'boolean' ? chance() > 0.5 : q.default);
    const states = [{ ...F.defaults }, ...F.plates.map((p) => ({ ...F.defaults, ...p.params }))];
    for (let n = 0; n < many; n += 1) states.push(Object.fromEntries(Object.entries(F.parameters).map(([k, q]) => [k, pick(q, chance())])));
    for (const s of states) for (const [k, f] of Object.entries(F.max ?? {})) s[k] = Math.min(s[k], f(s));
    // Every control by itself must change the drawing in some state in which it is shown.
    { const t = Object.values(F.text)[0]; for (const [k, q] of Object.entries(F.parameters)) {
      const c = (F.controls ?? []).find((x) => x.key === k); if (!c) continue; const ends = q.type === 'number' ? [q.min, q.min + Math.round((q.max - q.min) * 0.37 / (q.step ?? 1)) * (q.step ?? 1), q.max] : q.type === 'boolean' ? [false, true] : q.enum ?? q.values ?? [];
      const seen = states.filter((s) => !c?.when || c.when(s)).slice(0, 25);
      let live = false; let told = false; for (const s of seen) { if (live) break; const d = ends.map((v) => { const w = { ...s, [k]: v }; for (const [m, f] of Object.entries(F.max ?? {})) w[m] = Math.min(w[m], f(w)); return [JSON.stringify(F.draw(w, t, 1, F.from)), JSON.stringify([F.say(w, t), F.rows(w, t)])]; }); live = new Set(d.map((x) => x[0])).size > 1; told ||= new Set(d.map((x) => x[1])).size > 1; calls += ends.length; }
      if (!live) { console.log(`${id}: the control "${k}" ${told ? 'changes the words and not the drawing' : 'changes nothing'}`); bad += told ? 0 : 1; } } }
    { const long = new Set(); for (const s of states) for (const t of Object.values(F.text)) for (const m of JSON.stringify([F.say(s, t), F.rows(s, t)]).match(/(?<![\d.,])\d{5,}(?![\d]*\.)/g) ?? []) long.add(m); if (long.size) console.log(`${id}: long numbers without groups: ${[...long].slice(0, 4).join(' ')}`); }
    const told = new Set();
    const go = (what, s, t, f) => { calls += 1; try { const out = f(); if (/NaN|undefined|Infinity|\[object/.test(JSON.stringify(out))) throw new Error(`a value is missing: ${JSON.stringify(out).match(/.{0,40}(NaN|undefined|Infinity|\[object).{0,20}/)[0]}`); } catch (e) { bad += 1; const m = `${what} ${e.message}`; if (!told.has(m)) { told.add(m); console.log(book, id, m, JSON.stringify(s)); } } };
    states.forEach((s, i) => { for (const t of Object.values(F.text)) {
      go('draw', s, t, () => F.draw(s, t, 1, F.from)); go('say', s, t, () => F.say(s, t)); go('rows', s, t, () => F.rows(s, t));
      // What the controls say in this state, of those that are shown in it.
      for (const c of (F.controls ?? []).filter((q) => !q.when || q.when(s))) for (const k of ['label', 'options', 'items', 'text', 'words']) if (typeof c[k] === 'function') go(`${c.type} ${k}`, s, t, () => c[k](t, s) ?? '');
      const before = states[Math.max(0, i - 1)];
      for (const e of [0.13, 0.5, 0.92]) { const seen = { ...s }; for (const k of F.glide ?? []) if (typeof s[k] === 'number') seen[k] = before[k] + (s[k] - before[k]) * e; go('glide', seen, t, () => F.draw(seen, t, e, F.from)); }
    } });
  }
}
console.log(`${figures} figures, ${calls} calls, ${bad} fail`);
