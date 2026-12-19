// Hoover It! title intro (Ruaridh's ask, 2026-12-19): a blank screen with a faint hex tile pattern, the "Hoover It!"
// title splats onto the middle with "a game by Ruaridh Bunyan" under it, then one of the starter hoovers (the real
// code-built 3D model) drives in and hoovers up the title, letters spinning into its nozzle, and the screen
// ripple-blooms in hex tiles to the honeycomb start menu underneath.
// Any click, tap or key skips it. Options tray: which hoover (Random / Tornado / Bumble / Buffy) and Replay intro.
(function () {
const T = window.__title3d, THREE = T && T.THREE;
if (!T || !THREE || !T.hooverModel) return;
const R3 = Math.sqrt(3), INK = '#3b1f5c', PINK = '#ff3f97', CREAM = '#f6ead9', MINT = '#5fe6c0';
const HV_KEY = 'hoover3d_intro_hv', STARTERS = ['tornado', 'bumble', 'buffy'];
let pick = 'random'; try { pick = localStorage.getItem(HV_KEY) || 'random'; } catch (e) {}
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3), easeIn = t => t * t * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const back = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function hexPath(c, x, y, r) { for (let i = 0; i < 6; i++) { const a = (60 * i - 90) * Math.PI / 180; i ? c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)) : c.moveTo(x + r * Math.cos(a), y + r * Math.sin(a)); } c.closePath(); }
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

// ---- little synth sounds (only once the browser has allowed audio; silent on a cold page load)
let AC = null;
function ac() { if (!T.sound || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { return null; } return AC.state === 'running' ? AC : null; }
function noise(a, dur) { const b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; return s; }
function sndSplat() { const a = ac(); if (!a) return; const t = a.currentTime;
  const n = noise(a, 0.35), f = a.createBiquadFilter(), g = a.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(160, t + 0.3);
  g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32); n.connect(f).connect(g).connect(a.destination); n.start(t);
  const o = a.createOscillator(), og = a.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.22);
  og.gain.setValueAtTime(0.55, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.25); o.connect(og).connect(a.destination); o.start(t); o.stop(t + 0.26); }
function sndPop(p) { const a = ac(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = 'triangle';
  o.frequency.setValueAtTime(320 * p, t); o.frequency.exponentialRampToValueAtTime(980 * p, t + 0.07); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.1); }
// the hoover's own motor loop from the game (Buffy borrows Bumble's grumble, lower, as in the game)
const MOTOR = {tornado: ['tornado', 1], bumble: ['bumble', 1], buffy: ['bumble', 0.78], sooky: ['sooky', 1]}, LOOPS = {};
function loadLoop(k) { const a = ac(); if (!a || LOOPS[k]) return; LOOPS[k] = fetch(`sounds/${k}_loop.wav`).then(r => r.arrayBuffer()).then(b => a.decodeAudioData(b)).catch(() => null); }
let motor = null;
function motorOn(id) { const a = ac(); if (!a || motor) return; const [k, base] = MOTOR[id] || MOTOR.tornado; loadLoop(k); const m = motor = {g: a.createGain(), src: null};
  m.g.gain.value = 0; m.g.connect(a.destination);
  LOOPS[k].then(buf => { if (!buf || motor !== m) return; const t = a.currentTime, src = a.createBufferSource(); src.buffer = buf; src.loop = true; m.src = src;
    src.playbackRate.setValueAtTime(0.45 * base, t); src.playbackRate.setTargetAtTime(1.05 * base, t, 0.25); m.g.gain.setTargetAtTime(0.42, t, 0.15); src.connect(m.g); src.start(t); }); }
function motorOff() { if (!motor || !AC) return; const t = AC.currentTime, m = motor; motor = null; m.g.gain.setTargetAtTime(0, t, 0.25);
  if (m.src) m.src.playbackRate.setTargetAtTime(0.35, t, 0.3); setTimeout(() => { try { m.src && m.src.stop(); m.g.disconnect(); } catch (e) {} }, 1200); }
