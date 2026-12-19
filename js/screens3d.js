// Hoover It! 3D: the picked menu screens from the 2D game (Craig, 2026-12-10), brought into the 3D game (2026-12-14).
//   Hoover picker A "Hex cards": staggered hex cards over the faded comb, stats panel underneath.
//   School map "Honeycomb school": the six Aberfoyle rooms in a comb; locked rooms stay pencil sketches.
//   Transition A "Ripple bloom": each screen change re-tiles hex by hex from where you clicked.
(function () {
const $ = id => document.getElementById(id), T = window.__title3d, R3 = Math.sqrt(3);
const hp = (x, y, r) => [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 180 * (60 * i - 90); return (x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1); }).join(' ');
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------- ripple bloom
const fx = document.createElement('canvas'); fx.id = 'hexfx'; document.body.appendChild(fx); const fc = fx.getContext('2d');
let last = {x: null, y: null, t: 0}, run = null;
addEventListener('pointerdown', e => { last = {x: e.clientX, y: e.clientY, t: performance.now()}; }, true);
function cleanup() { if (!run) return; const r = run; run = null; cancelAnimationFrame(r.raf);
  for (const e of r.els) { e.style.clipPath = ''; e.style.zIndex = ''; } r.done && r.done(); fc.clearRect(0, 0, fx.width, fx.height); }
// mode 'in': the element tiles in over what's there. mode 'out': the element is eaten away hex by hex, showing what's under it.
function ripple(el, mode, done) {
  cleanup();
  if (still()) { done && done(); return; }
  const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1); fx.width = W * dpr; fx.height = H * dpr; fc.setTransform(dpr, 0, 0, dpr, 0, 0);
  const recent = performance.now() - last.t < 1500 && last.x != null, ox = recent ? last.x : W / 2, oy = recent ? last.y : H / 2;
  const s = Math.max(W, H) / 10, Wr = R3 * s, tiles = [];
  for (let row = -1; row < H / (1.5 * s) + 1; row++) for (let c = -1; c < W / Wr + 1; c++) tiles.push({x: c * Wr + (row & 1 ? Wr / 2 : 0), y: row * 1.5 * s});
  const maxD = Math.max(...tiles.map(t => Math.hypot(t.x - ox, t.y - oy))); tiles.forEach(t => { t.d = Math.hypot(t.x - ox, t.y - oy) / maxD; });
  const TT = 820, TD = 330, t0 = performance.now(), ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3);
  run = {els: [el], raf: 0, done}; el.style.zIndex = 70;
  const box = `M-10 -10H${W + 10}V${H + 10}H-10Z`;
  function frame(now) { if (!run) return; const t = now - t0; let path = '', fin = true; fc.clearRect(0, 0, W, H);
    for (const q of tiles) { let p = (t - q.d * (TT - TD)) / TD; if (p < 1) fin = false; if (p <= 0) continue; p = Math.min(1, p);
      const r = s * 1.03 * ease(p), pts = [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 180 * (60 * i - 90); return [q.x + r * Math.cos(a), q.y + r * Math.sin(a)]; });
      path += 'M' + pts.map(v => v[0].toFixed(1) + ' ' + v[1].toFixed(1)).join('L') + 'Z';
      if (p < 1) { fc.beginPath(); pts.forEach((v, i) => i ? fc.lineTo(v[0], v[1]) : fc.moveTo(v[0], v[1])); fc.closePath();
        if (p < 0.55) { fc.fillStyle = `rgba(255,126,182,${1 - p / 0.55})`; fc.fill(); } fc.strokeStyle = '#3b1f5c'; fc.lineWidth = 3 * (1 - p) + 1; fc.stroke(); } }
    el.style.clipPath = mode === 'in' ? (path ? `path('${path}')` : "path('M0 0Z')") : `path(evenodd, '${box}${path}')`;
    if (fin) cleanup(); else run.raf = requestAnimationFrame(frame); }
  el.style.clipPath = mode === 'in' ? "path('M0 0Z')" : '';
  run.raf = requestAnimationFrame(frame);
}
const SCREENS = ['scPick', 'scMap'];
function show(id) {   // id: 'title' | 'scPick' | 'scMap'
  T.menusOn(); const el = $(id), title = $('title');
  if (id === 'title') { title.hidden = false; title.classList.remove('off'); }
  el.hidden = false; ripple(el, 'in', () => { for (const s of SCREENS) if (s !== id) $(s).hidden = true; });
}
// Craig 2026-12-18: wait for the chosen room to load (loading card on the map), then ripple into it.
let going = null;
function intoGame(k) {
  if (going) return; const el = SCREENS.map($).find(e => !e.hidden) || $('title');
  const L = T.levels.find(l => l.id === k), card = document.createElement('div'); card.className = 'lvLoad'; card.setAttribute('role', 'status');
  card.innerHTML = `<div><svg viewBox="-30 -30 60 60" aria-hidden="true"><polygon points="${hp(0, 0, 24)}" fill="#ff3f97" stroke="#3b1f5c" stroke-width="4"/></svg><b>Loading ${L ? L.name : 'the room'}…</b><small>The first time can take a few seconds.</small></div>`;
  const slow = setTimeout(() => el.appendChild(card), 120);   // no flash when it's already loaded
  going = T.startLevel(k).then(ok => {
    clearTimeout(slow); card.remove(); going = null;
    if (!ok) return;
    for (const s of SCREENS) if ($(s) !== el) $(s).hidden = true;
    ripple(el, 'out', () => { el.hidden = true; });
  }, err => { clearTimeout(slow); going = null; if (!card.parentNode) el.appendChild(card);
    card.querySelector('b').textContent = 'Could not load the area. Check the connection and try again.'; card.querySelector('small').textContent = String(err && err.message || err);
    card.onclick = () => card.remove(); });
}

