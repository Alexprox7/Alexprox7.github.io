// The two short games without the page: the band and the flock. Seconds, and the same 800x450 stage as game.js.
/** What they share: curtain, pause, end, and which controls you have used. */
class Show {
  constructor() { this.state = 'curtain'; this.used = new Set(); this.events = []; this.was = rest(); this.reset(); }
  say(name, id) { this.events.push({ name, id }); }
  step(dt, v) {
    const down = PAD.filter(id => v[id] > .5 && !(this.was[id] > .5));
    // A stick counts as pressed when it is pushed out, and again only after it has come back.
    for (const [id, x, y] of [['LS', 'lx', 'ly'], ['RS', 'rx', 'ry']]) { const l = Math.hypot(v[x], v[y]); if (l > .6 && !this.out?.[id]) down.push(id); (this.out ??= {})[id] = l > (this.out[id] ? .4 : .6); }
    for (const id of down) this.used.add(id);
    const hit = id => down.includes(id);
    if (this.state === 'curtain') { if (hit('START')) { this.state = 'play'; this.say('start'); } }
    else if (this.state === 'pause') { if (hit('START')) this.state = 'play'; }
    else if (this.state === 'end') { this.end += dt; if (hit('BACK')) { this.reset(); this.state = 'play'; this.say('start'); } }
    else if (hit('START')) this.state = 'pause';
    else { this.time += dt; this.play(dt, v, down); }
    this.was = { ...v };
  }
  finish() { this.state = 'end'; this.end = 0; this.say('win'); }
}

/* ---------- The band ---------- */
const BEAT = .6, LATE = .2, LONG = 1.7; // seconds, but LONG is in beats; a press LATE early or late still counts, so a slow connection can play too
const SEAT = { A: 'A', B: 'B', X: 'X', Y: 'Y', LB: 'cymbals', RB: 'cymbals', LT: 'horn', RT: 'horn', UP: 'box', DOWN: 'box', LEFT: 'box', RIGHT: 'box', L3: 'drum', R3: 'drum', BACK: 'drum', LS: 'nub', RS: 'nub' };
// One word a beat, '.' is a rest, '+' is together, '-' after a name holds it for two beats. New players join a few bars at a time.
const TUNE = `. . . . A . A . B . B . X . X . Y . Y . A B X Y Y X B A
LB . RB . LB RB LB RB A LB X RB B LB Y RB
LT- . RT- . A LT- . X RT- . B Y
UP . RIGHT . DOWN . LEFT . UP A RIGHT B DOWN X LEFT Y
L3 . R3 . L3 A R3 X LS . RS . LS Y RS B BACK . LB RB
UP+Y . DOWN+A . LEFT+X . RIGHT+B . LB+RB . LT+RT . A B X Y UP+Y RIGHT+B DOWN+A . LB+RB . . .`.split(/\s+/);

class Band extends Show {
  reset() {
    Object.assign(this, { id: 'band', time: 0, end: 0, awake: new Set(), sung: {}, streak: 0, best: 0, last: -1 });
    this.notes = TUNE.flatMap((w, b) => w === '.' ? [] : [{ b, long: w.endsWith('-'), keys: w.replace('-', '').split('+').map(id => ({ id, got: 0 })), done: 0, miss: 0 }]);
  }
  get beat() { return this.time / BEAT; }
  get right() { return this.notes.filter(n => n.done).length; }
  score() { return [['notes', this.right + '/' + this.notes.length], ['streak', this.best]]; }
  play(dt, v, down) {
    const count = (n, id) => { n.done = this.time; this.best = Math.max(this.best, ++this.streak); this.say('good', id); };
    for (const id of ['LT', 'RT']) if (this.was[id] > .5 && !(v[id] > .5)) this.say('let', id);
    for (const id of down) {
      if (id === 'START') continue;
      this.say('note', id); this.sung[SEAT[id]] = this.time; // it always sounds, in time or not
      const n = this.notes.find(n => !n.done && !n.miss && Math.abs(n.b * BEAT - this.time) <= LATE && n.keys.some(k => k.id === id && !k.got));
      if (!n) continue;
      n.keys.find(k => k.id === id).got = this.time; this.awake.add(SEAT[id]);
      if (!n.long && n.keys.every(k => k.got)) count(n, id);
    }
    // A long note counts when it has been held to its end, not when it is pressed.
    for (const n of this.notes) if (n.long && n.keys[0].got && !n.done && !n.miss) {
      const [{ id }] = n.keys, left = (n.b + LONG) * BEAT - this.time;
      if (v[id] > .5 ? left <= 0 : left <= LATE) count(n, id); else if (!(v[id] > .5)) { n.miss = this.time; this.streak = 0; }
    }
    for (const n of this.notes) if (!n.done && !n.miss && !(n.long && n.keys[0].got) && this.time > n.b * BEAT + LATE) { n.miss = this.time; this.streak = 0; }
    const half = Math.floor(this.beat * 2); if (half !== this.last) { this.last = half; this.say('beat', half); }
    if (this.beat > TUNE.length) this.finish();
  }
}

