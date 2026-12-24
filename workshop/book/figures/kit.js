// ---- Shared by the figures of Huygens’s Treatise on Light: points, arrows, words, and the frame of a figure. ----

const RAD = Math.PI / 180;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const inner = (a, b) => a[0] * b[0] + a[1] * b[1];
const outer = (a, b) => a[0] * b[1] - a[1] * b[0];
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const unit = (v) => { const n = Math.hypot(...v); return [v[0] / n, v[1] / n]; };
/** From `a`, `d` along the direction `deg`: 0 looks right and 90 looks up. */
const polar = (a, deg, d) => [a[0] + Math.cos(deg * RAD) * d, a[1] - Math.sin(deg * RAD) * d];
/** Where the line through `a` along `u` meets the line through `c` along `v`. */
const cross = (a, u, c, v) => add(a, u, outer(sub(c, a), v) / outer(u, v));
/** The foot of the perpendicular let fall from `q` on the line through `a` along `u`. */
const foot = (q, a, u) => add(a, u, inner(sub(q, a), u) / inner(u, u));
const area = (...c) => Math.abs(c.reduce((sum, a, i) => sum + outer(a, c[(i + 1) % c.length]), 0)) / 2;
const curve = (f, from, to, n = 72) => Array.from({ length: n + 1 }, (_, i) => f(from + ((to - from) * i) / n));
const trace = (points, o = {}) => path(`M ${points.map(([x, y]) => `${at(x)} ${at(y)}`).join(' L ')}`, { 'stroke-linejoin': 'round', ...o });
const BOLD = { 'stroke-width': 2.6, 'stroke-linecap': 'round' };
const THIN = { 'stroke-width': 0.8 };
const DOTS = { 'stroke-width': 0.9, 'stroke-dasharray': '3 4' };
const WASH = { fill: 'currentColor', 'fill-opacity': 0.1, stroke: 'none' };
const spot = (a, r = 2.8) => circle(a[0], a[1], r, { fill: 'currentColor', stroke: 'none' });
const seg = (a, b, o = {}) => line(a[0], a[1], b[0], b[1], o);
/** A line with its head at `b`. */
function arrow(a, b, o = {}) {
  const d = far(a, b);
  if (d < 3) return '';
  const u = unit(sub(b, a));
  const h = Math.min(9, d * 0.6);
  const back = add(b, u, -h);
  const n = [-u[1] * h * 0.42, u[0] * h * 0.42];
  return seg(a, back, { 'stroke-width': 2, ...o }) + poly([b, add(back, n), add(back, n, -1)], { fill: o.stroke ?? 'currentColor', stroke: 'none' });
}

const SIDE = { n: [0, -9], s: [0, 20], e: [13, 6], w: [-13, 6], ne: [11, -6], nw: [-11, -6], se: [12, 18], sw: [-12, 18] };
const num = (v, d = 2) => String(Number(v.toFixed(d)));
/** A whole number in groups of three: 1,250. */
const grouped = (v) => { const w = String(Math.round(v)); return w.replace(/\B(?=(\d{3})+$)/g, ','); };
const deg = (v, d = 1) => `${num(v, d)}°`;
/** A whole number of any size in groups of three. */
const big = (v) => { const w = String(v < 0n ? -v : v); return (v < 0n ? '−' : '') + (w.length > 4 ? w.replace(/\B(?=(\d{3})+$)/g, ',') : w); };
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const box = (x, y, width, height, o = {}) => tag('rect', { x: at(x), y: at(y), width: at(width), height: at(height), fill: 'none', stroke: 'currentColor', ...o });
const word = (x, y, q, o = {}) => text(x, y, q, { 'font-size': 13, 'text-anchor': 'middle', ...o });
const letter = (x, y, q, o = {}) => text(x, y, q, { 'font-family': SERIF, 'font-style': 'italic', 'font-size': 17, 'text-anchor': 'middle', ...o });