// ---------------- faded comb behind the picker and the map
const TR = ['classroom', 'cloakroom', 'library', 'gym', 'hall', 'kitchen', 'yard'];
function comb(host) { let svg = host.querySelector(':scope>.combBg');
  if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'combBg'); svg.setAttribute('aria-hidden', 'true'); host.prepend(svg); }
  const W = innerWidth, H = innerHeight, r = Math.max(50, Math.min(80, W / 10)), Wr = R3 * r; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  let s = `<defs><filter id="cbsk${host.id}"><feColorMatrix type="saturate" values="0.15"/></filter></defs><g opacity=".3">`; let n = 0;
  for (let row = -1; row < H / (1.5 * r) + 1; row++) for (let c = -1; c < W / Wr + 1; c++) { const x = c * Wr + (row & 1 ? Wr / 2 : 0), y = row * 1.5 * r, id = host.id + 'cb' + (n++);
    s += `<clipPath id="${id}"><polygon points="${hp(x, y, r - 2)}"/></clipPath><image href="rooms/${TR[((c + row * 3) % 7 + 7) % 7]}.jpg" x="${x - r * 1.02}" y="${y - r}" width="${r * 2.04}" height="${r * 2.04}" clip-path="url(#${id})" filter="url(#cbsk${host.id})"/><polygon points="${hp(x, y, r - 2)}" fill="none" stroke="#d9c4b0" stroke-width="1.5"/>`; }
  svg.innerHTML = s + '</g>'; }