/* ---------- The flock ---------- */
const NUB = { x: 400, y: 300 }, REACH = .24, LOWEST = 232; // where the balls leave, how far off you may aim, how low the birds may come
const WAVES = ['A B X Y,X Y A B', 'LB LT RT RB,A X B Y', 'UP LEFT RIGHT DOWN,LB X Y RB', 'L3 DOWN R3 BACK,A LEFT Y RT', 'A LB X RT Y,DOWN B LT R3 UP', 'LB+RB LT+RT RIGHT+B UP+Y LEFT+X'];

class Flock extends Show {
  reset() { Object.assign(this, { id: 'flock', time: 0, end: 0, aim: 0, wave: -1, birds: [], shots: [], pecks: 0, empty: 0, duck: 0, joy: 0, t: 0, low: 0, hand: 'l', stick: { l: { x: 0, y: 0, still: 9 }, r: { x: 0, y: 0, still: 9 } } }); this.next(); }
  next() {
    if (++this.wave >= WAVES.length) return this.wave = WAVES.length;
    this.t = 0; this.low = 0; const big = this.wave === WAVES.length - 1;
    this.birds = big ? [{ big, list: WAVES[this.wave].split(' '), k: 0, out: 0 }] : WAVES[this.wave].split(',').flatMap((row, r) => row.split(' ').map((key, c, a) => ({ key, c: c - (a.length - 1) / 2, r, out: 0 })));
    this.say('wave');
  }
  /** Where a bird is: they come in from above, sway together and sink slowly. */
  at(b) {
    const y = 96 - 260 * Math.max(0, 1 - this.t / 1.1) ** 2 + this.low;
    return b.big ? [400 + Math.sin(this.t * .7) * 190, y + 34] : [400 + b.c * 132 + Math.sin(this.t * .9) * 62, y + (1 - b.r) * 84];
  }
  angle(b) { const [x, y] = this.at(b); return Math.atan2(x - NUB.x, NUB.y - y); }
  score() { return [['pecks', this.pecks], ['empty', this.empty]]; }
  play(dt, v, down) {
    this.t += dt; this.duck = Math.max(0, this.duck - dt); this.joy = Math.max(0, this.joy - dt);
    // Either stick aims. The one that is moving keeps the aim; once it stops, the other can have it. Let go, Nub stays where he is.
    const out = h => Math.hypot(v[h + 'x'], v[h + 'y']) > .3, other = this.hand === 'l' ? 'r' : 'l';
    for (const h of ['l', 'r']) { const q = this.stick[h], x = v[h + 'x'], y = v[h + 'y']; q.still += dt; if (Math.hypot(x - q.x, y - q.y) > .08) { q.x = x; q.y = y; q.still = 0; } }
    if (out(other) && (!out(this.hand) || this.stick[this.hand].still > .25 && this.stick[other].still < .1)) this.hand = other;
    if (out(this.hand)) { const to = Math.max(-1.25, Math.min(1.25, Math.atan2(v[this.hand + 'x'], Math.max(.15, -v[this.hand + 'y'])))); this.aim += (to - this.aim) * Math.min(1, dt * 11); }
    const free = this.birds.filter(b => !b.out && !b.shot), ready = this.t > .7;
    const near = (list, reach) => list.map(b => [Math.abs(this.angle(b) - this.aim), b]).filter(q => q[0] < reach).sort((a, b) => a[0] - b[0])[0]?.[1];
    const fire = b => { b.shot = true; this.shots.push({ b, p: 0 }); this.say('throw'); };
    if (ready && free[0]?.big) { // two keys at once, whichever came first
      const b = free[0], ks = b.list[b.k].split('+');
      if (ks.every(k => v[k] > .5) && ks.some(k => down.includes(k))) { if (near([b], .4)) fire(b); else this.lose(); }
    } else if (ready) for (const id of down) {
      if (id === 'START' || id === 'LS' || id === 'RS') continue;
      const b = near(free.filter(b => b.key === id), REACH); if (b) fire(b); else this.lose();
    }
    for (const s of this.shots) if (s.b) { s.p += dt * 6; if (s.p >= 1) { this.scare(s.b); s.b = null; } } else { s.x += s.vx * dt; s.y += s.vy * dt; }
    this.shots = this.shots.filter(s => s.b || s.vx !== undefined && s.y > -20);
    for (const b of this.birds) { if (b.out) b.out += dt; if (b.hurt) b.hurt = Math.max(0, b.hurt - dt); }
    this.low += dt * (this.wave === WAVES.length - 1 ? 5 : 6.5);
    if (this.birds.some(b => !b.out && this.at(b)[1] > LOWEST)) { this.pecks++; this.duck = .8; this.low = -30; this.say('ouch'); }
    if (this.birds.every(b => b.out > .8)) { this.next(); if (this.wave === WAVES.length) this.finish(); }
  }
  lose() { this.empty++; this.shots.push({ x: NUB.x + Math.sin(this.aim) * 40, y: NUB.y - Math.cos(this.aim) * 40, vx: Math.sin(this.aim) * 560, vy: -Math.cos(this.aim) * 560 }); this.say('empty'); }
  scare(b) { b.shot = false; this.joy = .5; if (b.big && ++b.k < b.list.length) { b.hurt = .35; this.low = Math.max(-20, this.low - 16); this.say('bonk'); } else { b.out = .001; this.say(b.big ? 'bossdown' : 'pop'); } }
}
if (typeof module !== 'undefined') module.exports = { Band, Flock, BEAT, LONG, TUNE, WAVES };
