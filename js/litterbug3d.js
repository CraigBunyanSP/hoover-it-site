// Hoover It! 3D: the Litterbug (Craig, 2026-12-18: bring back the litterbug kid in the harder levels, the dinner hall and the playground).
// A kid in a red school jumper who wanders about and lobs litter on the floor every few seconds. He keeps out of the hoover's way,
// and in the playground he whips up a "litter storm" every so often. Everything he drops counts as litter, so the total goes up as you play.
(function () {
const G = window.__game; if (!G) return;
const THREE = G.THREE;

// ---------------- the kid: built from simple shapes in the game's soft style, about 1.15 m tall
function mat(c) { const col = new THREE.Color(c); if (col.convertSRGBToLinear) col.convertSRGBToLinear(); return new THREE.MeshLambertMaterial({color: col}); }   // the renderer outputs sRGB
const M = {skin: mat('#f1c7a3'), hair: mat('#6b3e22'), jumper: mat('#c8323a'), shirt: mat('#f4f1ea'), tie: mat('#2a3557'), shorts: mat('#4a4f5a'),
  sock: mat('#e9e6df'), shoe: mat('#2a2326'), bag: mat('#2f7fd0'), eye: mat('#2a2023'), cheek: mat('#e89a8e')};
const HAIR = ['#6b3e22', '#2a1d16', '#d9a55a', '#a0522d', '#1c1714'], SKIN = ['#f1c7a3', '#c98e66', '#8d5a3b', '#f3d2b8', '#e0b08a'], BAG = ['#2f7fd0', '#e0a030', '#3aa55a', '#9a5ad0', '#e05a7a'];
const MV = {};
function kidMats(v) {   // kid 0 is the original Litterbug; the others get their own hair, skin and backpack
  if (!v) return M;
  return MV[v] || (MV[v] = {...M, hair: mat(HAIR[v % HAIR.length]), skin: mat(SKIN[v % SKIN.length]), bag: mat(BAG[v % BAG.length])});
}
function part(geo, m, x, y, z, parent) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; }
function buildKid(v) {
  const M = kidMats(v || 0);
  const root = new THREE.Group(); root.name = 'litterbug'; const body = new THREE.Group(); root.add(body);
  const legs = [], arms = [];
  for (const s of [-1, 1]) {   // legs: pivot at the hip
    const hip = new THREE.Group(); hip.position.set(s * 0.075, 0.5, 0); body.add(hip);
    part(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10), M.shorts, 0, -0.06, 0, hip);
    part(new THREE.CylinderGeometry(0.042, 0.04, 0.26, 8), M.skin, 0, -0.24, 0, hip);
    part(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 8), M.sock, 0, -0.38, 0, hip);
    part(new THREE.BoxGeometry(0.1, 0.06, 0.17), M.shoe, 0, -0.46, 0.03, hip);
    legs.push(hip);
  }
  part(new THREE.CylinderGeometry(0.15, 0.14, 0.12, 14), M.shorts, 0, 0.52, 0, body);                 // shorts top
  const torso = part(new THREE.CapsuleGeometry(0.15, 0.2, 6, 14), M.jumper, 0, 0.74, 0, body);      // red school jumper
  torso.scale.set(1, 1, 0.78);
  part(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 12), M.shirt, 0, 0.91, 0.02, body);             // collar
  part(new THREE.BoxGeometry(0.04, 0.13, 0.02), M.tie, 0, 0.82, 0.118, body);                          // tie
  const bag = part(new THREE.BoxGeometry(0.24, 0.27, 0.1), M.bag, 0, 0.76, -0.16, body);              // backpack
  bag.rotation.x = 0.08;
  for (const s of [-1, 1]) {   // arms: pivot at the shoulder
    const sh = new THREE.Group(); sh.position.set(s * 0.18, 0.86, 0); body.add(sh);
    part(new THREE.CapsuleGeometry(0.045, 0.2, 4, 8), M.jumper, 0, -0.13, 0, sh);
    part(new THREE.SphereGeometry(0.045, 10, 8), M.skin, 0, -0.28, 0, sh);
    arms.push(sh);
  }
  const head = new THREE.Group(); head.position.set(0, 1.0, 0); body.add(head);
  part(new THREE.SphereGeometry(0.15, 18, 14), M.skin, 0, 0, 0, head);
  const hair = part(new THREE.SphereGeometry(0.158, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), M.hair, 0, 0.012, -0.01, head);
  hair.rotation.x = -0.25;
  for (const s of [-1, 1]) {
    part(new THREE.SphereGeometry(0.019, 8, 6), M.eye, s * 0.055, 0.015, 0.138, head);
    part(new THREE.SphereGeometry(0.025, 8, 6), M.cheek, s * 0.085, -0.04, 0.12, head).scale.set(1, 0.6, 0.4);
  }
  const grin = part(new THREE.TorusGeometry(0.04, 0.009, 6, 12, Math.PI), M.eye, 0, -0.05, 0.138, head); grin.rotation.z = Math.PI;   // cheeky grin
  root.userData = {body, legs, arms, head};
  return root;
}