const toward = (a) => [Math.cos(a * RAD), -Math.sin(a * RAD)];
const course = (d) => Math.atan2(-d[1], d[0]) / RAD;
const LAND = '#e6dcc3'; const SEA = '#d6e6f3'; const ROCK = '#8a6f4d';
const HI = '#c2452d'; const WATER = '#2f7bd0'; const LEAF = '#3d8b4f'; const GOLD = '#b08a00';
const STONE = { fill: 'currentColor', 'fill-opacity': 0.07, 'stroke-width': 1.3 };
const DARK = { fill: 'currentColor', 'fill-opacity': 0.75, stroke: 'none' };
const MARK = { stroke: HI, 'stroke-width': 2.2 };
const small = (x, y, q, o = {}) => text(x, y, q, { 'font-size': 12, 'text-anchor': 'middle', ...o });
/** A measure: a thin line from a to b with a stroke at each end, and its words at the side. `off` moves the words from the middle. */
function dim(a, b, q, off = [0, -6], o = {}) {
  const u = far(a, b) < 1e-6 ? [1, 0] : unit(sub(b, a)); const n = [-u[1] * 4, u[0] * 4]; const m = mix(a, b, 0.5);
  return seg(a, b, { 'stroke-width': 0.9, ...o }) + [a, b].map((c) => seg(add(c, n), add(c, n, -1), { 'stroke-width': 0.9, ...o })).join('') + (q ? small(m[0] + off[0], m[1] + off[1], esc(q), Math.abs(off[0]) > 6 ? { 'text-anchor': off[0] > 0 ? 'start' : 'end' } : {}) : '');
}
const arc = (c, r, from, to, o = {}) => trace(curve((a) => polar(c, a, r), from, to, 40), o);
/** A small standing figure of a person, `h` high, feet at (x, y). */
const person = (x, y, h, c = 'currentColor') => circle(x, y - h * 0.86, h * 0.14, { fill: c, stroke: 'none' }) + tag('rect', { x: at(x - h * 0.13), y: at(y - h * 0.7), width: at(h * 0.26), height: at(h * 0.38), rx: at(h * 0.08), fill: c }) + path(`M ${at(x - h * 0.2)} ${at(y - h * 0.66)} L ${at(x - h * 0.24)} ${at(y - h * 0.36)} M ${at(x + h * 0.2)} ${at(y - h * 0.66)} L ${at(x + h * 0.24)} ${at(y - h * 0.36)} M ${at(x - h * 0.07)} ${at(y - h * 0.36)} L ${at(x - h * 0.07)} ${at(y)} M ${at(x + h * 0.07)} ${at(y - h * 0.36)} L ${at(x + h * 0.07)} ${at(y)}`, { stroke: c, 'stroke-width': at(h * 0.085), 'stroke-linecap': 'round' });

