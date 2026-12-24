// The Sun is still below the horizon, and is already seen above it. At the right, what the eye sees, to scale.
// No dependency: the figure's folder is all it needs. Made from its source by the edition's figure kit.
(() => {
  'use strict';

  // ---- Drawing: each function returns a piece of SVG, as text. The live figure and its still plates use the same ones. ----

  const SANS = "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', sans-serif";
  const SERIF = "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, 'Iowan Old Style', Georgia, serif";
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const at = (v) => String(Math.round(v * 100) / 100);
  const attrs = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== false).map(([k, v]) => ` ${k}="${esc(typeof v === 'number' ? at(v) : v)}"`).join('');
  const tag = (name, o, inside) => `<${name}${attrs(o)}${inside === undefined ? ' /' : ''}>${inside === undefined ? '' : `${inside}</${name}>`}`;
  const line = (x1, y1, x2, y2, o = {}) => tag('line', { x1, y1, x2, y2, stroke: 'currentColor', 'stroke-width': 1.2, ...o });
  const circle = (cx, cy, r, o = {}) => tag('circle', { cx, cy, r, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2, ...o });
  const path = (d, o = {}) => tag('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2, ...o });
  const poly = (points, o = {}) => path(`M ${points.map(([x, y]) => `${at(x)} ${at(y)}`).join(' L ')} Z`, o);
  /** `s` is marked-up text already: plain words go through `esc` first. */
  const text = (x, y, s, o = {}) => tag('text', { x, y, 'font-family': SANS, 'font-size': 14, fill: 'currentColor', ...o }, s);
  const QUIET = '#5d6470';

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

  const EARTH = 6371; const N0 = 0.000277; const LAPSE = 6.5; const T0 = 288.15; const EXP = 4.256; const T11 = T0 - LAPSE * 11; const SCALE = 6.3417;
  /** How much air there is at a height in kilometres, against the ground: the standard air, cooling by 6.5 degrees in each kilometre up to eleven. */
  const thin = (h) => (h <= 11 ? (1 - (LAPSE * h) / T0) ** EXP : (T11 / T0) ** EXP * Math.exp((11 - h) / SCALE)); const slopeN = (h) => (h <= 11 ? (-N0 * EXP * LAPSE * thin(h)) / (T0 - LAPSE * h) : (-N0 * thin(h)) / SCALE);
  /** The whole bending of a ray that comes to the eye at the height `up`, in degrees: the sum over the ray, by its angle with the plumb line. */
  function bent(up) { const z0 = 90 - up; const C = (1 + N0) * EARTH * sin(z0); const f = (z, h) => { let k = h; for (let j = 0; j < 12; j += 1) { const n = 1 + N0 * thin(k); const g = n * (EARTH + k) * sin(z) - C; const d = (slopeN(k) * (EARTH + k) + n) * sin(z); const s = g / d; k = Math.max(0, k - s); if (Math.abs(s) < 1e-9) break; } return k; }; const top = 85; const z1 = asin(C / ((1 + N0 * thin(top)) * (EARTH + top))); let sum = 0; let h = 0; const n = 160; let before = null; for (let i = 0; i <= n; i += 1) { const q = i / n; const z = z0 + (z1 - z0) * q * q; h = f(z, h); const r = EARTH + h; const v = (r * slopeN(h)) / (1 + N0 * thin(h) + r * slopeN(h)); const w = v * 2 * q * (z1 - z0); if (before !== null) sum += ((before + w) / 2) / n; before = w; } return sum; }
  const LIST = Array.from({ length: 61 }, (_, i) => { const up = i * 0.1; return [up - bent(up), up]; }); const seenAt = (a) => (a < LIST[0][0] ? (a - LIST[0][0]) * 1.4 : along(LIST, a)); const HALFSUN = 0.2665;
  const FIGURE = FIG({
    about: 'The Sun is still below the horizon, and is already seen above it. At the right, what the eye sees, to scale.',
    size: [440, 300], title: 'The Sun before it has risen (his figure of p. 48)',
    sliders: [{ key: 'a', min: -1.2, max: 2, step: 0.1, at: -0.4, label: 'True height of the Sun’s centre', tell: (v) => `${v < -0.04 ? '−' : ''}${num(Math.abs(v), 1)}°` }],
    place(s) { const a = s.a; return { a, seen: seenAt(a), low: seenAt(a - HALFSUN), high: seenAt(a + HALFSUN), up: a + HALFSUN > 0, shown: seenAt(a + HALFSUN) > 0, lift: LIST[0][0] * -60 }; },
    claims: (p) => { const bennett = (h) => 1 / tan(h + 7.31 / (h + 4.4)); const h = clamp(p.seen, 0, 6); return [['at the horizon, against the rule drawn from measures (Bennett, 1982)', LIST[0][0] * -60, bennett(0), 0.05], ['at this height too', bent(h) * 60, bennett(h), 0.06], ['about half a degree', Math.abs(p.lift - 32) < 5 ? 1 : 0, 1], ['higher up, the simple rule for flat layers', bent(40) * 3600, (N0 * tan(50) * 180 * 3600) / Math.PI, 0.01], ['the Sun is pressed flat', p.high - p.low <= 2 * HALFSUN + 1e-9 || p.low < 0 ? 1 : 0, 1]]; },
    draw(p) {
      const o = []; // Left: his drawing, the bending far too large.
      const O = [70, 356]; const R = 200; const A = polar(O, 68, R); const sky = 46; const lift = 14; const near1 = clamp(p.seen, -1, 3) * 3; const dir = -22 + near1; const F = polar(A, dir, 92); const E = polar(A, dir - lift, 100);
      o.push(trace([...curve((a) => polar(O, a, R + sky), 101, 42, 30), ...curve((a) => polar(O, a, R), 42, 101, 30)], { fill: WATER, 'fill-opacity': 0.1, stroke: 'none' }), arc(O, R + sky, 101, 42, { 'stroke-width': 0.8, 'stroke-dasharray': '4 4' }), arc(O, R, 101, 42, { 'stroke-width': 2 }));
      const bow = curve((k) => { const u = polar([0, 0], dir - lift * Math.min(1, k * 1.05) ** 1.4, 1); return u; }, 0, 1, 24); let q = A; const pts = [A]; bow.slice(1).forEach((u) => { q = add(q, u, 96 / 24); pts.push(q); }); o.push(trace(pts, RAY), seg(A, F, { stroke: HI, 'stroke-width': 1.2, 'stroke-dasharray': '6 4' }));
      const n = toward(dir + 90); o.push(seg(add(A, n, -3), add(A, n, 34), FRONT), spot(A, 3.4), mark1(A[0] - 11, A[1] - 6, 'A'), mark1(...add(add(A, n, 40), [-4, 2]), 'C'), mark1(Math.min(236, F[0] + 6), F[1] - 7, 'F'), mark1(Math.min(236, q[0] + 4), q[1] + 18, 'E'), small(84, 276, 'the Earth'), small(16, 88, 'the air', { 'text-anchor': 'start' }), small(16, 30, 'bending drawn too large', { 'text-anchor': 'start' }));
      // Right: the horizon, 62 pixels to the degree.
      const k = 62; const y0 = 206; const x = 346; const disc = (f) => curve((a) => [x + HALFSUN * k * cos(a), y0 - f(p.a + HALFSUN * sin(a)) * k], 0, 360, 48); o.push(box(256, 14, 170, 272, { 'stroke-width': 0.8 }));
      o.push(trace(disc(seenAt), { fill: GOLD, 'fill-opacity': 0.75, stroke: GOLD }), box(256.5, y0, 169, 79.5, { fill: '#e9e4d8', stroke: 'none' }), seg([256, y0], [426, y0], { 'stroke-width': 1.6 }), trace(disc((v) => v), { 'stroke-dasharray': '3 3', 'stroke-width': 1.2, stroke: '#333' }));
      [0, 1, 2, 3].forEach((d) => o.push(seg([256, y0 - d * k], [262, y0 - d * k]), d && d < 4 ? small(266, y0 - d * k + 4, `${d}°`, { 'text-anchor': 'start' }) : '')); o.push(small(352, 33, 'horizon at 0°, to scale')); return o;
    },
    say: (p) => (!p.shown ? 'The Sun is not to be seen yet.' : !p.up ? 'The whole Sun is below the horizon. Its light comes round, and a part of it is seen above.' : `The Sun is seen ${num((p.seen - p.a) * 60, 0)} minutes of arc higher than it stands.`),
    table: ['What', 'Truly', 'As seen'], rows: (p) => { const f = (v) => dms(v); const g = (v) => (v < 0 ? 'hidden' : dms(v)); return [['Upper edge', f(p.a + HALFSUN), g(p.high)], ['Centre', f(p.a), g(p.seen)], ['Lower edge', f(p.a - HALFSUN), g(p.low)]]; },
    summary: ['At the left his drawing: the Earth, the air about it, the eye at A. Light goes faster in the upper air, the wave CA leans, and the Sun, which stands in the line AE, is seen in the line AF. At the right the horizon to scale. The dashed circle is where the Sun stands; the yellow one is where it is seen, about half a degree higher and a little flattened. So it is seen whole when it has not yet risen.', 'A la izquierda, su dibujo: la Tierra, el aire a su alrededor, el ojo en A. La luz va más aprisa en el aire alto, la onda CA se inclina, y el Sol, que está en la línea AE, se ve en la línea AF. A la derecha, el horizonte a escala. El círculo punteado es donde está el Sol; el amarillo, donde se ve: medio grado más alto y algo aplanado. Por eso se le ve cuando aún no ha salido.'],
    plates: [['at-the-horizon', {}, 'The Sun is truly below the horizon.', 'El Sol está en realidad bajo el horizonte.'], ['not-yet', { a: -1.1 }, 'Not to be seen yet.', 'Todavía no se ve.'], ['risen', { a: 1.5 }, 'Risen: the difference grows smaller.', 'Ya salió: la diferencia disminuye.']],
  });

  // ---- The channel. The same shape as `acceptFigureChannel` in the figure kit, in plain JavaScript. ----

  function acceptFigureChannel(scope, handlers) {
    const listener = (event) => {
      const { data, source, ports } = event;
      if (source !== scope.parent || ports.length !== 1) return;
      if (data?.type !== 'nauta-press:figure-channel' || data.protocol !== 1) return;
      scope.removeEventListener('message', listener);
      const port = ports[0];
      const send = (method, params) => port.postMessage({ jsonrpc: '2.0', method, params });
      const channel = {
        resize: (params) => send('host:resize', params),
        stateChanged: (params) => send('figure:stateChanged', params),
        captureReady: (params) => send('figure:captureReady', params),
        navigateRef: (params) => send('host:navigateRef', params),
      };
      port.onmessage = ({ data: message }) => {
        if (message?.jsonrpc !== '2.0') return;
        if (message.method === 'figure:init') handlers.onInit(message.params, channel);
        else if (message.method === 'figure:setState') handlers.onSetState(message.params, channel);
      };
    };
    scope.addEventListener('message', listener);
  }

  // ---- What every figure of these editions shares: controls, steps, motion and the report to the page. ----

  const root = document.documentElement;
  const drawing = document.getElementById('drawing');
  const controls = document.getElementById('controls');
  // What the figure says of its state, in the reader's language. A plate serves every language, so it carries letters and no words.
  const said = document.createElement('p');
  said.id = 'said';
  if (FIGURE.says) drawing.after(said);
  const state = { ...FIGURE.defaults };
  let lang = root.lang in FIGURE.text ? root.lang : Object.keys(FIGURE.text)[0];
  let t = FIGURE.text[lang];
  let still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let capturing = false;
  let channel = null;
  let playing = 0;
  let frame = 0;
  const widgets = [];

  const top = (key) => (FIGURE.max?.[key] ? FIGURE.max[key](state) : Infinity);
  function settle() {
    for (const key of Object.keys(FIGURE.max ?? {})) state[key] = Math.min(state[key], top(key));
  }

  function draw(seen = state, phase = 1) {
    drawing.innerHTML = FIGURE.draw(seen, t, phase, FIGURE.from);
    drawing.setAttribute('aria-label', FIGURE.say(state, t));
    if (FIGURE.says) said.textContent = FIGURE.say(state, t);
  }

  function show() {
    draw();
    for (const w of widgets) w();
    if (FIGURE.fits) fit();
  }

  /** For a figure whose controls come and go: it asks the page for the height that its content takes. */
  function fit() {
    if (!channel) return;
    const [w, h] = FIGURE.size;
    drawing.style.maxHeight = `${Math.round(h * 1.3)}px`;
    delete root.dataset.tight;
    const parts = [...drawing.parentElement.children].filter((e) => e !== drawing);
    const tall = Math.ceil(Math.min((drawing.clientWidth * h) / w, h * 1.3) + parts.reduce((sum, e) => sum + e.offsetHeight, 0) + 8);
    if (Math.abs(tall - innerHeight) > 4) channel.resize({ heightPx: tall });
    // A page gives a figure its least height, except in a guide on a small screen: there the drawing and its steps come first.
    if (innerHeight < FIGURE.minHeightPx) root.dataset.tight = '';
  }

  function report(announce) {
    channel?.stateChanged({
      params: { ...state },
      tableRows: FIGURE.rows(state, t),
      ...(announce ? { liveAnnouncement: FIGURE.say(state, t) } : {}),
    });
  }

  /** Moves to a new state: at once, or drawing what lies between when the reader has not asked for stillness. */
  function go(changes, announce = true) {
    const before = { ...state };
    Object.assign(state, changes);
    settle();
    cancelAnimationFrame(frame);
    const glide = (FIGURE.glide ?? []).filter((k) => typeof state[k] === 'number' && before[k] !== state[k]);
    if (still || capturing || glide.length === 0) show();
    else {
      for (const w of widgets) w();
      const start = performance.now();
      const long = FIGURE.glideMs ?? 700;
      const tick = (now) => {
        // The first frame can carry a time from just before the start: a motion never goes back beyond where it began.
        const p = Math.min(1, Math.max(0, now - start) / long);
        const e = 1 - (1 - p) ** 3;
        const seen = { ...state };
        for (const k of glide) seen[k] = before[k] + (state[k] - before[k]) * e;
        draw(p < 1 ? seen : state, p);
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    report(announce);
  }

  function stop() {
    clearInterval(playing);
    playing = 0;
  }

  const el = (name, props = {}, ...inside) => {
    const e = Object.assign(document.createElement(name), props);
    e.append(...inside);
    return e;
  };

  const MAKE = {
    range(c) {
      const words = el('span');
      const input = el('input', { type: 'range', min: String(c.min), step: String(c.step ?? 1) });
      input.oninput = () => { stop(); cancelAnimationFrame(frame); state[c.key] = Number(input.value); settle(); show(); report(false); };
      input.onchange = () => report(true);
      widgets.push(() => {
        input.max = String(Math.min(c.max ?? Infinity, top(c.key)));
        input.value = String(state[c.key]);
        words.textContent = c.label(t, state);
        input.setAttribute('aria-valuetext', c.value ? c.value(t, state) : String(state[c.key]));
      });
      return el('label', { className: 'range' }, words, input);
    },
    select(c) {
      const words = el('span');
      const input = el('select');
      input.onchange = () => { stop(); go({ [c.key]: input.value, ...(typeof c.also === 'function' ? c.also(input.value) : c.also ?? {}) }); };
      widgets.push(() => {
        const list = c.options(t);
        if (input.options.length !== list.length || input.options[0].textContent !== list[0][1]) input.replaceChildren(...list.map(([value, label]) => el('option', { value }, label)));
        input.value = String(state[c.key]);
        words.textContent = c.label(t);
      });
      return el('label', {}, words, input);
    },
    check(c) {
      const words = el('span');
      const input = el('input', { type: 'checkbox' });
      input.onchange = () => { stop(); go({ [c.key]: input.checked }); };
      widgets.push(() => { input.checked = state[c.key]; words.textContent = c.label(t); });
      return el('label', {}, input, words);
    },
    steps(c) {
      const back = el('button', { type: 'button' });
      const next = el('button', { type: 'button' });
      const run = el('button', { type: 'button' });
      const count = el('span', { className: 'count' });
      const last = () => Math.min(c.max ?? Infinity, top(c.key));
      back.onclick = () => { stop(); if (state[c.key] > 0) go({ [c.key]: Math.ceil(state[c.key]) - 1 }); };
      next.onclick = () => { stop(); go({ [c.key]: state[c.key] >= last() ? 0 : Math.floor(state[c.key]) + 1 }); };
      run.onclick = () => {
        if (playing) { stop(); show(); report(true); return; }
        const forward = () => {
          if (state[c.key] >= last()) { stop(); show(); report(true); return; }
          go({ [c.key]: Math.floor(state[c.key]) + 1 }, false);
        };
        if (state[c.key] >= last()) go({ [c.key]: 0 }, false);
        playing = setInterval(forward, c.everyMs ?? 1100);
        forward();
      };
      widgets.push(() => {
        back.textContent = c.words(t).back;
        next.textContent = state[c.key] >= last() ? c.words(t).again : c.words(t).next;
        run.textContent = playing ? c.words(t).stop : c.words(t).run;
        back.setAttribute('aria-disabled', String(state[c.key] <= 0));
        run.hidden = still;
        count.textContent = c.words(t).count(state[c.key], last());
      });
      return el('div', { className: 'steps' }, back, next, run, count);
    },
    list(c) {
      const box = el('ol', { className: 'list' });
      widgets.push(() => {
        const items = c.items(t, state);
        while (box.children.length > items.length) box.lastChild.remove();
        items.forEach((item, i) => {
          if (!box.children[i]) {
            const b = el('button', { type: 'button' });
            b.onclick = () => { stop(); const to = c.to(state, i); if (to) go(to); };
            box.append(el('li', {}, b));
          }
          const b = box.children[i].firstChild;
          b.textContent = item.words;
          b.setAttribute('aria-pressed', String(item.taken));
        });
      });
      return box;
    },
    note(c) {
      const words = el('p', { className: 'note' });
      widgets.push(() => { words.textContent = c.when && !c.when(state) ? '' : c.text(t, state); });
      return words;
    },
    act(c) {
      const b = el('button', { type: 'button' });
      b.onclick = () => { stop(); const to = c.to(state); if (to) go(to); };
      widgets.push(() => { b.textContent = c.label(t, state); b.setAttribute('aria-disabled', String(!c.to(state))); });
      return b;
    },
    goto(c) {
      const b = el('button', { type: 'button' });
      b.onclick = () => { const to = c.to(state); if (to) channel?.navigateRef({ targetNodeId: to }); };
      widgets.push(() => { b.hidden = !channel || !c.to(state); b.textContent = c.label(t, state); });
      return b;
    },
  };

  function write() {
    document.title = t.title;
    root.lang = lang;
  }

  controls.append(...FIGURE.controls.map((c) => {
    const made = MAKE[c.type](c);
    if (c.when) widgets.push(() => { made.hidden = !c.when(state); });
    return made;
  }));
  FIGURE.wire?.({ drawing, state, go, stop, show, report: () => report(true), still: () => still });
  write();
  show();

  acceptFigureChannel(window, {
    onInit(params, opened) {
      channel = opened;
      if (params.locale in FIGURE.text) lang = params.locale;
      t = FIGURE.text[lang];
      capturing = params.mode === 'capture';
      still = still || params.reducedMotion === true;
      root.dataset.theme = params.theme;
      Object.assign(state, params.initialParams);
      settle();
      write();
      show();
      if (FIGURE.fits) { fit(); addEventListener('resize', fit); }
      else channel.resize({ heightPx: document.querySelector('main').scrollHeight });
      report(false);
    },
    onSetState(params) {
      stop();
      go(params.params, !capturing);
      if (capturing && params.stepId) channel.captureReady({ plateId: params.stepId, svgMarkup: new XMLSerializer().serializeToString(drawing) });
    },
  });

})();