// ---------------- behaviour (Craig 2026-12-19: more kids in the playground; LEVELS[k].litterbug.kids, default 1)
let kids = [], dropped = [], said = false;
function cfg() { return G.LV && G.LV.litterbug; }
function reset() {
  for (const m of dropped) { if (m.obj.parent) m.obj.parent.remove(m.obj); const i = G.mess.indexOf(m); if (i >= 0) G.mess.splice(i, 1); }
  dropped = []; said = false;
  const c = cfg(), n = c ? (c.kids || 1) : 0;
  while (kids.length < n) { const k = buildKid(kids.length); G.addEdges(k); G.scene.add(k); kids.push({kid: k, st: null}); }
  kids.forEach((K, i) => {
    if (i >= n) { K.kid.visible = false; K.st = null; return; }
    const p = G.freeSpot(); K.kid.position.set(p.x, 0, p.z); K.kid.visible = true;
    K.st = {wp: null, wait: 0.5 + i * 0.4, drop: 2 + Math.random() * 2 + i * 0.7, throwT: 0, phase: Math.random() * 6};
  });
  if (c) stormT = c.storm || 0;
}
let stormT = 0;
function pickWaypoint(away) {
  const hv = G.hv.position;
  for (let k = 0; k < 12; k++) { const p = G.freeSpot(); if (!away || Math.hypot(p.x - hv.x, p.z - hv.z) > 3) return p; }
  return G.freeSpot();
}
function drop(kid, x, z, n) {
  const c = cfg(); if (dropped.length >= c.max) return 0; let k = 0;
  for (const id of G.LIT.pick(n, G.weights)) {
    if (dropped.length >= c.max) break;
    const a = (n > 1 ? k / n : Math.random()) * Math.PI * 2 + kid.rotation.y, r = n > 1 ? 0.9 + Math.random() * 0.9 : 0.35 + Math.random() * 0.35;
    const t = {x: x + Math.sin(a) * r, z: z + Math.cos(a) * r}; G.push(t, 0.15);
    const {obj, h} = G.LIT.build(id); obj.scale.setScalar(G.ITEM_SCALE); obj.position.set(x, 0.9, z); obj.rotation.y = Math.random() * Math.PI * 2;
    G.addEdges(obj); G.lvGroup.add(obj); obj.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const m = {obj, home: new THREE.Vector3(t.x, h * G.ITEM_SCALE, t.z), s: obj.scale.clone(), item: id, fly: {t: 0, fx: x, fz: z, tx: t.x, tz: t.z}, lb: 1};
    G.mess.push(m); dropped.push(m); k++;
  }
  return k;
}
function tick(dt, live) {
  const c = cfg(); if (!c) return;
  const act = kids.filter(K => K.st && K.kid.visible); if (!act.length) return;
  if (live) {
    if (!said) { said = true; G.popText(act.length > 1 ? 'The Litterbugs!' : 'The Litterbug!'); }
    if (c.storm) { stormT -= dt; if (stormT <= 0) { stormT = c.storm + Math.random() * 4; const K = act[Math.floor(Math.random() * act.length)];
      const n = drop(K.kid, K.kid.position.x, K.kid.position.z, 5); if (n) { K.st.throwT = 0.6; G.popText('Litter storm!'); G.sfx('clank', 0.25, 1.6); } } }
  }
  for (const K of act) tickKid(K.kid, K.st, c, dt, live, act.length);
}
function tickKid(kid, st, c, dt, live, nk) {
  const g = kid.position, hv = G.hv.position, ud = kid.userData;
  const dh = Math.hypot(hv.x - g.x, hv.z - g.z);
  let moving = false;
  if (live) {
    if (dh < 1.6 && (!st.wp || !st.flee)) { st.wp = pickWaypoint(true); st.flee = true; }    // keeps out of the hoover's way
    if (!st.wp || Math.hypot(st.wp.x - g.x, st.wp.z - g.z) < 0.3) {
      st.flee = false; st.wait -= dt; if (st.wait <= 0) { st.wp = pickWaypoint(false); st.wait = 0.4 + Math.random() * 1.2; }
    }
    if (st.wp) { const ex = st.wp.x - g.x, ez = st.wp.z - g.z, el = Math.hypot(ex, ez), sp = st.flee ? 2.3 : 1.35;
      if (el > 0.05) { moving = true; const want = Math.atan2(ex, ez); let a = want - kid.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); kid.rotation.y += a * Math.min(1, dt * 7);
        const ox = g.x, oz = g.z; g.x += ex / el * sp * dt; g.z += ez / el * sp * dt; G.push(g, 0.22);
        if (Math.hypot(g.x - ox, g.z - oz) < sp * dt * 0.3) st.wp = null; } }
    if (dh < G.HV.r + 0.22) { const nx = (hv.x - g.x) / (dh || 1), nz = (hv.z - g.z) / (dh || 1); g.x -= nx * 0.05; g.z -= nz * 0.05; G.push(g, 0.22); }   // bumped
    st.drop -= dt;   // each kid drops at the level's pace, spread out across the gang
    if (st.drop <= 0) { st.drop = (c.every[0] + Math.random() * (c.every[1] - c.every[0])) * Math.max(1, nk * 0.6); if (drop(kid, g.x, g.z, 1)) st.throwT = 0.45; }
  }
  // animation: walk cycle, bob, and an overarm lob when he throws
  st.phase += dt * (moving ? (st.flee ? 13 : 9) : 0); const sw = moving ? Math.sin(st.phase) * 0.6 : 0;
  ud.legs[0].rotation.x = sw; ud.legs[1].rotation.x = -sw;
  ud.arms[0].rotation.x = -sw * 0.8; ud.arms[1].rotation.x = sw * 0.8;
  if (st.throwT > 0) { st.throwT -= dt; const u = 1 - st.throwT / 0.45; ud.arms[1].rotation.x = -2.6 + Math.min(1, u) * 2.2; ud.arms[1].rotation.z = 0.2; } else ud.arms[1].rotation.z = 0;
  ud.body.position.y = moving ? Math.abs(Math.sin(st.phase)) * 0.035 : Math.sin(performance.now() / 300) * 0.008;
  ud.head.rotation.y = moving ? 0 : Math.sin(performance.now() / 700) * 0.5;   // looks about for a good spot
}
window.__lb = {reset, tick, get kid() { return kids[0] && kids[0].kid; }, get kids() { return kids.map(K => K.kid); }, get dropped() { return dropped.length; }};
// the first restart may have run before this file loaded
if (G.LV && G.hv) reset();
})();
