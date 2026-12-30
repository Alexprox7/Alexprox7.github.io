// A shooting range in first person on the same cardboard stage as the other games. Metres and degrees; y goes up.
const RAD = Math.PI / 180, ROUND = 30;
/** What a shooter does with the right stick: nothing inside the dead zone, then faster and faster, and slower while aiming. */
function turn(x, y, dt, aiming, o) {
  const m = Math.hypot(x, y);
  if (m <= o.dead) return [0, 0];
  const v = Math.min((m - o.dead) / (1 - o.dead), 1) ** o.curve * (aiming ? 100 : 220) * o.speed * dt / m;
  return [x * v, -y * v];
}
/** Degrees turned by a DualShock 4 in [dt], from its report: turns at 12 (16 for each degree a second), gravity at 18. */
function gyro(view, dt) {
  const s = i => view.getInt16(i, true), w = [s(12) / 16, s(14) / 16, s(16) / 16], g = [s(18), s(20), s(22)], n = Math.hypot(...g) || 1;
  const r = (w[1] * g[1] + w[2] * g[2]) / n;
  return [-Math.sign(r) * Math.min(Math.abs(r) * 1.41, Math.hypot(w[1], w[2])) * dt, w[0] * dt];
}

function Range(c, on = {}) {
  const X = c.getContext('2d'), K = '#111', P = { mint: '#7be0a4', coral: '#ff7a5c', sky: '#5fc9f3', pink: '#ff9ed2', sun: '#ffe45c', navy: '#1d2b4f', red: '#e5383b' }, TAU = Math.PI * 2;
  const G = { scene: 'city', state: 'ready', yaw: 0, pitch: 0, zoom: 0, left: ROUND, hits: 0, shots: 0, onTime: 0, aimTime: 0, targets: [], bits: [], pops: [], mark: 0, kick: 0, stick: [0, 0], opts: { dead: .2, speed: 1, curve: 1 } };
  let seed = 7, T = 0, f = 900, cam = [1, 0, 1, 0];
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = l => l[rnd() * l.length | 0], mix = (a, b, p) => a + (b - a) * p;

  /* The eye */
  const see = (x, y, z) => { const a = x * cam[0] - z * cam[1], b = x * cam[1] + z * cam[0]; return [a, y * cam[2] - b * cam[3], y * cam[3] + b * cam[2]]; };
  const at = q => [800 + q[0] / q[2] * f, 450 - q[1] / q[2] * f];
  function poly(pts, fill, w = 5) {
    const q = pts.map(p => see(...p)), o = [];
    q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (a[2] > .2) o.push(a); if ((a[2] > .2) !== (b[2] > .2)) { const t = (.2 - a[2]) / (b[2] - a[2]); o.push(a.map((v, j) => mix(v, b[j], t))); } });
    if (o.length < 3) return;
    X.beginPath(); o.map(at).forEach(p => X.lineTo(...p)); X.closePath(); X.fillStyle = fill; X.fill(); if (w) { X.lineWidth = w; X.strokeStyle = K; X.stroke(); }
  }
  const quad = (x, y, z, w, h, fill, lw) => poly([[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], fill, lw);
  /** Draws flat cardboard at a point of the world, in metres, y down as on paper. */
  function card(x, y, z, draw, s = 1, r = 0) { const q = see(x, y, z); if (q[2] < .3) return; const [a, b] = at(q), k = f / q[2] * s; if (a < -900 || a > 2500) return; X.save(); X.translate(a, b); X.rotate(r); X.scale(k, k); draw(5 / k); X.restore(); }
  const dot = (x, y, r, fill, w, ry = r) => { X.beginPath(); X.ellipse(x, y, r, ry, 0, 0, TAU); if (fill) { X.fillStyle = fill; X.fill(); } if (w) { X.lineWidth = w; X.strokeStyle = K; X.stroke(); } };
  const path = (d, fill, w, ink = K) => { const p = new Path2D(d); if (fill) { X.fillStyle = fill; X.fill(p); } if (w) { X.lineWidth = w; X.strokeStyle = ink; X.stroke(p); } };
  const text = (t, x, y, s, fill = K, al = 'center') => { X.font = `900 ${s}px Archivo,sans-serif`; X.textAlign = al; X.textBaseline = 'middle'; X.fillStyle = fill; X.fillText(t, x, y + s * .05); };
  const bull = (r, w) => { dot(0, 0, r, '#fff', w); dot(0, 0, r * .74, P.red, 0); dot(0, 0, r * .48, '#fff', 0); dot(0, 0, r * .24, P.red, 0); };
  const nub = (s, mood) => { X.save(); X.scale(s / 60, s / 60); X.translate(-60, -60); X.lineCap = 'round'; path('M51 60h18v60H51zM20 55c0-23 17-35 40-35s40 12 40 35c0 11-8 16-15 17H35c-7-1-15-6-15-17z', 0, 9, '#fff'); path('M51 60h18v60H51z', P.navy, 0); path('M20 55c0-23 17-35 40-35s40 12 40 35c0 11-8 16-15 17H35c-7-1-15-6-15-17z', '#ff7a3d', 0); path('M20 55c0 11 8 16 15 17h50c7-1 15-6 15-17 0 6-8 9-15 9H35c-7 0-15-3-15-9z', '#d9622b', 0); dot(60, 31, 23, '#ffa379', 0, 6.5); if (mood === 'sorry') path('m41 47 10 10M51 47 41 57M69 47l10 10M79 47 69 57M53 66q7-5 14 0', 0, 4, P.navy); else { dot(46, 52, 5.5, P.navy, 0); dot(74, 52, 5.5, P.navy, 0); path('M53 63q7 6 14 0', 0, 4, P.navy); } X.restore(); };
  const cloud = w => path('M-3 0q-2.4 0-2.4-1.9t2.3-1.9q.5-2 2.7-2t2.9 1.7q2.7-.4 2.7 2T4.2 0z', '#fff', w);

  /* The three places. Each has its world and its targets. */
  const HOUSE = [[-31, 9, 11, 36, P.coral], [-19, 8, 15, 40, '#fff'], [-9.5, 9, 9, 34, P.sun], [1, 9, 13, 40, '#fff'], [11, 8, 8, 34, P.pink], [20.5, 9, 14, 40, '#fff'], [31, 9, 10, 36, P.sun], [-44, 11, 13, 40, P.mint], [44, 11, 12, 40, P.mint]];
  const LAMPS = [...Array(26)].map((_, i) => [i * 137 % 90 - 45, 9 + i * 53 % 26, 48]);
  const ROW = [[1.9, 9.4, 1, 1.5], [.35, 8.4, -1, 1.9], [-1.15, 7.4, 1, 1.25]]; // height, depth, way, speed
  const SCENES = {
    city: {
      n: 3,
      make: () => { const a = (rnd() - .5) * 62 * RAD, e = (rnd() * 17 - 2.5) * RAD, d = 24, r = pick([.5, .7, .95]), sway = rnd() < .35 ? 2.4 : 0; return { x: Math.sin(a) * d, y: Math.sin(e) * d, z: Math.cos(a) * d, r, sway, ph: rnd() * 6 }; },
      move: (t, dt) => { t.ph += dt; t.dx = Math.sin(t.ph) * t.sway; },
      draw: (t, w) => bull(t.r, w),
      world() {
        X.fillStyle = P.sky; X.fillRect(0, 0, 1600, 900);
        card(-17, 21, 60, w => dot(0, 0, 4.2, P.sun, w));
        [[-34, 23, 1], [6, 26, 1.2], [36, 21, .9]].forEach(([x, y, s]) => card(x + Math.sin(T / 9 + x) * 2, y, 58, cloud, s));
        for (let i = -60; i < 60; i += 12) card(i, -1.7, 52, w => dot(0, 0, 8.5, '#4fb98a', w, 6));
        poly([[-90, -1.7, -10], [90, -1.7, -10], [90, -1.7, 52], [-90, -1.7, 52]], '#f3e3b5', 0);
        [...HOUSE].sort((a, b) => b[3] - a[3]).forEach(([x, w, h, z, col]) => { quad(x - w / 2 + .5, -1.7, z + .3, w, h - .3, K, 0); quad(x - w / 2, -1.7, z, w, h, col); quad(x - w / 2 - .4, h - 1.7, z - .1, w + .8, .7, '#fff'); for (let a = -w / 2 + 1.1; a < w / 2 - 1.2; a += 2.5) for (let b = 1; b < h - 3.5; b += 3) quad(x + a, b, z - .1, 1.3, 1.7, (a * 7 + b * 3 + x | 0) % 5 ? P.navy : P.sun, 3); quad(x - .8, -1.7, z - .1, 1.6, 2.1, K, 0); });
        poly([[-90, -1.69, 14], [90, -1.69, 14], [90, -1.69, 24], [-90, -1.69, 24]], '#cfd6dd', 5); for (let i = -60; i < 60; i += 6) poly([[i, -1.68, 18.7], [i + 3, -1.68, 18.7], [i + 3, -1.68, 19.3], [i, -1.68, 19.3]], '#fff', 0);
        [-25, -13, 4, 16, 27].forEach((x, i) => card(x, -1.7, 27, w => { path('M-.25 0v-2.5h.5V0z', '#a8693d', w); dot(0, -3.6, 1.7, i % 2 ? P.mint : '#4fb98a', w); }));
      },
    },
    fair: {
      n: 7,
      make(first) { const row = first ?? pick([0, 1, 2]), [y, z, way, v] = ROW[row % 3], bad = rnd() < .16; return { row: row % 3, y, z, x: first === undefined ? -way * (z * .77 + .5) : (rnd() - .5) * 9, vx: way * v * (.85 + rnd() * .4), r: bad ? .42 : .36, bad, kind: bad ? 'nub' : pick(['duck', 'duck', 'bull']), ph: rnd() * 6 }; },
      move: (t, dt) => { t.ph += dt * 3; t.x += t.vx * dt; t.dy = Math.abs(Math.sin(t.ph)) * .08; const end = t.z * .77 + .6; t.hid = Math.abs(t.x) > end - .6; if (Math.abs(t.x) > end) { t.x = -Math.sign(t.vx) * end; if (t.bad) Object.assign(t, { bad: false, kind: 'duck', r: .36 }); } },
      draw(t, w) {
        path('M-.05 .3h.1v.9h-.1z', '#a8693d', w * .7);
        if (t.kind === 'nub') return nub(.55); if (t.kind === 'bull') return bull(t.r, w);
        X.scale(Math.sign(t.vx), 1); path('M-.45-.02q.05-.12.22-.05.12.06.18.02-.02-.33.2-.35.22 0 .23.2l.17.07-.18.07q.06.36-.3.38-.44 0-.52-.34z', P.sun, w); dot(.2, -.22, .035, K, 0); path('M-.22.08q.15.13.28-.02', 0, w * .7);
      },
      world() {
        X.fillStyle = P.navy; X.fillRect(0, 0, 1600, 900);
        quad(-9, -4, 10.5, 18, 9, '#24386b', 0); for (let i = 0; i < 26; i++) card(i * 97 % 170 / 10 - 8.5, 4.4 - i * 41 % 60 / 10, 10.4, () => dot(0, 0, .035 + (i % 3) * .015, i % 4 ? '#fff' : P.sun, 0));
        card(3.8, 3.3, 10.3, w => { dot(0, 0, .7, P.sun, w); dot(.28, -.12, .56, '#24386b', 0); });
      },
      shelf(i) { const [y, z] = ROW[i], pts = [[-9, y - 1.5, z - .1]]; for (let x = -9; x <= 9; x += .25) pts.push([x, y - .62 + Math.sin(x * 4 + i * 2 + T * (i % 2 ? -1 : 1)) * .1, z - .1]); pts.push([9, y - 1.5, z - .1]); poly(pts, [P.mint, P.sky, P.coral][i], 5); },
      front() {
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) poly([[s * (5 + i * .9), -4, 6.5 - i * .1], [s * (5.9 + i * .9), -4, 6.5 - i * .1], [s * (5.9 + i * .9), 6, 6.5 - i * .1], [s * (5 + i * .9), 6, 6.5 - i * .1]], i % 2 ? '#c9302f' : P.red, 5);
        for (let i = -9; i < 9; i++) poly([[i, 4.3, 6], [i + 1, 4.3, 6], [i + 1, 3, 6], [i + .5, 2.7, 6], [i, 3, 6]], i % 2 ? '#fff' : P.red, 5);
        for (let i = -8; i < 9; i++) card(i, 2.52, 5.9, w => dot(0, 0, .09, (i + (T * 3 | 0)) % 3 ? P.sun : '#fff', w * .7));
        poly([[-9, -2.3, 6], [9, -2.3, 6], [9, -2.6, 4], [-9, -2.6, 4]], '#d99a5b', 5); poly([[-9, -2.6, 4], [9, -2.6, 4], [9, -6, 4], [-9, -6, 4]], '#a8693d', 5);
      },
    },
    night: {
      n: 2, follow: true,
      make: () => ({ a: (rnd() - .5) * 44, e: 4 + rnd() * 10, wa: 7 + rnd() * 7, we: 2 + rnd() * 3, sa: .55 + rnd() * .5, se: .7 + rnd() * .6, ph: rnd() * 6, r: pick([.62, .78]), fill: 0, x: 0, y: 0, z: 1 }),
      move: (t, dt) => { t.ph += dt; const a = (t.a + Math.sin(t.ph * t.sa) * t.wa) * RAD, e = (t.e + Math.sin(t.ph * t.se) * t.we) * RAD; t.x = Math.sin(a) * 20; t.y = Math.sin(e) * 20; t.z = Math.cos(a) * 20; },
      draw(t, w) {
        const r = t.r; X.globalAlpha = .18 + t.fill * .3; dot(0, 0, r * 1.9, P.sun, 0); X.globalAlpha = 1;
        path(`M${-r * .8} ${-r * .9}q${r * .8} ${-r * .6} ${r * 1.6} 0l${-r * .3} ${r * 1.9}h${-r}z`, '#fff', w); X.save(); X.beginPath(); X.rect(-r, r * 1.1 - t.fill * r * 2.3, r * 2, r * 2.4); X.clip(); path(`M${-r * .8} ${-r * .9}q${r * .8} ${-r * .6} ${r * 1.6} 0l${-r * .3} ${r * 1.9}h${-r}z`, P.sun, w); X.restore();
        path(`M${-r * .25} ${r * 1.15}q${r * .25} ${-r * (.8 + Math.sin(T * 9) * .1)} ${r * .5} 0z`, P.coral, w * .7);
      },
      world() {
        const g = X.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#141d3a'); g.addColorStop(1, '#3a3f86'); X.fillStyle = g; X.fillRect(0, 0, 1600, 900);
        for (const [x, y, z] of LAMPS) card(x, y, z, () => dot(0, 0, .1 + Math.abs(x) % 3 * .03, '#fff', 0)); card(20, 20, 50, w => { dot(0, 0, 3.4, '#fff', w); dot(-1, -.8, .7, '#d5dbe8', 0); dot(1, 1, .5, '#d5dbe8', 0); });
        [...HOUSE].sort((a, b) => b[3] - a[3]).forEach(([x, w, h, z], n) => { quad(x - w / 2, -3, z, w, h * .72, n % 2 ? '#27346a' : '#1d2b4f'); for (let a = -w / 2 + 1.1; a < w / 2 - 1.2; a += 2.5) for (let b = -1; b < h * .72 - 5; b += 2.8) quad(x + a, b, z - .1, 1.2, 1.5, (a * 5 + b * 4 + n * 3 | 0) % 3 ? '#131c38' : P.sun, 3); });
        poly([[-90, -2, -10], [90, -2, -10], [90, -2, 34], [-90, -2, 34]], '#17213f', 0); for (let i = -40; i < 41; i += 8) card(i, -2, 20, w => { path('M-.1 0v-3.6h.2V0z', K, 0); X.globalAlpha = .25; dot(0, -3.8, 1.1, P.sun, 0); X.globalAlpha = 1; dot(0, -3.8, .35, P.sun, w); });
      },
    },
  };
  const S = () => SCENES[G.scene];
  const fresh = first => { const t = S().make(first); t.born = 0; S().move(t, 0); return t; };
  function fill() { G.targets = Array.from({ length: S().n }, (_, i) => fresh(G.scene === 'fair' ? i : undefined)); }
  function choose(id) { G.scene = id; seed = 20; ready(); }
  function ready() { Object.assign(G, { state: 'ready', yaw: 0, pitch: 0, bits: [], pops: [] }); fill(); }
  function start() { seed = 20; Object.assign(G, { state: 'play', yaw: 0, pitch: 0, left: ROUND, hits: 0, shots: 0, onTime: 0, aimTime: 0, bits: [], pops: [] }); fill(); on.start?.(); }
  const score = () => ({ hits: G.hits, sharp: S().follow ? (G.aimTime ? G.onTime / G.aimTime : 0) : G.shots ? Math.min(1, G.hits / G.shots) : 0 });

  /** How far the centre of the picture is from a target, in metres at its distance. */
  const off = t => { const q = see(t.x + (t.dx ?? 0), t.y + (t.dy ?? 0), t.z); return q[2] > 0 ? Math.hypot(q[0], q[1]) : 99; };
  const eye = () => { cam = [Math.cos(G.yaw * RAD), Math.sin(G.yaw * RAD), Math.cos(G.pitch * RAD), Math.sin(G.pitch * RAD)]; f = 800 / Math.tan((80 - G.zoom * 32) / 2 * RAD); };
  function burst(t, bad) { const p = [t.x + (t.dx ?? 0), t.y + (t.dy ?? 0), t.z]; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; G.bits.push({ p: [...p], vx: Math.cos(a) * (2 + i % 3) * t.r * 2, vy: Math.sin(a) * (2 + i % 4) * t.r * 2 + 2, t: .6, r: t.r * (.14 + i % 3 * .07), c: [P.red, '#fff', P.sun, P.mint][i % 4] }); } G.pops.push({ p, t: .8, s: bad ? '−1' : '+1', r: t.r }); }
  function hit(i) { const t = G.targets[i]; burst(t, t.bad); if (G.state === 'play') G.hits = Math.max(0, G.hits + (t.bad ? -1 : 1)); G.mark = t.bad ? 0 : 1; on.hit?.(t.bad); G.targets[i] = fresh(); }
  function shoot() { if (S().follow || G.state === 'end') return; G.kick = 1; if (G.state === 'play') G.shots++; on.shot?.(); eye(); const i = G.targets.map((t, i) => [off(t), i]).filter(([d, i]) => !G.targets[i].hid && d < G.targets[i].r * 1.06).sort((a, b) => a[0] - b[0])[0]?.[1]; if (i !== undefined) hit(i); }

  /** [look]: degrees already decided by a gyroscope or a mouse; the stick goes through the rules of the game. */
  function step(dt, { rx = 0, ry = 0, aim = false, look = [0, 0] }) {
    T += dt; G.stick = [rx, ry]; G.zoom += ((aim ? 1 : 0) - G.zoom) * Math.min(1, dt * 14);
    const [a, b] = turn(rx, ry, dt, aim, G.opts); G.yaw = Math.max(-75, Math.min(75, G.yaw + a + look[0])); G.pitch = Math.max(-28, Math.min(48, G.pitch + b + look[1]));
    eye();
    for (const t of G.targets) { t.born = Math.min(1, t.born + dt * 5); S().move(t, dt); }
    if (S().follow) {
      const i = G.targets.findIndex(t => off(t) < t.r * 1.25); G.over = i >= 0;
      if (G.state === 'play') { G.aimTime += dt; if (i >= 0) G.onTime += dt; }
      G.targets.forEach((t, n) => { t.fill = Math.max(0, t.fill + (n === i ? dt / 1.1 : -dt * .25)); }); if (i >= 0 && G.targets[i].fill >= 1) hit(i);
    }
    for (const b of G.bits) { b.t -= dt; b.p[0] += b.vx * dt; b.p[1] += b.vy * dt; b.vy -= 12 * dt; } G.bits = G.bits.filter(b => b.t > 0); for (const p of G.pops) p.t -= dt; G.pops = G.pops.filter(p => p.t > 0);
    G.mark = Math.max(0, G.mark - dt * 4); G.kick = Math.max(0, G.kick - dt * 8);
    if (G.state === 'play' && (G.left -= dt) <= 0) { G.left = 0; G.state = 'end'; on.end?.(score()); }
  }
  const spring = b => b < 1 ? 1 - (1 - b) ** 2 * Math.cos(b * 7) : 1;
  const target = t => card(t.x + (t.dx ?? 0), t.y + (t.dy ?? 0), t.z, w => { S().draw(t, w); }, spring(t.born));
  function draw() {
    X.setTransform(c.width / 1600, 0, 0, c.height / 900, 0, 0); X.lineJoin = 'round'; eye(); S().world();
    if (G.scene === 'fair') for (const i of [0, 1, 2]) { G.targets.filter(t => t.row === i).forEach(target); S().shelf(i); } else G.targets.forEach(target);
    S().front?.();
    for (const b of G.bits) card(...b.p, () => dot(0, 0, b.r, b.c, b.r * .3)); for (const p of G.pops) card(p.p[0], p.p[1] + (.8 - p.t) * p.r * 3 + p.r, p.p[2], w => { X.lineWidth = w * 2.4; X.strokeStyle = K; X.font = `900 ${p.r * 1.5}px Archivo`; X.textAlign = 'center'; X.strokeText(p.s, 0, 0); X.fillStyle = p.s === '+1' ? '#fff' : P.coral; X.fillText(p.s, 0, 0); });
    // Sight
    const d = 20 - G.zoom * 9 + G.kick * 12, ring = S().follow, arms = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    X.lineCap = 'butt'; for (const [w, col] of [[9, K], [4, G.over && ring ? P.sun : '#fff']]) { X.lineWidth = w; X.strokeStyle = col; X.beginPath(); if (ring) X.arc(800, 450, 24, 0, TAU); else for (const [a, b] of arms) { const e = w === 9 ? 2.5 : 0; X.moveTo(800 + a * (d * .5 - e), 450 + b * (d * .5 - e)); X.lineTo(800 + a * (d * .5 + 17 + e), 450 + b * (d * .5 + 17 + e)); } X.stroke(); } dot(800, 450, 4.5, P.red, 2);
    if (G.mark) { X.globalAlpha = G.mark; X.lineWidth = 8; X.strokeStyle = P.red; X.beginPath(); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { X.moveTo(800 + a * 24, 450 + b * 24); X.lineTo(800 + a * 42, 450 + b * 42); } X.stroke(); X.globalAlpha = 1; }
    // Time, hits, and the stick with the dead zone
    const tag = (x, w, t, col) => { X.fillStyle = K; X.fillRect(x + 5, 29, w, 64); X.fillStyle = col; X.fillRect(x, 24, w, 64); X.lineWidth = 5; X.strokeStyle = K; X.strokeRect(x, 24, w, 64); text(t, x + w / 2, 57, 40); };
    if (G.state === 'play') { tag(28, 120, Math.ceil(G.left), G.left < 5.5 ? P.coral : '#fff'); tag(1452, 120, G.hits, P.sun); X.fillStyle = K; X.fillRect(170, 50, 1260, 14); X.fillStyle = '#fff'; X.fillRect(174, 54, 1252 * G.left / ROUND, 6); }
    dot(90, 812, 52, '#fff', 5); dot(90, 812, 52 * G.opts.dead + 5, '#c9ced4', 3); dot(90 + G.stick[0] * 44, 812 + G.stick[1] * 44, 6, P.coral, 3);
  }
  fill();
  return { G, step, draw, shoot, start, ready, choose, score, center: () => { G.yaw = G.pitch = 0; }, follows: () => !!S().follow };
}
if (typeof module !== 'undefined') module.exports = { turn, gyro };
