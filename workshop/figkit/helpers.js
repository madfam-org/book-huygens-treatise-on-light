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