// ---------------- hoover picker (hex cards)
const HVS = [
  {id: 'tornado', n: 'Tornado', tag: 'Biggest suction', blurb: 'Bagless cylinder with a see-through bin that swirls as you go. Pulls litter in from a good way off.', stats: {Speed: 3, Reach: 3, Turning: 4}},
  {id: 'bumble', n: 'Bumble', tag: 'Fastest upright', blurb: 'Retro upright with a big balloon bag that puffs up as it fills. Quick in a straight line, wide in the turns.', stats: {Speed: 4, Reach: 4, Turning: 2}},
  {id: 'buffy', n: 'Buffy', tag: 'Widest sweep', blurb: 'Heavy floor polisher with a visor and glowing eyes. Slow, but its wide pad sweeps up everything around it.', stats: {Speed: 1, Reach: 5, Turning: 2}},
  {id: 'sooky', n: 'Sooky', tag: 'No cord', blurb: 'Cordless robot vac with LED eyes. Goes anywhere with no cord to snag, but its battery runs down quickly: zip back to the charging pad to fill it up.', stats: {Speed: 2, Reach: 2, Turning: 5}},
  {id: 'picker', n: 'Mrs T', tag: 'Playground only', blurb: 'A teacher on yard duty with a litter picker. No cord and no battery, and a long reach, but she grabs one bit at a time. She works the playground only, where hoovers can\'t go.', stats: {Speed: 3, Reach: 5, Turning: 5}, lock: () => !T.pickerOpen},
  {id: 'pickerm', n: 'Mr T', tag: 'Playground only', blurb: 'A teacher on yard duty with a litter picker. No cord and no battery, and a long reach, but he grabs one bit at a time. He works the playground only, where hoovers can\'t go.', stats: {Speed: 3, Reach: 5, Turning: 5}, lock: () => !T.pickerOpen},
  {id: 'hoverjet', n: 'Jetson', tag: 'Top unlockable · hover jet', blurb: 'Floats on a cushion of air with no cord and a long battery, and has the strongest suction in the school.', stats: {Speed: 4, Reach: 5, Turning: 4}, need: 12},
  {id: 'steam', n: 'Steamy', tag: 'First unlockable · steam cleaner', blurb: 'A little steam cleaner with a see-through water tank. She puffs steam as she goes, and her hose wand reaches round chair legs.', stats: {Speed: 3, Reach: 4, Turning: 3}, need: 4},
  {id: 'barrel', n: 'Henry', tag: 'Seasonal skins · barrel', blurb: 'A round, smiley barrel with a long hose. It dresses up for the time of year as a Christmas tree, a pumpkin or an Easter egg.', stats: {Speed: 2, Reach: 5, Turning: 4}, need: 8},
];
const SPRITE = id => id === 'bumble' ? 'sprites/bumble_down_right_full.png' : `sprites/${id}_down_right.png`;
const portrait = id => { const p = T.portraits(); return p && p[id] || ((HVS.find(h => h.id === id) || {}).need ? '' : SPRITE(id)); };
let sel = Math.max(0, HVS.findIndex(h => h.id === T.hoover));
const chosen = id => { const p = T.picks; return p ? id === p.indoor || id === p.teacher : id === T.hoover; };
const starTotal = () => T.levels.reduce((a, l) => a + (l.stars || 0), 0);
// honeycomb of hover cards, tiled like the school map; unlockables stay pencil sketches until earned
const COMB = {
  wide: {cols: 5, rows: 2, at: {tornado: [0, 0], bumble: [1, 0], buffy: [2, 0], sooky: [3, 0], picker: [4, 0], steam: [0, 1], barrel: [1, 1], hoverjet: [2, 1], pickerm: [3, 1]}, fill: [[4, 1]]},
  nar: {cols: 3, rows: 3, at: {tornado: [0, 0], bumble: [1, 0], buffy: [2, 0], sooky: [0, 1], picker: [1, 1], pickerm: [2, 1], steam: [0, 2], barrel: [1, 2], hoverjet: [2, 2]}, fill: []},
};
function buildCards() {
  const nar = innerWidth < 640, L = nar ? COMB.nar : COMB.wide, r = nar ? 92 : 96, Wr = R3 * r, h = HVS[sel], stars = starTotal();
  const COL = {tornado: '#ff7eb6', bumble: '#8fc9f0', buffy: '#f2d65c', sooky: '#b8e0c8', picker: '#c8e6a0', pickerm: '#ffc9a8', steam: '#cfe3ff', barrel: '#e3d4ff', hoverjet: '#ffd9b0'};
  const gw = Wr * L.cols + Wr / 2, gh = 2 * r + (L.rows - 1) * 1.5 * r, W = Math.max(gw + 20, nar ? 600 : 1000), ox = (W - gw) / 2, oy = 14;
  const pos = (c, rw) => ({x: ox + Wr / 2 + c * Wr + (rw % 2 ? Wr / 2 : 0), y: oy + r + rw * 1.5 * r});
  const py = oy + gh + 22, pw = nar ? 580 : 680, VH = py + 164;
  let s = `<svg viewBox="0 0 ${W} ${VH}" class="pickSvg" role="group" aria-label="Hoovers"><defs><filter id="pkds" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="0" flood-color="#3b1f5c" flood-opacity=".18"/></filter>`
    + `<filter id="pkpencil"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope=".85" intercept=".16"/><feFuncG type="linear" slope=".85" intercept=".14"/><feFuncB type="linear" slope=".85" intercept=".11"/><feFuncA type="linear" slope=".9"/></feComponentTransfer></filter>`
    + `<pattern id="pkhatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="9" height="9" fill="#f4ead8"/><line x1="0" y1="0" x2="0" y2="9" stroke="#d6c6ae" stroke-width="1.4"/></pattern></defs>`;
  for (const [c, rw] of L.fill) { const p = pos(c, rw); s += `<polygon points="${hp(p.x, p.y, r - 3)}" fill="#f7ecdd" stroke="#d9c4b0" stroke-width="2" stroke-dasharray="6 6"/><text x="${p.x}" y="${p.y + 6}" text-anchor="middle" font-size="18" fill="#b69c88">?</text><text x="${p.x}" y="${p.y + r * 0.42}" text-anchor="middle" font-size="12.5" fill="#b69c88">more to come</text>`; }
  HVS.forEach((v, i) => { const on = i === sel, at = L.at[v.id]; if (!at) return; const p = pos(...at), x = p.x, y = p.y, w = r * 1.3;
    const sketch = !!v.need && !T.hvOpen(v.id), lk = sketch || (v.lock && v.lock()), img = portrait(v.id);
    s += `<g class="card${on ? ' on' : ''}" data-i="${i}" tabindex="0" role="button" aria-pressed="${on}" aria-label="${v.n}${lk ? ' (locked)' : ''}" filter="url(#pkds)">`
      + `<polygon class="bg" points="${hp(x, y, r - 3)}" fill="${sketch ? 'url(#pkhatch)' : on ? COL[v.id] || '#fff' : lk ? '#e8e2dc' : '#fff'}" stroke="${sketch ? '#8a7563' : '#3b1f5c'}" stroke-width="4"${sketch ? ' stroke-dasharray="14 5"' : ''}/>`
      + (img ? `<image href="${img}" x="${x - w / 2}" y="${y - w / 2 - r * 0.14}" width="${w}" height="${w}" ${on && !lk ? 'class="pkbob"' : ''}${sketch ? ' filter="url(#pkpencil)"' : lk ? ' opacity=".45"' : ''}/>` : '')
      + `<text x="${x}" y="${y + r * 0.6}" text-anchor="middle" font-size="${r * 0.18}" font-weight="600" fill="${sketch ? '#6f5c4c' : '#3b1f5c'}">${v.n}</text>`;
    if (sketch) s += `<g transform="translate(${x},${y - r * 0.66})"><polygon points="${hp(0, 0, 21)}" fill="#cbb8a6" stroke="#3a2618" stroke-width="3"/><text y="6" text-anchor="middle" font-size="16" fill="#fff">🔒︎</text></g>`
      + `<text x="${x}" y="${y + r * 0.82}" text-anchor="middle" font-size="${r * 0.15}" fill="#6f5c4c">${Math.min(stars, v.need)}/${v.need} <tspan fill="#e0a400" stroke="#3a2618" stroke-width=".6">★</tspan></text>`;
    else if (lk) s += `<text x="${x}" y="${y + r * 0.05}" text-anchor="middle" font-size="${r * 0.4}">🔒</text>`;
    s += '</g>';
    if (on) s += `<polygon points="${hp(x, y, r + 4)}" fill="none" stroke="#ff3f97" stroke-width="6" pointer-events="none"/>`;
    else if (chosen(v.id)) s += `<polygon points="${hp(x, y, r + 3)}" fill="none" stroke="#ff3f97" stroke-width="3" stroke-dasharray="8 6" pointer-events="none"/>`; });
  const px = W / 2 - pw / 2, need = h.need, earned = need && T.hvOpen(h.id);
  const body = need ? (earned ? h.blurb : `Locked: earn ${need} stars in total to unlock it. You have ${stars}. ` + h.blurb) : h.blurb;
  const words = body.split(' '), lines = ['']; for (const wd of words) { if ((lines[lines.length - 1] + ' ' + wd).length > (nar ? 66 : 80)) lines.push(wd); else lines[lines.length - 1] += (lines[lines.length - 1] ? ' ' : '') + wd; }
  s += `<rect x="${px}" y="${py}" width="${pw}" height="150" rx="18" fill="${need && !earned ? '#fbf5ec' : '#fff'}" stroke="#3b1f5c" stroke-width="3"/><text x="${px + 22}" y="${py + 36}" font-size="26" font-weight="600" fill="${need && !earned ? '#8a7563' : '#ff3f97'}">${h.n} <tspan font-size="16" fill="#3b1f5c" font-weight="500">${need && !earned ? '🔒︎ Unlockable · ' : ''}${h.tag}</tspan></text>`;
  lines.slice(0, 3).forEach((l, j) => { s += `<text x="${px + 22}" y="${py + 62 + j * 19}" font-size="14.5" fill="#3b1f5c">${l}</text>`; });
  Object.entries(h.stats).forEach(([k, v], j) => { const yy = py + 116, xx = px + 22 + j * 200;
    s += `<text x="${xx}" y="${yy + 5}" font-size="14" fill="#3b1f5c">${k}</text>`; for (let q = 0; q < 5; q++) s += `<polygon points="${hp(xx + 78 + q * 15, yy, 7)}" fill="${q < v ? (need && !earned ? '#cbb8a6' : '#ff3f97') : '#fff'}" stroke="#3b1f5c" stroke-width="1.5"/>`; });
  $('cards').innerHTML = s + '</svg>';
}
$('cards').onclick = e => { const b = e.target.closest('.card'); if (!b) return; sel = +b.dataset.i; T.setHoover(HVS[sel].id); buildCards(); };
$('cards').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { const b = e.target.closest('.card'); if (b) { e.preventDefault(); b.dispatchEvent(new MouseEvent('click', {bubbles: true})); } } };
function openPick() { sel = Math.max(0, HVS.findIndex(h => h.id === T.hoover)); buildCards(); show('scPick'); setTimeout(() => { const c = $('cards').querySelector('.card.on'); c && c.focus({preventScroll: true}); }, 50); }
$('pickBack').onclick = () => show('title');
$('pickGo').onclick = () => openMap();