// menu music (Ruaridh's track) starts with the intro. Browsers only allow sound after a click or key on a cold load,
// so if it's blocked the intro waits on the hex screen with a "tap to start" prompt (Craig 2026-12-19: music from the title).
function musicStart() { const m = window.__music; if (!m || !T.sound) return Promise.resolve(true); m.volume = Math.max(m.volume, 0.45); return m.play().then(() => true, () => false); }

// ---- the intro itself
let cur = null;
function play() {
  if (cur) cur.kill();
  if (!innerWidth || !innerHeight) { requestAnimationFrame(play); return; }   // the claude.ai viewer sizes its frame after the page loads
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  const box = document.createElement('section'); box.id = 'intro'; box.setAttribute('aria-label', 'Hoover It! A game by Ruaridh Bunyan');
  box.style.cssText = `position:fixed;inset:0;z-index:90;background:${CREAM};overflow:hidden;cursor:pointer`;
  const mk = z => { const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; c.style.cssText = `position:absolute;inset:0;width:100%;height:100%;display:block;z-index:${z}`; const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return [c, x]; };
  const [bgC, bg] = mk(0), [mainC, g] = mk(1), [topC, tg] = mk(3);
  const glC = document.createElement('canvas'); glC.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;z-index:2';
  box.append(bgC, mainC, glC, topC); document.body.appendChild(box);
  const fx = document.createElement('canvas'); fx.width = W * dpr; fx.height = H * dpr; fx.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:91;pointer-events:none';
  const fc = fx.getContext('2d'); fc.setTransform(dpr, 0, 0, dpr, 0, 0); document.body.appendChild(fx);

  // faint hex tile pattern, drawn once
  { const s = Math.max(30, Math.min(52, W / 26)), w = R3 * s; bg.fillStyle = CREAM; bg.fillRect(0, 0, W, H);
    for (let row = -1; row < H / (1.5 * s) + 1; row++) for (let c = -1; c < W / w + 1; c++) { const x = c * w + (row & 1 ? w / 2 : 0), y = row * 1.5 * s;
      bg.beginPath(); hexPath(bg, x, y, s - 2); if ((c * 7 + row * 3) % 5 === 0) { bg.fillStyle = 'rgba(255,126,182,.06)'; bg.fill(); } bg.strokeStyle = 'rgba(59,31,92,.07)'; bg.lineWidth = 2; bg.stroke(); }
    const v = bg.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6); v.addColorStop(0, 'rgba(246,234,217,0)'); v.addColorStop(1, 'rgba(214,190,170,.35)');
    bg.fillStyle = v; bg.fillRect(0, 0, W, H); }

  // layout: the title, its splat and the subtitle, as separate pieces the hoover can eat one by one
  const fs = Math.min(W * 0.15, H * 0.2), ty = H * 0.45, sfs = Math.max(16, fs * 0.21), sy = ty + fs * 1.14, ROT = -3 * Math.PI / 180;
  const FONT = s => `600 ${s}px Fredoka, system-ui, sans-serif`;
  const items = [];   // {kind, x, y, r|ch, size, eaten, suck}
  const layText = (str, size, cx, cy, rot, kind, R, track = 0) => { g.font = FONT(size); const tw = g.measureText(str).width + track * size * (str.length - 1); let x = -tw / 2;
    for (const ch of str) { const cw = g.measureText(ch).width + track * size; if (ch !== ' ') { const lx = x + (cw - track * size) / 2, px = cx + lx * Math.cos(rot), py = cy + lx * Math.sin(rot);
      items.push({kind, ch, size, x: px, y: py, rot, R, i: items.length}); } x += cw; } return tw; };   // track: extra letter spacing (Craig 2026-12-19: the subtitle was too tight)
  let titleW = 0, subW = 0; const rnd = rng(1797);
  function layout() {
    items.length = 0; titleW = layText('Hoover It!', fs, W / 2, ty, ROT, 'title', fs * 0.95); subW = layText('a game by Ruaridh Bunyan', sfs, W / 2, sy, 0, 'sub', fs * 0.55, 0.06);
    // the splat: a cluster of overlapping blobs, a few drips and flung droplets
    const rx = titleW * 0.6, ry = fs * 0.62;
    for (let k = 0; k < 46; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 0.82, x = W / 2 + Math.cos(a) * rx * d, y = ty + Math.sin(a) * ry * d;
      items.push({kind: 'blob', x, y, r: fs * (0.2 + rnd() * 0.16) * (1.1 - d * 0.4), R: fs * 1.05}); }
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283 + rnd() * 0.3, x = W / 2 + Math.cos(a) * rx * 0.95, y = ty + Math.sin(a) * ry * 0.95;
      items.push({kind: 'blob', x, y, r: fs * (0.1 + rnd() * 0.1), R: fs * 1.05}); }
    for (let k = 0; k < 5; k++) { const x = W / 2 + (rnd() - 0.5) * rx * 1.5, len = fs * (0.15 + rnd() * 0.25);   // drips run down from the bottom edge
      for (let j = 0; j < 5; j++) items.push({kind: 'blob', x, y: ty + ry * 0.7 + len * j / 4, r: fs * (0.075 - j * 0.006), R: fs * 1.05}); }
    for (let k = 0; k < 22; k++) { const a = rnd() * 6.283, d = 1.15 + rnd() * 0.75;
      items.push({kind: 'drop', x: W / 2 + Math.cos(a) * rx * d, y: ty + Math.sin(a) * ry * d * 1.1, r: fs * (0.025 + rnd() * 0.05), mint: rnd() < 0.25, R: fs * 1.15, d}); }
  }
  layout();

  // ---- the hoover, in its own transparent WebGL canvas, lit like the game
  const id = pick === 'random' ? STARTERS[Math.random() * 3 | 0] : pick;
  let rd = null, scene, cam, hvG, mdl, u = {}, scale = 1, nozzleOff = 0.35;
  try {
    rd = new THREE.WebGLRenderer({canvas: glC, alpha: true, antialias: true}); rd.setPixelRatio(dpr); rd.setSize(W, H, false); rd.setClearColor(0, 0);
    rd.outputEncoding = THREE.sRGBEncoding; rd.toneMapping = THREE.ACESFilmicToneMapping; rd.toneMappingExposure = 1.05;
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(30, W / H, 0.5, 100);
    const E = 48 * Math.PI / 180, D = 12; cam.position.set(0, D * Math.sin(E), D * Math.cos(E)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    scene.add(new THREE.HemisphereLight('#fff6ea', '#7d6a5c', 0.95)); const sun = new THREE.DirectionalLight('#fff1de', 1.3); sun.position.set(-5, 11, 7); scene.add(sun);
    const fill = new THREE.DirectionalLight('#cfe0ff', 0.4); fill.position.set(6, 6, 9); scene.add(fill);
    mdl = T.hooverModel(id); u = mdl.userData || {};
    const bb = new THREE.Box3().setFromObject(mdl), sz = bb.getSize(new THREE.Vector3());
    const ppu = H / (2 * D * Math.tan(15 * Math.PI / 180));   // pixels per world unit at the middle of the floor
    scale = clamp(fs * 1.9 / (sz.y * ppu), 0.5, 20); nozzleOff = Math.max(sz.z, sz.x) * 0.42 * scale;
    hvG = new THREE.Group(); hvG.visible = false; hvG.add(mdl); mdl.scale.multiplyScalar(scale); scene.add(hvG);
    mdl.traverse(o => { if (o.name === 'edge' && o.material && o.material.uniforms) { o.material = o.material.clone(); o.material.uniforms.t.value *= scale * 1.1; } });
    if (u.setFill) u.setFill(0);
  } catch (e) { console.warn('intro hoover', e); rd = null; }
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const toFloor = (x, y) => { ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, -(y / H) * 2 + 1), cam); const p = new THREE.Vector3(); ray.ray.intersectPlane(plane, p); return p; };
  const toScreen = p => { const v = p.clone().project(cam); return {x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H}; };
  // route: in from the left along the title, U-turn down, back along the subtitle, then into the middle
  let curve = null, len = 1;
  if (rd) { const L = W / 2 - Math.max(titleW, subW) / 2, Rt = W / 2 + titleW / 2, rowT = ty + fs * 0.12, rowS = sy + sfs * 0.3, turn = Math.min(fs * 0.55, (rowS - rowT) / 2 + fs * 0.25);
    const pts = [[-fs * 1.6, rowT + titleW * 0.06], [L - fs * 0.2, rowT + (Rt - L) * 0.03], [Rt + fs * 0.25, rowT - (Rt - L) * 0.02], [Rt + fs * 0.25 + turn, (rowT + rowS) / 2],
      [Rt + fs * 0.1, rowS], [W / 2 + subW / 2, rowS + fs * 0.05], [W / 2 - subW / 2 - fs * 0.15, rowS + fs * 0.05], [W / 2 - subW / 2 - fs * 0.5, rowS - fs * 0.5], [W / 2 - fs * 0.3, ty + fs * 0.62], [W / 2, ty + fs * 0.6]];
    curve = new THREE.CatmullRomCurve3(pts.map(p => toFloor(p[0], p[1])), false, 'centripetal', 0.5); len = curve.getLength(); }

  // ---- timeline (seconds): 0.25 splat · 0.9 subtitle · 2.0 hoover drives in · then a hop and the hex ripple
  const T_SPLAT = 0.35, T_SUB = 0.95, T_DRIVE = 2.0, DRIVE = clamp(len / 7.5, 3.2, 4.6);
  let clockT = 0, last = performance.now(), raf = 0, done = false, phase = 'show', endT = 0, hvPos = null, heading = Math.PI / 2, splatted = false, eaten = 0, shake = 0, slurp = false;
  const total = items.length;
  const fontsReady = (document.fonts && document.fonts.load ? Promise.race([document.fonts.load(FONT(100)), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(() => { layout(); });
  let started = false, gate = false;
  const begin = () => { if (started || done) return; gate = false; started = true; ac(); loadLoop((MOTOR[id] || MOTOR.tornado)[0]); };
  fontsReady.then(() => musicStart()).then(ok => { if (ok) begin(); else gate = true; });

  function nozzle() { if (!hvPos) return null; const p = hvPos.clone().add(new THREE.Vector3(Math.sin(heading) * nozzleOff, 0, Math.cos(heading) * nozzleOff)); return toScreen(p); }
  function drawPiece(c, it, x, y, s, rot) {
    if (s <= 0.01) return;
    if (it.kind === 'blob' || it.kind === 'drop') { c.beginPath(); c.arc(x, y, it.r * s, 0, 6.283); c.fillStyle = it.mint ? MINT : PINK; c.fill(); return; }
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.font = FONT(it.size); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (it.kind === 'title') { c.fillStyle = INK; c.fillText(it.ch, 0, it.size * 0.07); c.lineWidth = it.size * 0.15; c.strokeStyle = INK; c.strokeText(it.ch, 0, 0); c.fillStyle = '#fff'; c.fillText(it.ch, 0, 0); }
    else { c.fillStyle = INK; c.fillText(it.ch, 0, 0); }
    c.restore();
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; if (started) clockT += dt; const t = clockT;   // capped steps, so a busy first load slows the intro rather than skipping it
    g.clearRect(0, 0, W, H); tg.clearRect(0, 0, W, H);
    if (gate) { const k = 1 + 0.04 * Math.sin(now / 260), r = Math.min(W, H) * 0.16; g.save(); g.translate(W / 2, H / 2); g.scale(k, k);
      g.beginPath(); hexPath(g, 0, 0, r); g.fillStyle = PINK; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
      g.beginPath(); g.moveTo(-r * 0.16, -r * 0.24); g.lineTo(r * 0.26, 0); g.lineTo(-r * 0.16, r * 0.24); g.closePath(); g.fillStyle = '#fff'; g.fill();
      g.font = FONT(Math.max(16, r * 0.2)); g.textAlign = 'center'; g.fillStyle = INK; g.fillText('Tap or press any key', 0, r * 1.35); g.restore(); }
    // splat: thrown at the screen (big, see-through), squashes flat on impact and wobbles to rest
    const ts = t - T_SPLAT; let sx = 1, syy = 1, al = 1, blobS = 1;
    if (!still) { if (ts < 0) { al = 0; blobS = 0; } else if (ts < 0.13) { const k = ts / 0.13; sx = syy = 2.4 - 1.4 * k * k; al = k; blobS = 0; }
      else { const k = ts - 0.13; if (!splatted) { splatted = true; shake = 1; sndSplat(); }
        const w = Math.exp(-k * 7) * Math.sin(k * 26); sx = 1 + 0.28 * w; syy = 1 - 0.3 * w; blobS = back(clamp(k / 0.32, 0, 1)); } }
    else if (!splatted) { splatted = true; }
    shake = Math.max(0, shake - dt * 4); const shx = (Math.random() - 0.5) * 16 * shake * shake, shy = (Math.random() - 0.5) * 16 * shake * shake;
    g.save(); g.translate(shx, shy);
    // the hoover's soft shadow sits under everything it hasn't eaten yet
    if (hvPos) { const p = toScreen(hvPos); g.save(); g.translate(p.x, p.y); g.scale(1, 0.42); const rr = fs * 0.62, gr = g.createRadialGradient(0, 0, 0, 0, 0, rr);
      gr.addColorStop(0, 'rgba(59,31,92,.28)'); gr.addColorStop(1, 'rgba(59,31,92,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rr, 0, 6.283); g.fill(); g.restore(); }
    // blob outline pass then fill pass, so the overlapping circles read as one splat with an ink edge
    const scl = (x, y, s) => [W / 2 + (x - W / 2) * s * sx, ty + (y - ty) * s * syy];
    if (blobS > 0) { g.beginPath(); for (const it of items) if ((it.kind === 'blob') && !it.suck && !it.eaten) { const [x, y] = scl(it.x, it.y, blobS); g.moveTo(x + it.r * blobS + 3.5, y); g.arc(x, y, it.r * blobS + 3.5, 0, 6.283); }
      g.fillStyle = INK; g.fill();
      g.beginPath(); for (const it of items) if ((it.kind === 'blob') && !it.suck && !it.eaten) { const [x, y] = scl(it.x, it.y, blobS); g.moveTo(x + it.r * blobS, y); g.arc(x, y, it.r * blobS, 0, 6.283); }
      g.fillStyle = PINK; g.fill();
      for (const it of items) if (it.kind === 'drop' && !it.suck && !it.eaten) { const k = clamp((ts - 0.13) / (0.25 + it.d * 0.1), 0, 1), e = ease(k);   // droplets fly out from the middle and stick
        const x = W / 2 + (it.x - W / 2) * e, y = ty + (it.y - ty) * e; g.beginPath(); g.arc(x, y, it.r + 2, 0, 6.283); g.fillStyle = INK; g.fill(); drawPiece(g, it, x, y, 1, 0); } }
    for (const it of items) if (it.kind === 'title' && !it.suck && !it.eaten && al > 0) { g.globalAlpha = al; const [x, y] = scl(it.x, it.y, 1); g.save(); g.translate(x, y); g.scale(sx, syy); drawPiece(g, it, 0, 0, 1, it.rot); g.restore(); g.globalAlpha = 1; }
    // subtitle pops in letter by letter
    let si = 0; for (const it of items) if (it.kind === 'sub' && !it.suck && !it.eaten) { const k = still ? 1 : clamp((t - T_SUB - si * 0.022) / 0.28, 0, 1); si++;
      if (k > 0) { drawPiece(g, it, it.x, it.y - (1 - k) * sfs * 0.6, back(k), (1 - k) * 0.6); } }
    g.restore();

    // the hoover drives the route, sucking up whatever comes near its nozzle
    if (rd && !still) {
      const td = t - T_DRIVE;
      if (td >= 0 && phase === 'show') { phase = 'drive'; hvG.visible = true; motorOn(id); }
      if (phase === 'drive' || phase === 'hop') {
        let speed = 0;
        if (phase === 'drive') { const k = clamp(td / DRIVE, 0, 1), pu = k < 0.9 ? k : 0.9 + 0.1 * Math.sin((k - 0.9) / 0.1 * Math.PI / 2);   // eases to a stop at the end
          const p = curve.getPointAt(pu), tan = curve.getTangentAt(Math.min(0.999, pu));
          hvPos = p; heading = Math.atan2(tan.x, tan.z); speed = len / DRIVE;
          if (k >= 1) { phase = 'hop'; endT = t; motorOff(); slurp = true; } }
        const hopK = phase === 'hop' ? t - endT : 0;
        let face = heading, y = 0, sq = 1;
        if (phase === 'hop') { const k = clamp(hopK / 0.35, 0, 1); let d = -heading; d = Math.atan2(Math.sin(d), Math.cos(d)); face = heading + d * ease(k);   // turn to face us
          const h = clamp((hopK - 0.3) / 0.45, 0, 1); y = Math.sin(Math.PI * h) * nozzleOff * 0.9; sq = 1 + 0.12 * Math.sin(Math.PI * h * 2);
          if (hopK > 0.95 && !done) { finish(true); } }
        hvG.position.copy(hvPos); hvG.position.y = y; hvG.rotation.y = face; hvG.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
        if (u.tick) u.tick(dt, speed / Math.max(scale, 0.01) * 0.6);
        // start sucking anything within reach of the nozzle
        const n = nozzle();
        if (n && (phase === 'drive' || slurp)) for (const it of items) if (!it.suck && !it.eaten) { const [x, y2] = it.kind === 'drop' ? [it.x, it.y] : scl(it.x, it.y, it.kind === 'blob' ? blobS : 1);
          if (slurp || Math.hypot(x - n.x, y2 - n.y) < it.R) { it.suck = {t: t, x, y: y2, spin: (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 5)}; if (it.kind === 'title' || it.kind === 'sub') sndPop(it.kind === 'title' ? 1 : 1.5); } }
        // letters and splat spin into the nozzle (drawn on top so they disappear into it)
        slurp = false; const n2 = n || {x: W / 2, y: H / 2};
        for (const it of items) if (it.suck && !it.eaten) { const k = clamp((t - it.suck.t) / (it.kind === 'title' ? 0.38 : 0.28), 0, 1), e = easeIn(k);
          const sw = Math.sin(k * Math.PI) * (it.kind === 'title' ? fs * 0.35 : fs * 0.15) * (it.suck.spin > 0 ? 1 : -1);
          const x = it.suck.x + (n2.x - it.suck.x) * e, y2 = it.suck.y + (n2.y - it.suck.y) * e - sw;
          drawPiece(tg, it, x, y2, it.kind === 'blob' ? (1 - ease(k)) * 0.8 : 1 - e * 0.92, (it.rot || 0) + it.suck.spin * k * k);
          if (k >= 1) { it.eaten = true; eaten++; if (u.setFill) u.setFill(Math.min(1, eaten / total * 1.1)); } }
      }
      rd.render(scene, cam);
    } else if (t > (still ? 1.6 : T_DRIVE + 0.6) && !done) finish(true);
  }
  // hex ripple bloom out from the hoover (the game's screen change), revealing the start menu
  function finish(anim) {
    if (done) return; done = true; motorOff();
    const end = () => { cancelAnimationFrame(raf); box.remove(); fx.remove(); if (rd) { mdl && mdl.traverse(o => { if (o.geometry) o.geometry.dispose(); }); rd.dispose(); if (rd.forceContextLoss) rd.forceContextLoss(); } if (cur && cur.box === box) cur = null; removeEventListener('keydown', onKey, true); removeEventListener('resize', onResize); };
    if (anim === 'now') { end(); return; }
    if (!anim || still) { box.style.transition = 'opacity .35s'; box.style.opacity = 0; setTimeout(end, 360); return; }
    const o = hvPos ? toScreen(hvPos.clone().setY(nozzleOff * 0.5)) : {x: W / 2, y: H / 2}, s = Math.max(W, H) / 10, w = R3 * s, tiles = [];
    for (let row = -1; row < H / (1.5 * s) + 1; row++) for (let c = -1; c < W / w + 1; c++) tiles.push({x: c * w + (row & 1 ? w / 2 : 0), y: row * 1.5 * s});
    const far = Math.max(...tiles.map(q => Math.hypot(q.x - o.x, q.y - o.y))); tiles.forEach(q => q.d = Math.hypot(q.x - o.x, q.y - o.y) / far);
    const TT = 950, TD = 360, s0 = performance.now();
    const step = now => { const el = now - s0; let path = `M0 0H${W}V${H}H0Z`; fc.clearRect(0, 0, W, H);
      for (const q of tiles) { const p = clamp((el - q.d * (TT - TD)) / TD, 0, 1), r = s * 1.03 * ease(p);
        if (r > 0.5) path += 'M' + [0, 1, 2, 3, 4, 5].map(i => { const a = (60 * i - 90) * Math.PI / 180; return (q.x + r * Math.cos(a)).toFixed(1) + ' ' + (q.y + r * Math.sin(a)).toFixed(1); }).join('L') + 'Z';
        if (p > 0 && p < 1) { fc.beginPath(); hexPath(fc, q.x, q.y, Math.max(r, 2)); const f = 1 - p / 0.55; if (f > 0) { fc.fillStyle = `rgba(255,126,182,${Math.min(1, f)})`; fc.fill(); }
          fc.strokeStyle = INK; fc.lineWidth = 3 * (1 - Math.abs(p - 0.5) * 2) + 1; fc.stroke(); } }
      box.style.clipPath = `path(evenodd, '${path}')`;
      if (el < TT) requestAnimationFrame(step); else end(); };
    requestAnimationFrame(step);
  }
  const tapped = () => { if (gate) { musicStart(); begin(); return; } ac(); if (!done) finish(true); };
  const onKey = e => { if (!cur) return; e.preventDefault(); e.stopImmediatePropagation(); tapped(); };
  let rsz = 0; const onResize = () => { clearTimeout(rsz); rsz = setTimeout(() => { if (!done && cur) play(); }, 150); };   // a resize lays the intro out again from the start
  box.addEventListener('pointerdown', e => { e.preventDefault(); tapped(); });
  addEventListener('keydown', onKey, true); addEventListener('resize', onResize);
  cur = {finish: () => { if (!done) finish(false); }, kill: () => { clearTimeout(rsz); if (!done) finish('now'); }, box};
  raf = requestAnimationFrame(frame);
}

// ---- options tray: which hoover does the intro, and a replay button
const tray = document.getElementById('tray'), before = document.getElementById('titleB');
if (tray && before) {
  const mkB = (v, label, tip) => { const b = document.createElement('button'); b.dataset.introHv = v; b.textContent = label; b.title = tip; b.setAttribute('aria-pressed', pick === v); return b; };
  const bs = [mkB('random', 'Intro: Random hoover', 'A different starter hoover eats the title each time'), mkB('tornado', 'Tornado', 'Tornado eats the title'), mkB('bumble', 'Bumble', 'Bumble eats the title'), mkB('buffy', 'Buffy', 'Buffy eats the title')];
  const rp = document.createElement('button'); rp.textContent = 'Replay intro'; rp.title = 'Play the title intro again';
  for (const b of [...bs, rp]) { tray.insertBefore(b, before); b.addEventListener('click', e => { e.stopPropagation();
    if (b === rp) { before.click(); setTimeout(play, 60); return; }
    pick = b.dataset.introHv; try { localStorage.setItem(HV_KEY, pick); } catch (e) {} for (const o of bs) o.setAttribute('aria-pressed', o === b); }); }
}
window.__intro = {play, get pick() { return pick; }};
play();
})();