const sup = (n) => (n === 1 ? '' : String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]));
const said1 = (list, and = 'and') => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} ${and} ${list[list.length - 1]}`);
/** Words on a drawing, with a pale edge so that they are read over a line. */
const label = (x, y, q, o = {}) => text(x, y, esc(q), { 'font-size': 12, 'text-anchor': 'middle', stroke: 'Canvas', 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'paint-order': 'stroke', ...o });
/** A round mark with its letter or number. */
const badge = (x, y, q, o = {}) => circle(x, y, 8.5, { fill: 'Canvas', 'stroke-width': 1.2, ...o }) + small(x, y + 4.2, q, { 'font-size': 11.5 });
/** Between the points of a list, by straight lines: the height at `x` of a slope given by its corners. */
const along = (list, x) => { if (x <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i += 1) if (x <= list[i][0]) return list[i - 1][1] + ((list[i][1] - list[i - 1][1]) * (x - list[i - 1][0])) / (list[i][0] - list[i - 1][0]); return list[list.length - 1][1]; };
/** A colour between two others, each given as red, green and blue. */
const blend = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
/** The same chance every time: numbers from 0 to 1, one after another, from a beginning. */
const dice = (seed) => { let v = seed % 2147483647 || 1; return () => { v = (v * 48271) % 2147483647; return v / 2147483647; }; };
/** A number between two others, 0 at the first and 1 at the second. */
const part = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const LANGS = ['en'];
/** The book is in English; the summary and the names of the plates are given in Spanish too. */
function FIG(spec) {
  const sliders = spec.sliders ?? []; const selects = spec.selects ?? []; const checks = spec.checks ?? []; const steps = spec.steps;
  const list = [...sliders, ...(steps ? [{ key: 'step', min: 0, max: steps.max, step: 1, at: steps.at ?? steps.max }] : [])];
  const [w, h] = spec.size;
  const one = (q, t) => (Array.isArray(q) ? q[t.lang === 'en' ? 0 : 1] : q);
  const words = { en: { back: 'Back', next: 'Next', again: 'From the start', run: 'Run', stop: 'Stop' }, 'es-MX': { back: 'Atrás', next: 'Siguiente', again: 'Desde el principio', run: 'Mover', stop: 'Parar' } };
  const texts = Object.fromEntries(LANGS.map((lang) => [lang, { lang, title: spec.title, ...words[lang], count: (k, n) => `${Math.ceil(k)} / ${n}` }]));
  const draw = (s, t) => [spec.draw(spec.place(s, t.lang), s, t.lang)].flat(4).filter(Boolean).join('');
  const measured = (s, t) => { const p = spec.place(s, t.lang); return spec.measure ? spec.measure(p, s, t.lang) : p; };
  return {
    spec, about: spec.about, size: spec.size, minHeightPx: Math.ceil((448 * h) / w + 56 + 46 * (sliders.length + selects.length + checks.length + (steps ? 1 : 0)) + 8), says: true,
    defaults: Object.fromEntries([...list, ...selects, ...checks].map((c) => [c.key, c.at])),
    parameters: { ...Object.fromEntries(list.map((c) => [c.key, { type: 'number', min: c.min, max: c.max, default: c.at, step: c.step ?? 1 }])), ...Object.fromEntries(selects.map((c) => [c.key, { type: 'enum', values: c.values, default: c.at }])), ...Object.fromEntries(checks.map((c) => [c.key, { type: 'boolean', default: c.at }])) },
    glide: list.map((c) => c.key), glideMs: spec.glideMs ?? 700, text: texts, draw,
    say: (s, t) => one(spec.say(measured(s, t), s), t),
    rows: (s, t) => spec.rows(measured(s, t), s).map((r) => Object.fromEntries(spec.table.map((q, i) => [one(q, t), one(r[i], t)]))),
    controls: [
      ...selects.map((c) => ({ type: 'select', key: c.key, label: (t) => one(c.label, t), options: (t) => c.values.map((v, i) => [v, one(c.names[i], t)]), when: c.when, also: c.also })),
      ...sliders.map((c) => ({ type: 'range', key: c.key, min: c.min, max: c.max, step: c.step ?? 1, when: c.when, label: (t, s) => one(typeof c.label === 'function' ? c.label(s) : c.label, t), value: (t, s) => (c.tell ? String(one(c.tell(s[c.key], s), t)) : String(s[c.key])) })),
      ...checks.map((c) => ({ type: 'check', key: c.key, label: (t) => one(c.label, t), when: c.when })),
      ...(steps ? [{ type: 'steps', key: 'step', max: steps.max, everyMs: steps.everyMs ?? 1300, words: (t) => t }] : []),
    ],
    summary: { en: spec.summary[0], 'es-MX': spec.summary[1] }, plates: spec.plates.map(([id, params, en, es]) => ({ id, params, label: { en, 'es-MX': es } })),
  };
}

// ---- Huygens’s own things: roots and least values, waves and their wavelets, the crystal. ----
/** Where f crosses nothing between a and b. */
const root0 = (f, a, b, n = 70) => { let lo = a; let hi = b; const up = f(hi) > f(lo); for (let i = 0; i < n; i += 1) { const m = (lo + hi) / 2; if (f(m) > 0 === up) hi = m; else lo = m; } return (lo + hi) / 2; };
/** Where f is least between a and b, by narrowing. */
const least = (f, a, b, n = 90) => { const g = (Math.sqrt(5) - 1) / 2; let lo = a; let hi = b; for (let i = 0; i < n; i += 1) { const c = hi - (hi - lo) * g; const d = lo + (hi - lo) * g; if (f(c) < f(d)) hi = d; else lo = c; } return (lo + hi) / 2; };
const sin = (d) => Math.sin(d * RAD); const cos = (d) => Math.cos(d * RAD); const tan = (d) => Math.tan(d * RAD); const asin = (v) => Math.asin(clamp(v, -1, 1)) / RAD; const acos = (v) => Math.acos(clamp(v, -1, 1)) / RAD; const atan = (v) => Math.atan(v) / RAD;
/** An angle given in degrees, in degrees and minutes. */
const dms = (v) => { const m = Math.round(Math.abs(v) * 60); return `${v < 0 && m ? '−' : ''}${Math.floor(m / 60)}° ${String(m % 60).padStart(2, '0')}′`; };
const left = (x, y, q, o = {}) => text(x, y, esc(q), { 'font-size': 12.5, ...o });
const mark1 = (x, y, q, o = {}) => label(x, y, q, { 'font-family': SERIF, 'font-style': 'italic', 'font-size': 16, ...o });
const axes = (x, y, w, h, across, up) => seg([x, y], [x + w, y]) + seg([x, y], [x, y - h]) + small(x + w, y + 27, across, { 'text-anchor': 'end' }) + small(x - 2, y - h - 7, up, { 'text-anchor': 'start' });
const RAY = { stroke: HI, 'stroke-width': 1.8 }; const FRONT = { stroke: WATER, 'stroke-width': 2.6 }; const LET = { 'stroke-width': 0.9, opacity: 0.6 };
/** A direction bent at a surface: `d` and the normal `n` are units, `n` against `d`; `k` is the speed beyond over the speed before. Null when nothing passes. */
const bend = (d, n, k) => { const c = -inner(d, n); const s2 = k * k * (1 - c * c); if (s2 > 1) return null; const q = k * c - Math.sqrt(1 - s2); return [k * d[0] + q * n[0], k * d[1] + q * n[1]]; };
// The spheroid of the crystal, in his parts: CM is 100,000. x runs along CG, y downwards; the axis CS stands 45° 20′ from CG.
const PP = 1.05032; const SS = 0.9341; const CG = 0.98779; const NN = 1.56962; const AXIS = 45 + 20 / 60; const LEAN = 6 + 40 / 60;
/** The refraction of a ray in the principal section: `i` is its angle with the perpendicular, positive when it goes towards G. The point I of the ellipse, x to G, y down. */
const strange = (i, half = CG) => { const D = (half * half * sin(i)) / NN; const k = Math.sqrt(1 - (D / half) ** 2); return [D - sin(LEAN) * k, cos(LEAN) * k]; };
/** How far the ellipse reaches from C in the direction (x, y). */
const reach = (x, y) => { const s = x * cos(AXIS) + y * sin(AXIS); const p = -x * sin(AXIS) + y * cos(AXIS); return 1 / Math.sqrt((s / SS) ** 2 + (p / PP) ** 2); };
/** How far the ellipse goes, measured along the unit (x, y): the distance of the tangent that is perpendicular to it. */
const bearing = (x, y) => { const s = x * cos(AXIS) + y * sin(AXIS); const p = -x * sin(AXIS) + y * cos(AXIS); return Math.hypot(s * SS, p * PP); };
const spheroid = (c, k, o = {}, from = 0, to = 360) => trace(curve((a) => { const u = [cos(a), sin(a)]; const r = reach(...u) * k; return [c[0] + u[0] * r, c[1] + u[1] * r]; }, from, to, 90), o);
const pane = (x, y, w, h, o = {}) => box(x, y, w, h, { fill: WATER, 'fill-opacity': 0.13, stroke: 'none', ...o });
/** The piece of the line from a to b that lies in the box [left, top, right, bottom], or null. */
function cut(a, b, w) { let lo = 0; let hi = 1; const d = sub(b, a); for (const [p, q] of [[-d[0], a[0] - w[0]], [d[0], w[2] - a[0]], [-d[1], a[1] - w[1]], [d[1], w[3] - a[1]]]) { if (Math.abs(p) < 1e-12) { if (q < 0) return null; } else if (p < 0) lo = Math.max(lo, q / p); else hi = Math.min(hi, q / p); } return lo > hi ? null : [add(a, d, lo), add(a, d, hi)]; }
/** A curve, drawn only where it lies in the box. */
function inside(points, w, o = {}) { const runs = []; for (let i = 1; i < points.length; i += 1) { const c = cut(points[i - 1], points[i], w); if (!c || far(c[0], c[1]) < 1e-9) continue; const last = runs[runs.length - 1]; if (last && far(last[last.length - 1], c[0]) < 1e-6) last.push(c[1]); else runs.push([c[0], c[1]]); } return runs.map((r) => trace(r, o)).join(''); }
const inseg = (a, b, w, o = {}) => { const c = cut(a, b, w); return c ? seg(c[0], c[1], o) : ''; };
// Three measures: x and y along the surface, z downwards.
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const unit3 = (a) => { const n = Math.hypot(...a); return a.map((v) => v / n); }; const add3 = (a, b, k = 1) => a.map((v, i) => v + k * b[i]); const angle3 = (a, b) => acos(dot3(unit3(a), unit3(b)));
/** Where the irregular wave of a ray stands after the time in which light goes NN in air: `d` the ray that comes, `a` the axis of the crystal, units both. The surface is flat, z = 0. */
function through(d, a) { const A = (v) => { const s = dot3(v, a); return v.map((x, i) => PP * PP * x + (SS * SS - PP * PP) * s * a[i]); }; const h = [d[0] / NN, d[1] / NN, 0]; const z = [0, 0, 1]; const zz = dot3(z, A(z)); const hz = dot3(h, A(z)); const hh = dot3(h, A(h)); const q = (-hz + Math.sqrt(hz * hz - zz * (hh - 1))) / zz; return A([h[0], h[1], q]); }
const HOME = [cos(AXIS), 0, sin(AXIS)];
/** The view of a body from the side `turn` and from the height `tilt`: gives x, y on the paper and the nearness. */
const seenFrom = (turn, tilt) => ([x, y, z]) => { const u = x * cos(turn) + y * sin(turn); const v = -x * sin(turn) + y * cos(turn); return [u, z * cos(tilt) + v * sin(tilt), v * cos(tilt) - z * sin(tilt)]; };