// ---------------- school map (honeycomb, locked rooms as pencil sketches)
const RR = 100, RW = R3 * RR, PLACE = {c1: [1, 0], c2: [2, 0], c4: [2, 1], c3: [3, 1], hall: [3, 2], playground: [2, 3]};
const hpos = (c, r) => ({x: RW / 2 + c * RW + ((r % 2) === 1 ? RW / 2 : 0), y: RR + r * 1.5 * RR});
const BLURB = {
  c1: "Home time, and Primary 1 have left a right mess. No Miss Grimble in here, so learn the ropes: hoover the litter and mind your cord round the desk blocks.",
  c2: 'More desk blocks, more chairs, more litter. Plan a route so your cord doesn\'t wrap round every table leg.',
  c3: 'The oldest kids\' room, the last classroom before the dinner hall. Tighter gaps between the tables.',
  c4: 'The blackboard room on the hall side, between the two big cupboards. Desk blocks, trays and a lot of pencil shavings.',
  hall: 'Lunch is over and the floor is covered in food. Three long folding tables to get round, and Miss Grimble is on patrol.',
  playground: 'The final level, and no hoovers out here: Mrs T or Mr T clears the whole yard with a litter picker, from the nursery to the teachers\' car park, with Miss Grimble on the prowl.',
};
let mapSel = 0;
function openMap() { const L = T.levels; mapSel = Math.max(0, L.findIndex(l => l.id === T.level)); if (!L[mapSel].open) mapSel = 0;
  for (let i = L.length - 1; i >= 0; i--) if (L[i].open && !L[i].stars) { mapSel = i; break; }
  $('whoImg').src = portrait(T.hoover); $('whoN').textContent = HVS.find(h => h.id === T.hoover).n;
  drawMap(); show('scMap'); setTimeout(() => $('mapStage').focus({preventScroll: true}), 50); }
