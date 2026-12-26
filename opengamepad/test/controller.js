// From a browser gamepad to named controls, and from those to the tape. No page needed.
const STANDARD = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'BACK', 'START', 'L3', 'R3', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'GUIDE'];
const CONTROLS = ['LT', 'LB', 'LS', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'L3', 'BACK', 'GUIDE', 'START', 'Y', 'X', 'B', 'A', 'RS', 'R3', 'RB', 'RT'];
/** What the guide asks, in order: every button, then each stick to the right and down. */
const LESSON = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'BACK', 'START', 'GUIDE', 'UP', 'RIGHT', 'DOWN', 'LEFT', 'L3', 'R3', 'lx', 'ly', 'rx', 'ry'];

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const none = () => ({ v: Object.fromEntries(STANDARD.map(id => [id, 0])), lx: 0, ly: 0, rx: 0, ry: 0 });

/** Buttons 0..1, sticks -1..1. Browsers put in order only the pads they know: [map] is what the guide learnt for another one. */
function read(pad, map) {
  if (map) return apply(pad, map);
  // Our pad over Bluetooth, as Chrome and Edge number it.
  const ours = pad.mapping !== 'standard' && /opengamepad/i.test(pad.id) && pad.axes.length === 10;
  const s = none(), a = pad.axes;
  STANDARD.forEach((id, i) => { s.v[id] = pad.buttons[i]?.value ?? 0; });
  s.lx = a[0] ?? 0; s.ly = a[1] ?? 0; s.rx = a[2] ?? 0; s.ry = a[3] ?? 0;
  if (ours) {
    const half = x => (x + 1) / 2;
    s.ry = a[5];
    // Triggers on 6 and 7; up to 1.7.0 on 4 and 3. Everything is 0 before the first touch.
    if (a[6] || a[7]) { s.v.LT = half(a[6]); s.v.RT = half(a[7]); }
    else if (a[3] || a[4]) { s.v.LT = half(a[4]); s.v.RT = half(a[3]); }
    ['UP', 'RIGHT', 'DOWN', 'LEFT'].forEach((id, i) => { s.v[id] = hat(a[9], i * 2); });
  }
  s.kind = ours ? 'bluetooth' : pad.mapping === 'standard' ? 'standard' : 'unknown';
  return s;
}

/** Hat switch: 8 steps clockwise from -1 (up) to 1 (up left), beyond 1 at rest. A diagonal presses both sides. */
function hat(value, step) {
  if (value > 1.05) return 0;
  const d = Math.abs(Math.round((value + 1) * 3.5) - step);
  return +(Math.min(d, 8 - d) <= 1);
}

function apply(pad, map) {
  const s = none();
  for (const [id, m] of Object.entries(map)) {
    const x = m.b !== undefined ? pad.buttons[m.b]?.value ?? 0 : pad.axes[m.a] ?? m.from;
    const v = m.b !== undefined ? x : m.hat !== undefined ? hat(x, m.hat) : (x - m.from) / (m.to - m.from);
    if (/^[lr][xy]$/.test(id)) s[id] = clamp(v, -1, 1); else s.v[id] = clamp(v, 0, 1);
  }
  s.kind = 'learnt';
  return s;
}

/** Learns a pad: asks one control at a time and notes what moved. */
class Lesson {
  constructor() { this.map = {}; this.i = 0; this.rest = null; this.still = null; this.move = null; }
  get ask() { return LESSON[this.i]; }
  skip() { this.i++; this.rest = null; this.move = null; }
  /** True when the answer to [ask] arrived. */
  add(time, pad) {
    if (!this.ask) return false;
    const now = [...pad.buttons.map(b => b.value), ...pad.axes], n = pad.buttons.length;
    if (!this.rest) { // everything released and still for a moment
      if (!this.still || now.some((x, i) => Math.abs(x - this.still.now[i]) > .05) || now.slice(0, n).some(x => x > .5)) this.still = { time, now };
      else if (time - this.still.time > 150) this.rest = now;
      return false;
    }
    const far = now.map((x, i) => Math.abs(x - this.rest[i]));
    if (!this.move) { if (far.some(d => d > .5)) this.move = { time, far, now }; return false; }
    far.forEach((d, i) => { if (d > this.move.far[i]) { this.move.far[i] = d; this.move.now[i] = now[i]; } });
    if (time - this.move.time < 120) return false;
    const best = from => this.move.far.reduce((b, d, i) => (from(i) && d > .5 && d > (this.move.far[b] ?? 0) ? i : b), -1);
    const stick = /^[lr][xy]$/.test(this.ask), axis = best(i => i >= n), button = best(i => i < n);
    // A trigger that is both a button and an axis is read from the axis, which is gradual.
    const use = stick || /T$/.test(this.ask) ? (axis >= 0 ? axis : stick ? -1 : button) : (button >= 0 ? button : axis);
    if (use < 0) { this.move = null; return false; }
    const from = this.rest[use], to = this.move.now[use];
    this.map[this.ask] = use < n ? { b: use } : from > 1.05 ? { a: use - n, hat: Math.round((to + 1) * 3.5) } : { a: use - n, from, to: Math.sign(to - from) };
    this.skip();
    return true;
  }
}

const level = (s, id) => id === 'LS' ? Math.min(1, Math.hypot(s.lx, s.ly)) : id === 'RS' ? Math.min(1, Math.hypot(s.rx, s.ry)) : s.v[id];
const threshold = id => id === 'LS' || id === 'RS' ? .15 : id === 'LT' || id === 'RT' ? .03 : .5;

/** Every press with its start, end and course. It stops by itself [idle] ms after the last one, so a macro stays there to read. */
class Tape {
  constructor(idle = 1500) { this.idle = idle; this.clear(); }
  clear() { this.presses = []; this.open = {}; this.now = 0; this.last = null; this.seen = -Infinity; this.run = 0; }
  add(time, s) {
    const dt = this.last === null ? 0 : time - this.last;
    this.last = time;
    const on = CONTROLS.filter(id => level(s, id) > threshold(id));
    const stopped = this.now - this.seen > this.idle;
    if (on.length && stopped) { this.run++; if (this.presses.length) this.now += 300; }
    else if (!stopped) this.now += dt;
    if (on.length || Object.keys(this.open).length) this.seen = this.now;
    for (const id of CONTROLS) {
      const l = level(s, id), p = this.open[id];
      if (on.includes(id)) {
        const q = p ?? (this.open[id] = { id, run: this.run, start: this.now, end: null, line: [] });
        if (!p) this.presses.push(q);
        const [x, y] = id === 'LS' ? [s.lx, s.ly] : id === 'RS' ? [s.rx, s.ry] : [0, 0], z = q.line.at(-1);
        if (!z || z[1] !== l || z[2] !== x || z[3] !== y) q.line.push([this.now, l, x, y]);
      } else if (p) { p.end = this.now; delete this.open[id]; }
    }
    if (this.presses.length > 2000) this.presses.splice(0, 500);
  }
  /** The last sequence: keys pressed together (within 20 ms) and the pauses between one and the next. */
  steps(run = this.run) {
    const out = []; let end = null, group = null;
    for (const p of this.presses.filter(p => p.run === run)) {
      if (group && p.start - group.start <= 20) group.keys.push(p);
      else {
        if (end !== null) out.push({ wait: Math.round(p.start - end) });
        out.push(group = { start: p.start, keys: [p] });
      }
      end = Math.max(end ?? 0, p.end ?? this.now);
    }
    return out;
  }
}
if (typeof module !== 'undefined') module.exports = { read, Lesson, LESSON, Tape };
