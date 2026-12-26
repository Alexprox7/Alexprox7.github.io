// The game without the page: level, moves, rules. Units are pixels of an 800x450 stage, seconds, y down.
const VW = 800, VH = 450, GY = 360, LEN = 8220;
const RUN = 270, GRAV = 1900, JUMP = 640, DASH = 640, DASH_T = .2, UPRIGHT = 74, LOW = 48, HALF = 17;
const PAD = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'BACK', 'START', 'L3', 'R3', 'UP', 'DOWN', 'LEFT', 'RIGHT'];
const ARENA = [6980, 7780];

const stageMap = () => ({
  solids: [
    ...[[-60, 920], [1050, 1250], [1500, 2760], [3520, 5370], [6030, 6140], [6720, LEN + 60]].map(([a, b]) => ({ t: 'floor', x: a, y: GY, w: b - a, h: 140 })),
    { t: 'block', x: 460, y: GY - 60, w: 80, h: 60 }, { t: 'block', x: 620, y: GY - 104, w: 130, h: 104 },
    { t: 'paper', x: 1720, y: -200, w: 16, h: GY + 200 },
    { t: 'slab', x: 1980, y: 110, w: 190, h: GY - 56 - 110 },
    { t: 'spring', x: 2440, y: GY - 22, w: 74, h: 22 }, { t: 'wall', x: 2560, y: 170, w: 80, h: GY - 170 },
    { t: 'sun', x: 2800, y: 330, w: 130, h: 16 }, { t: 'moon', x: 3010, y: 300, w: 130, h: 16 }, { t: 'sun', x: 3215, y: 275, w: 130, h: 16 }, { t: 'moon', x: 3390, y: 215, w: 90, h: 16 },
    { t: 'sun', x: 5845, y: 335, w: 130, h: 16 },
    { t: 'gate', x: 3900, y: -200, w: 30, h: GY + 200 }, { t: 'door', x: 4270, y: 90, w: 44, h: GY - 90, turn: 0 },
    { t: 'crate', x: 4510, y: GY - 64, w: 64, h: 64 }, { t: 'crate', x: 4510, y: GY - 128, w: 64, h: 64 }, { t: 'crate', x: 4510, y: GY - 192, w: 64, h: 64 },
    { t: 'wall', x: 4920, y: 148, w: 60, h: GY - 148 }, { t: 'wall', x: 4796, y: 256, w: 126, h: 24 },
    { t: 'lift', x: 4794, y: GY, w: 120, h: 14, vx: 0, vy: 0, box: [4610, 5290, 124, GY] },
  ],
  wires: [{ x: 5340, y: 205, x2: 5820, y2: 245 }],
  fans: [{ x: 6220, w: 120 }, { x: 6490, w: 120 }],
  targets: [{ x: 3770, y: 104, r: 26, hit: false }],
  foes: [[1540, 1690], [2210, 2400], [3570, 3720], [5040, 5320], [6760, 6920]].map(([a, b]) => ({ x: (a + b) / 2, y: GY, a, b, v: 55, dead: 0 })),
  coins: [[500, 260], [685, 190], [985, 235], [1375, 215], [1880, 325], [2075, 330], [2300, 230], [2600, 60], [3075, 180], [3280, 150], [3435, 90], [4650, 240], [4860, 90], [5620, 290], [6280, 110], [6550, 110], [6840, 230]].map(([x, y]) => ({ x, y, got: 0 })),
  spots: [120, 1090, 1540, 1800, 2230, 2690, 3560, 3960, 4350, 4620, 5040, 5270, 6070, 6760, 7840],
  // painted hints: they ask nothing and stop nobody. '+' is together, '>' is one after the other
  signs: [[330, 235, 'A'], [1150, 210, 'A>B'], [1660, 210, 'B'], [1915, 235, 'L3'], [2360, 170, 'A>Y'], [2700, 250, 'RB', 'sun'], [2960, 190, 'LB', 'moon'], [3650, 215, 'LS+X'], [4110, 215, 'TURN'], [4420, 170, 'R3>X'], [4720, 165, 'PAD'], [5280, 235, 'A>LT'], [5900, 235, 'RB', 'sun'], [6085, 215, 'A>RT']],
});