function drawMap() { const L = T.levels, cols = 5, rows = 4, used = new Set(Object.values(PLACE).map(p => p.join())); let s = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { if (used.has(c + ',' + r)) continue; const p = hpos(c, r);
    s += `<polygon points="${hp(p.x, p.y, RR - 3)}" fill="#f7ecdd" stroke="#d9c4b0" stroke-width="2" stroke-dasharray="6 6"/>`; if ((c + r) % 4 === 0) s += `<text x="${p.x}" y="${p.y + 5}" text-anchor="middle" font-size="15" fill="#b69c88">?</text>`; }
  for (let i = 0; i < L.length - 1; i++) { const a = hpos(...PLACE[L[i].id]), b = hpos(...PLACE[L[i + 1].id]), done = L[i].stars >= 2;
    s += `<circle cx="${(a.x + b.x) / 2}" cy="${(a.y + b.y) / 2}" r="11" fill="${done ? '#ff7eb6' : '#fff'}" stroke="#3a2618" stroke-width="3"/>`; }
  const cells = L.map((l, i) => { const p = hpos(...PLACE[l.id]), cid = 'cl' + i;
    let c = `<g class="cell${i === mapSel ? ' sel' : ''}" data-i="${i}" role="button" aria-label="${l.name}${l.open ? '' : l.soon ? ' (coming soon)' : ' (locked)'}"><clipPath id="${cid}"><polygon points="${hp(p.x, p.y, RR - 3)}"/></clipPath>`;
    c += `<g clip-path="url(#${cid})"><rect x="${p.x - RR}" y="${p.y - RR}" width="${2 * RR}" height="${2 * RR}" fill="#f4ead8"/><image href="rooms3d/${l.id}${l.open ? "" : "_sketch"}.jpg" x="${p.x - RR * 1.05}" y="${p.y - RR * 1.05}" width="${RR * 2.1}" height="${RR * 2.1}"/></g>`;
    c += `<polygon class="rim" points="${hp(p.x, p.y, RR - 3)}" fill="none" stroke="${i === mapSel ? '#ff3f97' : '#3a2618'}" stroke-width="${i === mapSel ? 7 : 4}" stroke-linejoin="round"/>`;
    c += `<g transform="translate(${p.x},${p.y + RR * 0.62})"><polygon points="${hp(0, 0, 19)}" fill="${!l.open ? '#cbb8a6' : l.id === 'playground' ? '#ff3f97' : '#b69cff'}" stroke="#3a2618" stroke-width="3"/><text y="7" text-anchor="middle" font-size="19" font-weight="600" fill="#fff">${l.open ? i + 1 : '🔒︎'}</text></g>`;
    if (l.open) c += `<text x="${p.x}" y="${p.y - RR * 0.58}" text-anchor="middle" font-size="24" fill="#e0a400" stroke="#3a2618" stroke-width="1">${'★'.repeat(l.stars)}<tspan fill="#fff">${'★'.repeat(3 - l.stars)}</tspan></text>`;
    if (i === mapSel) c += `<image href="${portrait(T.hoover)}" x="${p.x + RR * 0.18}" y="${p.y - RR * 0.3}" width="${RR * 0.8}" height="${RR * 0.8}"/>`;
    return c + '</g>'; }).join('');
  const w = RW * cols + RW / 2, h = RR * 2 + 3 * 1.5 * RR;
  $('mapStage').innerHTML = `<svg viewBox="-6 -6 ${w + 12} ${h + 12}" role="group" aria-label="School map"><defs><filter id="sketch"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope=".55" intercept=".45"/><feFuncG type="linear" slope=".55" intercept=".43"/><feFuncB type="linear" slope=".55" intercept=".40"/></feComponentTransfer></filter></defs>${s}${cells}</svg>`;
  const l = L[mapSel], prev = L[mapSel - 1];
  $('mapInfo').innerHTML = `<p class="small">Area ${mapSel + 1} of ${L.length}</p><h2>${l.name[0].toUpperCase() + l.name.slice(1)}</h2><p class="stars">${'★'.repeat(l.stars)}<span>${'★'.repeat(3 - l.stars)}</span></p><p style="margin:8px 0">${BLURB[l.id] || ''}</p>
    <p class="small"><b>Litter:</b> ${l.litter} bits · <b>Bell:</b> ${T.round} s<br><b>Watch out for:</b> ${[l.grimble && 'Miss Grimble', l.litterbug && 'the Litterbug, a kid who drops litter as fast as you hoover it'].filter(Boolean).join(' and ') || 'your cord'}</p>
    <div style="margin-top:12px"><button class="mbtn go" id="mapPlay" ${l.open ? '' : 'disabled'}>${l.open ? 'Play' : l.soon ? 'Coming soon' : 'Locked'}</button></div>
    ${l.open ? '' : l.soon ? '<p class="small" style="margin-top:8px">This area is still being built.</p>' : `<p class="small" style="margin-top:8px">Get 2 stars in ${prev.name} to unlock this area. It stays a pencil sketch until then.</p>`}
    <p class="small" style="margin-top:10px">Two stars unlock the next area. · <button class="linkb" id="mapTest">Unlock everything (testing)</button></p>`;
  const pb = $('mapPlay'); if (pb) pb.onclick = () => { if (l.open) intoGame(l.id); };
  $('mapTest').onclick = () => { T.unlockAll(); drawMap(); }; }
