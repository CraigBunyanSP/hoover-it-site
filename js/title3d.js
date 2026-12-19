// Hoover It! 3D start menu: the picked "Honeycomb front door" (Craig, 2026-12-10), brought into the 3D game (2026-12-14).
// Layers: a faded honeycomb of sketched rooms, falling litter (the game's own 3D litter, rendered once to sprites)
// mixed with falling hoovers, then the logo band and the hex buttons PLAY / How to play / Sound.
(function () {
const $ = id => document.getElementById(id), T = window.__title3d;
const R3 = Math.sqrt(3), bgSvg = $('tSvg'), svg = $('tFg'), lit = $('tLit'), lc = lit.getContext('2d');
const TR = ['classroom', 'cloakroom', 'library', 'gym', 'hall', 'kitchen', 'yard'];
const hp = (x, y, r) => [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 180 * (60 * i - 90); return (x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1); }).join(' ');
function build() {
  const W = innerWidth, H = innerHeight;
  bgSvg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const r = Math.max(50, Math.min(112, W / 5.2, H / 6)), Wr = R3 * r, band = Math.max(120, Math.min(r * 1.6, H * 0.24)), bandY = Math.max(H * 0.08, (H - band - 3.2 * r) / 2 - r * 0.3);
  const playY = bandY + band + r * 1.2, r0 = 1, oy = playY - r0 * 1.5 * r, ox = W / 2 - Wr / 2;
  const P = (c, row) => ({x: c * Wr + (row & 1 ? Wr / 2 : 0) + ox, y: row * 1.5 * r + oy});
  let b = `<defs><filter id="tsk"><feColorMatrix type="saturate" values="0.15"/><feComponentTransfer><feFuncA type="linear" slope="0.55"/></feComponentTransfer></filter></defs>`;
  const rowMin = Math.floor(-oy / (1.5 * r)) - 1, rowMax = Math.ceil((H - oy) / (1.5 * r)) + 1, cMin = Math.floor(-ox / Wr) - 2, cMax = Math.ceil((W - ox) / Wr) + 1; let n = 0;
  for (let row = rowMin; row <= rowMax; row++) for (let c = cMin; c <= cMax; c++) {
    const p = P(c, row), id = 'tc' + (n++), img = TR[((c * 3 + row * 5) % 7 + 7) % 7];
    b += `<clipPath id="${id}"><polygon points="${hp(p.x, p.y, r - 3)}"/></clipPath><polygon points="${hp(p.x, p.y, r - 3)}" fill="#f4ead8"/><image href="rooms/${img}.jpg" x="${p.x - r * 1.02}" y="${p.y - r}" width="${r * 2.04}" height="${r * 2.04}" clip-path="url(#${id})" filter="url(#tsk)" opacity=".9"/><polygon points="${hp(p.x, p.y, r - 3)}" fill="none" stroke="#d9c4b0" stroke-width="2"/>`;
  }
  bgSvg.innerHTML = b;
  let s = `<defs><filter id="tds" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="0" flood-color="#3b1f5c" flood-opacity=".18"/></filter></defs>`;
  const btn = (p, act, lines, fill, col, fs, aria) => `<g class="tb" data-act="${act}" tabindex="0" role="button" aria-label="${aria || lines.join(' ')}" filter="url(#tds)"><polygon class="bg" points="${hp(p.x, p.y, r - 3)}" fill="${fill}" stroke="#3b1f5c" stroke-width="4"/>${lines.map((t, i) => `<text x="${p.x}" y="${p.y + fs * 0.35 + (i - (lines.length - 1) / 2) * fs * 1.05}" text-anchor="middle" font-size="${fs}" font-weight="600" fill="${col}" pointer-events="none">${t}</text>`).join('')}</g>`;
  s += `<g class="tpulse">${btn(P(0, r0), 'play', ['PLAY'], '#ff3f97', '#fff', Math.round(r * 0.42))}</g>`;
  s += btn(P(0, r0 + 1), 'how', ['How to', 'play'], '#b69cff', '#fff', Math.round(r * 0.24), 'How to play');
  s += btn(P(1, r0 + 1), 'sound', [T.sound ? 'Sound on' : 'Sound off'], '#fff', '#3b1f5c', Math.round(r * 0.22));
  const fs = Math.min(W * 0.13, band * 0.64), ly = bandY + band * 0.86;
  s += `<rect x="0" y="${bandY}" width="${W}" height="${band}" fill="#fff1e6" opacity=".93"/><line x1="0" y1="${bandY}" x2="${W}" y2="${bandY}" stroke="#ff7eb6" stroke-width="5"/><line x1="0" y1="${bandY + band}" x2="${W}" y2="${bandY + band}" stroke="#ff7eb6" stroke-width="5"/>`;
  s += `<text x="${W / 2}" y="${bandY + band * 0.2}" text-anchor="middle" font-size="${Math.max(13, band * 0.13)}" fill="#3b1f5c">It's after home time and the school is a tip</text>`;
  s += `<g transform="rotate(-3 ${W / 2} ${ly})"><text x="${W / 2}" y="${ly}" text-anchor="middle" font-size="${fs}" font-weight="600" fill="#fff" stroke="#3b1f5c" stroke-width="${fs * 0.16}" stroke-linejoin="round" paint-order="stroke">Hoover It!</text><text x="${W / 2}" y="${ly}" text-anchor="middle" font-size="${fs}" font-weight="600" fill="#ff3f97">Hoover It!</text></g>`;
  svg.innerHTML = s;
  const dpr = Math.min(2, devicePixelRatio || 1); lit.width = W * dpr; lit.height = H * dpr; lc.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// ---- litter sprites: the shared 3D litter rendered once, from a few angles each ----
const SPR = [];
(function bake() {
  const THREE = T.THREE, LIT = T.LIT, N = 96;
  try {
    const rd = new THREE.WebGLRenderer({alpha: true, antialias: true, preserveDrawingBuffer: true});
    rd.setSize(N, N); rd.setClearColor(0, 0); if ('outputEncoding' in rd) rd.outputEncoding = THREE.sRGBEncoding;
    const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1.25, 1.25, 1.25, -1.25, 0.1, 20);
    cam.position.set(0, 4, 3); cam.lookAt(0, 0, 0);
    sc.add(new THREE.HemisphereLight(0xfff6ea, 0x6a5a70, 1.0));
    const sun = new THREE.DirectionalLight(0xffffff, 0.9); sun.position.set(2, 5, 3); sc.add(sun);
    for (const it of LIT.ITEMS) {
      for (let k = 0; k < 2; k++) {
        const {obj} = LIT.build(it.id); obj.rotation.set(Math.random() * 0.8, Math.random() * Math.PI * 2, Math.random() * 0.5);
        sc.add(obj); rd.render(sc, cam); sc.remove(obj);
        const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').drawImage(rd.domElement, 0, 0);
        SPR.push({img: c, s: (it.size || 1)});
        obj.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      }
    }
    rd.dispose(); if (rd.forceContextLoss) rd.forceContextLoss();
  } catch (e) { console.warn('title litter', e); }
})();

// ---- falling litter plus falling hoovers (Craig 2026-12-12) ----
const bits = [], HDIR = ['down_left', 'down_right', 'up_left', 'up_right'], HV = ['tornado', 'bumble', 'buffy', 'sooky'], hvImg = {};
const hvSrc = (h, d) => `sprites/${h === 'bumble' ? `bumble_${d}_${['empty', 'half', 'full'][Math.random() * 3 | 0]}` : `${h}_${d}`}.png`;
function hvGet(src) { if (!hvImg[src]) { const i = new Image(); i.src = src; hvImg[src] = i; } return hvImg[src]; }
function spawnHv(top) { const W = innerWidth, H = innerHeight;
  return {hv: hvGet(hvSrc(HV[Math.random() * 4 | 0], HDIR[Math.random() * 4 | 0])), x: Math.random() * W, y: top ? -120 - Math.random() * H * 0.4 : Math.random() * H,
    vy: 28 + Math.random() * 30, sw: 0.4 + Math.random() * 0.8, ph: Math.random() * 6.28, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 1.2, s: 0.55 + Math.random() * 0.35}; }
function spawn(top) { if (Math.random() < 0.2 || !SPR.length) return spawnHv(top); const W = innerWidth, H = innerHeight, sp = SPR[Math.random() * SPR.length | 0];
  return {sp, x: Math.random() * W, y: top ? -60 - Math.random() * H * 0.3 : Math.random() * H, vy: 35 + Math.random() * 55, sw: 0.6 + Math.random() * 1.4,
    ph: Math.random() * 6.28, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 2.2, s: (0.5 + Math.random() * 0.35) * (0.7 + 0.3 * sp.s)}; }
function seed() { bits.length = 0; const n = Math.round(Math.min(34, innerWidth * innerHeight / 36000));
  for (let i = 0; i < n; i++) bits.push(spawn(false)); for (let i = 0, m = Math.max(2, Math.round(n / 6)); i < m; i++) bits.push(spawnHv(false)); }
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lt = performance.now();
function tick(now) {
  const dt = still ? 0 : Math.min(0.05, (now - lt) / 1000); lt = now;
  const t = $('title');
  if (!t.hidden) { const W = innerWidth, H = innerHeight; lc.clearRect(0, 0, W, H);
    for (const b of bits) {
      b.y += b.vy * dt; b.ph += dt * b.sw; b.rot += b.vr * dt;
      if (b.y > H + (b.hv ? 130 : 70)) { for (const k in b) delete b[k]; Object.assign(b, spawn(true)); }
      lc.save(); lc.translate(b.x + Math.sin(b.ph) * 18, b.y); lc.rotate(Math.sin(b.ph * 0.7) * 0.5 + b.rot * 0.15); lc.scale(b.s, b.s);
      if (b.hv) { if (b.hv.complete && b.hv.naturalWidth) lc.drawImage(b.hv, -64, -64, 128, 128); }
      else lc.drawImage(b.sp.img, -48, -48, 96, 96);
      lc.restore();
    } }
  requestAnimationFrame(tick);
}
function act(a) {
  if (!a) return;
  if (a === 'play') { if (window.__screens) window.__screens.openPick(); else T.play(); }
  else if (a === 'how') { $('tHow').hidden = false; $('tHowX').focus(); }
  else if (a === 'sound') { T.toggleSound(); build(); }
}
svg.addEventListener('click', e => { const t = e.target.closest('.tb'); if (t) act(t.dataset.act); });
svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const t = e.target.closest('.tb'); if (t) { e.preventDefault(); act(t.dataset.act); } } });
$('tHowX').onclick = () => { $('tHow').hidden = true; };
addEventListener('keydown', e => {
  if ($('title').hidden) return;
  if (e.key === 'Escape' && !$('tHow').hidden) { $('tHow').hidden = true; e.stopPropagation(); }
  else if (e.key === 'Enter' && $('tHow').hidden && $('scPick').hidden && $('scMap').hidden && !e.target.closest?.('.tb')) { e.preventDefault(); window.__screens.openPick(); }
}, true);
window.__titleShown = () => { build(); seed(); };
addEventListener('resize', () => { build(); seed(); }); build(); seed(); requestAnimationFrame(tick);
if (document.fonts) document.fonts.ready.then(build);
})();