class Game {
  constructor() { this.state = 'curtain'; this.used = new Set(); this.reset(); }
  reset() {
    Object.assign(this, stageMap(), { time: 0, night: false, balls: [], bits: [], drops: [], events: [], falls: 0, hits: 0, boss: null, shake: 0, spot: 0, was: {}, cam: 0, end: 0 });
    this.p = { x: 120, y: GY, vx: 0, vy: 0, h: UPRIGHT, face: 1, ground: true, on: null, coyote: 0, want: 0, dash: 0, canDash: true, slam: false, low: false, wire: null, glide: false, stun: 0, safe: 0, cool: 0, big: false, gone: 0, key: '', keyT: 0, aim: [1, 0], air: 0, under: null, dial: null };
  }
  get coinsGot() { return this.coins.filter(c => c.got).length; }
  solid(s) { return !s.gone && (s === this.p?.under || this.lit(s)); }
  lit(s) { return (s.t !== 'sun' || !this.night) && (s.t !== 'moon' || this.night); }
  thin(s) { return s.t === 'sun' || s.t === 'moon' || s.t === 'lift'; }
  hitting(s, x, y, h) { return x + HALF > s.x && x - HALF < s.x + s.w && y > s.y && y - h < s.y + s.h; }
  say(name, x = this.p.x, y = this.p.y) { this.events.push({ name, x, y }); }
  puff(n, x, y, c, v = 160) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + n; this.bits.push({ x, y, vx: Math.cos(a) * v * (.5 + (i * 7 % 5) / 8), vy: Math.sin(a) * v - 60, t: .5 + (i % 3) * .1, c, r: 4 + i % 4 }); } }

  /** [v]: buttons 0..1 by name, lx ly rx ry -1..1. Triggers may be plain on/off: nothing asks for half a press. */
  step(dt, v) {
    const hit = id => v[id] > .5 && !(this.was[id] > .5);
    for (const id of PAD) if (v[id] > .5) this.used.add(id);
    if (Math.hypot(v.lx, v.ly) > .5) this.used.add('LS');
    if (Math.hypot(v.rx, v.ry) > .5) this.used.add('RS');
    if (this.state === 'curtain') { if (hit('START')) { this.state = 'play'; this.say('start'); } }
    else if (this.state === 'pause') { if (hit('START')) this.state = 'play'; }
    else if (this.state === 'end') { this.end += dt; if (hit('BACK')) { this.reset(); this.state = 'play'; this.say('start'); } }
    else if (hit('START')) this.state = 'pause';
    else { if (hit('BACK') && !this.p.gone) this.back(); this.play(dt, v, hit); }
    this.was = { ...v };
  }

  back() { this.p.gone = .001; this.say('splash'); }

  play(dt, v, hit) {
    const p = this.p; this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 3);
    if (hit('LB') && !this.night) { this.night = true; this.say('night'); }
    if (hit('RB') && this.night) { this.night = false; this.say('day'); }
    this.moveLift(dt, v);
    if (p.gone) { p.gone += dt; if (p.gone > .55) this.respawn(); }
    else this.movePlayer(dt, v, hit);
    this.things(dt);
    if (this.boss) this.fight(dt);
    const at = this.boss && !this.boss.won ? ARENA[0] : Math.min(LEN - VW, Math.max(0, p.x - 340 + p.face * 50));
    this.cam += (at - this.cam) * Math.min(1, dt * 5);
  }

  respawn() {
    const p = this.p;
    Object.assign(p, { x: this.spots[this.spot], y: GY, vx: 0, vy: 0, gone: 0, dash: 0, slam: false, low: false, h: UPRIGHT, wire: null, stun: 0, safe: 1, ground: true, on: null });
    this.drops = [];
  }

  /** It picks up speed and slows down like something heavy: [travel] speeds, held by the box and the wall. */
  moveLift(dt, v) {
    const p = this.p, near = (a, b, d) => a + Math.max(-d, Math.min(d, b - a));
    for (const s of this.solids) if (s.t === 'lift' && Math.abs(p.x - s.x) < 700) {
      const [x0, x1, y0, y1] = s.box, old = [s.x, s.y], hits = (a, b, c, d) => this.solids.some(o => o.t === 'wall' && a < o.x + o.w && b > o.x && c < o.y + o.h && d > o.y),
        free = () => !hits(s.x, s.x + s.w, s.y, s.y + s.h) && !(p.on === s && hits(p.x - HALF, p.x + HALF, s.y - p.h + 1, s.y));
      s.vx = near(s.vx, ((v.RIGHT > .5) - (v.LEFT > .5)) * 260, 900 * dt); s.vy = near(s.vy, ((v.DOWN > .5) - (v.UP > .5)) * 240, 900 * dt);
      s.x = Math.min(x1 - s.w, Math.max(x0, s.x + s.vx * dt)); if (!free()) s.x = old[0]; if (s.x === old[0]) s.vx = 0;
      s.y = Math.min(y1, Math.max(y0, s.y + s.vy * dt)); if (!free()) s.y = old[1]; if (s.y === old[1]) s.vy = 0;
      if (p.on === s) { const dx = s.x - old[0]; if (!hits(p.x + dx - HALF, p.x + dx + HALF, s.y - p.h + 1, s.y)) p.x += dx; p.y = s.y; } // against a wall it slides under you
    }
  }

  movePlayer(dt, v, hit) {
    const p = this.p, tick = k => { p[k] = Math.max(0, p[k] - dt); };
    ['stun', 'safe', 'cool', 'coyote', 'want', 'keyT'].forEach(tick);
    for (const id of ['A', 'B', 'X', 'Y']) if (hit(id)) { p.key = id; p.keyT = .35; }
    // The left stick walks and points: eight ways, straight up stops you, down only in the air.
    const eight = Math.hypot(v.lx, v.ly) > .45 ? Math.round(Math.atan2(v.ly, v.lx) / (Math.PI / 4)) : null, up = eight === -2;
    const lx = Math.abs(v.lx) > .2 && !p.stun && !(up && p.ground) ? Math.sign(v.lx) * Math.min(1, Math.abs(v.lx) * 1.42) : 0;
    const [a, b] = eight === null ? [p.face, 0] : [Math.round(Math.cos(eight * Math.PI / 4)), Math.round(Math.sin(eight * Math.PI / 4))], l = Math.hypot(a, b);
    p.aim = b > 0 && p.ground ? [a || p.face, 0] : [a / l, b / l];
    this.turnDoor(dt, v);
    if (lx && !p.dash) p.face = Math.sign(lx);
    if (p.ground) { p.coyote = .1; p.canDash = true; p.air = 0; } else p.air += dt;
    if (hit('A')) p.want = .12;

    // L3: down, and up again where there is room
    if (hit('L3')) {
      if (!p.low) { p.low = true; p.h = LOW; }
      else if (!this.solids.some(s => this.solid(s) && !this.thin(s) && this.hitting(s, p.x, p.y, UPRIGHT))) { p.low = false; p.h = UPRIGHT; }
    }
    // LT: hold on to a wire within reach
    if (v.LT > .3 && !p.wire && !p.stun) { const w = this.wires.find(w => p.x > w.x && p.x < w.x2 && Math.abs(this.wireY(w, p.x) - (p.y - p.h - 8)) < 26); if (w) { p.wire = w; p.dash = 0; p.slam = false; p.ground = false; p.on = null; this.say('grab'); } }
    if (p.wire) {
      const w = p.wire, go = lx || Math.sign(w.y2 - w.y);
      p.vx += (go * 310 - p.vx) * Math.min(1, dt * 6); p.x += p.vx * dt; p.canDash = true; p.vy = 0;
      if (p.want) { p.want = 0; p.wire = null; p.vy = -480; this.say('jump'); }
      else if (!(v.LT > .3) || p.x > w.x2 || p.x < w.x) p.wire = null;
      else p.y = this.wireY(w, p.x) + p.h + 8;
      if (p.wire) { this.shoot(v); this.touch(); return; }
    }

    if (hit('B') && p.canDash && !p.dash && !p.stun) { p.dash = DASH_T; p.canDash = false; p.slam = false; if (lx) p.face = Math.sign(lx); this.say('dash'); }
    if (hit('Y') && !p.stun) { if (!p.ground) { p.slam = true; p.dash = 0; p.vx = 0; p.vy = 1000; this.say('dive'); } else { this.shake = Math.max(this.shake, .35); this.say('stomp'); } }

    if (p.dash) { p.dash = Math.max(0, p.dash - dt); p.vx = p.face * DASH; p.vy = 0; if (!p.dash) p.vx = p.face * RUN; }
    else if (!p.slam) {
      const top = p.low && p.ground ? 150 : RUN, k = (p.ground ? 2600 : 1700) * dt, to = p.stun ? p.vx : lx * top;
      p.vx += Math.max(-k, Math.min(k, to - p.vx));
    }
    if (p.want && p.coyote && !p.stun) { p.want = 0; p.coyote = 0; p.dash = 0; p.vy = -JUMP; p.ground = false; p.on = null; p.held = true; this.say('jump'); }
    if (p.held && !(v.A > .5)) { p.held = false; if (p.vy < 0) p.vy *= .45; }
    if (p.vy >= 0) p.held = false;

    p.glide = v.RT > .3 && !p.ground && !p.slam && !p.dash && p.vy > -260;
    if (!p.dash && !p.slam) {
      p.vy = Math.min(900, p.vy + GRAV * dt);
      if (p.glide) { // half a press falls a bit faster, a full one is enough everywhere
        const up = this.fans.some(f => p.x > f.x && p.x < f.x + f.w);
        if (up && p.y > 175) p.vy = Math.max(-250, p.vy - (GRAV + 1500) * dt); else p.vy = Math.min(p.vy, 150 - 75 * v.RT);
      }
    }
    this.travel(dt); this.shoot(v); this.touch();
    if (p.y > GY + 90) { this.falls++; this.puff(12, p.x, GY + 50, '#5fc9f3', 240); this.back(); }
    for (let i = this.spot + 1; i < this.spots.length; i++) if (p.ground && p.x >= this.spots[i]) this.spot = i;
    if (!this.boss && p.x > ARENA[0] + 90) { this.boss = { x: ARENA[0] + 600, y: -90, hp: 14, t: 0, next: 2.2, k: 0, hurt: 0, won: 0, idle: 0, hit: 0, big: 0 }; this.say('boss'); }
    if (p.x > LEN - 260 && p.ground && this.state === 'play') { this.state = 'end'; this.end = 0; this.say('win'); }
  }

  /** The right stick is a crank: whichever way you turn it the shutter goes up, and it slips back if you stop. Two turns open it for good. */
  turnDoor(dt, v) {
    const p = this.p, far = Math.hypot(v.rx, v.ry) > .5, a = far ? Math.atan2(v.ry, v.rx) : null;
    for (const s of this.solids) if (s.t === 'door' && !s.open) {
      if (far && p.dial !== null && Math.abs(p.x - s.x) < 330) { const d = Math.atan2(Math.sin(a - p.dial), Math.cos(a - p.dial)); s.turn += d; if (Math.floor(Math.abs(s.turn)) !== Math.floor(Math.abs(s.turn - d))) this.say('crank'); }
      else s.turn -= Math.sign(s.turn) * Math.min(Math.abs(s.turn), dt * .8);
      const k = Math.min(1, Math.abs(s.turn) / 12); s.h = GY - 90 - 160 * k;
      if (k === 1) { s.open = true; this.say('gate', s.x, 200); }
    }
    p.dial = a;
  }

  wireY(w, x) { return w.y + (w.y2 - w.y) * (x - w.x) / (w.x2 - w.x) + 14 * Math.sin(Math.PI * (x - w.x) / (w.x2 - w.x)); }

  travel(dt) {
    const p = this.p, fight = this.boss && !this.boss.won;
    p.x += p.vx * dt; p.x = Math.max(fight ? ARENA[0] + 30 : 24, Math.min(fight ? ARENA[1] - 30 : LEN - 30, p.x));
    for (const s of this.solids) if (this.solid(s) && !this.thin(s) && this.hitting(s, p.x, p.y, p.h - 1)) { // a head that grazes a ceiling is not a wall
      if (s.t === 'paper' && p.dash) { s.gone = true; this.puff(14, s.x, p.y - 40, '#fff', 260); this.say('rip'); continue; }
      p.x = p.vx > 0 ? s.x - HALF : p.vx < 0 ? s.x + s.w + HALF : p.x < s.x + s.w / 2 ? s.x - HALF : s.x + s.w + HALF;
      p.vx = 0; p.dash = 0;
    }
    p.under = p.on; // a bridge switched off holds until you leave it
    const was = p.y, air = !p.ground, fast = p.slam; p.y += p.vy * dt; p.ground = false; p.on = null;
    for (const s of this.solids) if (this.solid(s) && p.x + HALF > s.x && p.x - HALF < s.x + s.w) {
      const land = p.vy >= 0 && p.y >= s.y && was <= s.y + 1.5;
      if (this.thin(s) ? !land : !land && !this.hitting(s, p.x, p.y, p.h)) continue;
      if (land && this.thin(s) && this.solids.some(o => this.solid(o) && !this.thin(o) && this.hitting(o, p.x, s.y, p.h - 1))) continue; // no room to stand there
      if (!land) { if (p.vy < 0) { p.y = s.y + s.h + p.h + .01; p.vy = 0; } continue; }
      p.y = s.y; p.slam = false;
      if (s.t === 'spring') { p.vy = fast ? -960 : -480; p.canDash = true; p.held = false; s.t0 = this.time; this.say(fast ? 'boing' : 'hop'); return; }
      p.vy = 0; p.ground = true; p.on = s;
      if (fast) { this.shake = 1; this.puff(10, p.x, p.y, '#fff', 220); this.say('slam'); for (const f of this.foes) if (!f.dead && Math.abs(f.x - p.x) < 110 && Math.abs(f.y - p.y) < 40) this.kill(f); }
      else if (air) { this.puff(4, p.x, p.y, '#fff', 90); this.say('land'); }
    }
  }

  /** X throws where the left stick points, held it keeps throwing; R3 makes the ball big. */
  shoot(v) {
    const p = this.p;
    if (v.R3 > .5 && !(this.was.R3 > .5)) { p.big = !p.big; this.say('swap'); }
    if (!(v.X > .5) || p.cool || p.stun) return;
    const [a, b] = p.aim, s = p.big ? 480 : 660; p.cool = p.big ? .5 : .2;
    this.balls.push({ x: p.x + a * 26, y: p.y - p.h * .55 + b * 26, vx: a * s, vy: b * s - (p.big ? 120 : 0), r: p.big ? 17 : 8, big: p.big, t: 1.5 });
    this.say('throw');
  }

  hurt(x) {
    const p = this.p; if (p.safe || p.gone) return;
    this.hits++; p.stun = .35; p.safe = 1.4; p.dash = 0; p.slam = false; p.wire = null; p.vx = (p.x < x ? -1 : 1) * 240; p.vy = -330; p.ground = false; p.on = null; this.shake = .6; this.say('ouch');
  }
  kill(f) { f.dead = .001; this.puff(8, f.x, f.y - 18, '#ff9ed2', 200); this.say('pop', f.x, f.y); }

  touch() {
    const p = this.p;
    for (const c of this.coins) if (!c.got && Math.abs(c.x - p.x) < 34 && c.y > p.y - p.h - 18 && c.y < p.y + 14) { c.got = .001; this.puff(7, c.x, c.y, '#ffe45c', 150); this.say('coin'); }
    for (const f of this.foes) if (!f.dead && Math.abs(f.x - p.x) < 36 && p.y > f.y - 36 && p.y - p.h < f.y) {
      if (p.vy > 60 && p.y < f.y - 12) { this.kill(f); p.vy = -430; p.slam = false; p.canDash = true; } else if (p.dash) this.kill(f); else this.hurt(f.x);
    }
  }

  things(dt) {
    for (const f of this.foes) { if (f.dead) f.dead += dt; else { f.x += f.v * dt; if (f.x > f.b) f.v = -Math.abs(f.v); if (f.x < f.a) f.v = Math.abs(f.v); } }
    for (const c of this.coins) if (c.got) c.got += dt;
    for (const b of this.balls) {
      b.t -= dt; b.vy += (b.big ? 900 : 180) * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      for (const t of this.targets) if (!t.hit && Math.hypot(t.x - b.x, t.y - b.y) < t.r + b.r) { t.hit = true; b.t = 0; for (const s of this.solids) if (s.t === 'gate') s.open = this.time; this.say('gate', t.x, t.y); }
      for (const f of this.foes) if (!f.dead && Math.abs(f.x - b.x) < 24 + b.r && b.y > f.y - 40 - b.r) { this.kill(f); if (!b.big) b.t = 0; }
      const B = this.boss; if (B && !B.won && B.t > 1 && Math.hypot((B.x - b.x) * .62, B.y - b.y) < 52 + b.r) { B.hp -= b.big ? 3 : 1; B.hit++; B.big += b.big; B.idle = 0; B.hurt = .18; b.t = 0; this.puff(b.big ? 9 : 4, b.x, b.y, '#fff', b.big ? 240 : 150); this.say('bonk'); }
      for (const s of this.solids) if (b.t > 0 && this.solid(s) && !this.thin(s) && b.x + b.r > s.x && b.x - b.r < s.x + s.w && b.y + b.r > s.y && b.y - b.r < s.y + s.h) {
        if (s.t === 'crate' && b.big) { s.gone = true; this.puff(10, s.x + 32, s.y + 32, '#ff9ed2', 260); this.shake = .5; this.say('crack'); }
        b.t = 0; this.puff(3, b.x, b.y, '#fff', 80);
      }
    }
    this.balls = this.balls.filter(b => b.t > 0 && b.y < GY + 90);
    for (const s of this.solids) if (s.t === 'gate' && s.open && !s.gone) { s.y -= 700 * dt; if (s.y < -GY - 230) s.gone = true; }
    for (const s of this.solids) if (s.t === 'crate' && !s.gone) { // the pile comes down, but never on your head
      const y = Math.min(s.y + 520 * dt, GY - 64 * (1 + this.solids.filter(o => o.t === 'crate' && !o.gone && o.x === s.x && o.y > s.y).length));
      if (!this.hitting({ ...s, y }, this.p.x, this.p.y, this.p.h + 2)) s.y = y;
    }
    for (const b of this.bits) { b.t -= dt; b.vy += 500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    this.bits = this.bits.filter(b => b.t > 0);
  }

  /** The cloud: bolts fall where a shadow has warned, or a tyre rolls in to be jumped. */
  fight(dt) {
    const b = this.boss, p = this.p;
    b.hurt = Math.max(0, b.hurt - dt);
    if (b.won) { b.won += dt; b.y -= 60 * dt; this.drops = []; return; }
    b.t += dt; b.idle += dt; b.x = ARENA[0] + 400 + Math.sin(b.t * .8 + 1.2) * 270; b.y += (118 + Math.sin(b.t * 2.1) * 14 - b.y) * Math.min(1, dt * 2.5);
    if (b.hp <= 0) { b.won = .001; this.puff(24, b.x, b.y, '#fff', 360); this.puff(16, b.x, b.y, '#ffe45c', 260); this.shake = 1; this.say('bossdown'); return; }
    if ((b.next -= dt) <= 0) {
      const mad = b.hp < 7; b.next = mad ? 1.7 : 2.2;
      if (b.k++ % 3 === 2) { const l = p.x > ARENA[0] + 400; this.drops.push({ t: 'tyre', x: l ? ARENA[0] - 30 : ARENA[1] + 30, y: GY - 24, vx: l ? 260 : -260, vy: 0, wait: 0 }); }
      else for (const d of mad ? [-130, 0, 130] : [-70, 70]) this.drops.push({ t: 'bolt', x: Math.max(ARENA[0] + 40, Math.min(ARENA[1] - 40, p.x + d)), y: 60, vx: 0, vy: 0, wait: .8 });
      this.say('spit');
    }
    for (const d of this.drops) {
      if (d.wait > 0) { d.wait -= dt; continue; }
      if (d.t !== 'tyre') d.vy = Math.min(520, d.vy + 1200 * dt);
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (!p.gone && Math.abs(d.x - p.x) < 34 && d.y + 20 > p.y - p.h && d.y - 20 < p.y) this.hurt(d.x);
      if (d.t !== 'tyre' && d.y > GY - 18) { d.dead = true; this.puff(6, d.x, GY, '#ffe45c', 170); }
    }
    this.drops = this.drops.filter(d => !d.dead && d.x > ARENA[0] - 60 && d.x < ARENA[1] + 60);
  }
}
/** What to suggest in the fight, or nothing: first how to hit, then the big ball, again after a while without a hit. */
const advice = b => !b || b.won || b.t < .8 ? '' : b.hit < 3 ? 'LS+X' : !b.big ? 'R3>X' : b.idle > 5 ? 'LS+X' : '';
const rest = () => ({ ...Object.fromEntries(PAD.map(id => [id, 0])), lx: 0, ly: 0, rx: 0, ry: 0 });
if (typeof module !== 'undefined') module.exports = { Game, advice, rest, PAD, GY, VW, VH, LEN, ARENA };