$('mapStage').addEventListener('click', e => { const c = e.target.closest('.cell'); if (!c) return; const i = +c.dataset.i, L = T.levels;
  if (i === mapSel && L[i].open) { intoGame(L[i].id); return; } mapSel = i; drawMap(); });
$('mapStage').addEventListener('keydown', e => { const k = e.key, L = T.levels;
  if (k === 'Enter' || k === ' ') { if (L[mapSel].open) { e.preventDefault(); intoGame(L[mapSel].id); } return; }
  if (!k.startsWith('Arrow')) return; e.preventDefault();
  const P = L.map(l => hpos(...PLACE[l.id])), me = P[mapSel], dir = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[k]; let best = null, bd = 1e9;
  P.forEach((p, i) => { if (i === mapSel) return; const dx = p.x - me.x, dy = p.y - me.y, along = dx * dir[0] + dy * dir[1]; if (along <= 1) return;
    const d = Math.hypot(dx, dy) + Math.abs(dx * dir[1] - dy * dir[0]) * 0.8; if (d < bd) { bd = d; best = i; } });
  if (best != null) { mapSel = best; drawMap(); } });
$('chgB').onclick = () => openPick();
$('homeB').onclick = () => show('title');

for (const id of SCREENS) comb($(id));
addEventListener('resize', () => { for (const id of SCREENS) comb($(id)); if (!$('scPick').hidden) buildCards(); });
// keyboard: Escape steps back
addEventListener('keydown', e => { if (e.key !== 'Escape') return;
  if (!$('scMap').hidden) { e.stopPropagation(); openPick(); } else if (!$('scPick').hidden) { e.stopPropagation(); show('title'); } }, true);
window.__screens = {openPick, openMap, show};
// re-draw with the 3D portraits once the hoovers have loaded
const wait = setInterval(() => { if (T.portraits()) { clearInterval(wait); if (!$('scPick').hidden) buildCards(); } }, 500);
})();
