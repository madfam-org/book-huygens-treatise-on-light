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
