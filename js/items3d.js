// Hoover It! shared 3D litter: one set of models for the main game and the Bag Sort mini game.
// Classic script so it works with the game's three r147 (global THREE) and Bag Sort's three r170 module:
//   const LIT = HooverItems(THREE);  LIT.ITEMS  LIT.BINS  LIT.build(id) -> { obj, h }  (model units, about -1..1, centred, h = half height)
(function (root) {
'use strict';
root.HooverItems = function (THREE) {
  const PI = Math.PI;
  const BINS = [
    { id: 'P', name: 'Paper & card', short: 'paper', col: '#3f8fd8' },
    { id: 'L', name: 'Plastic', short: 'plastic', col: '#f2bd2c' },
    { id: 'T', name: 'Tins & cans', short: 'tins', col: '#e2524f' },
    { id: 'F', name: 'Food waste', short: 'food', col: '#57ad4f' },
    { id: 'X', name: 'Landfill', short: 'landfill', col: '#6d6672' },
  ];
  // id, name, bin, size (rough radius, 1 = newspaper)
  const ITEMS = [
    ['homework', 'Graded homework', 'P', 1.0], ['raisin', 'Raisin box', 'P', .8], ['ball', 'Scrunched paper', 'P', .7], ['plane', 'Paper plane', 'P', .95], ['tube', 'Loo roll tube', 'P', .75], ['drawing', 'Crayon drawing', 'P', .95], ['env', 'Envelope', 'P', .85], ['napkin', 'Paper napkin', 'P', .8],
    ['bottle', 'Water bottle', 'L', 1.0], ['yog', 'Yoghurt pot', 'L', .8, 'yog'], ['yog2', 'Yoghurt pot', 'L', .8, 'yog'], ['milk', 'Milk bottle', 'L', 1.0], ['tub', 'Fruit punnet', 'L', .95, 'tub'], ['tub2', 'Fruit punnet', 'L', .95, 'tub'],
    ['can', 'Drinks can', 'T', .85], ['beans', 'Bean tin', 'T', .85], ['tuna', 'Tuna tin', 'T', .72], ['foil', 'Foil tray', 'T', .95], ['spray', 'Spray can', 'T', .95],
    ['core', 'Apple core', 'F', .8], ['peel', 'Banana skin', 'F', .95, 'peel'], ['peel2', 'Banana skin', 'F', .95, 'peel'], ['crust', 'Crusts', 'F', .9], ['orange', 'Orange peel', 'F', .8], ['sarnie', 'Half sandwich', 'F', .85],
    ['crisps', 'Crisp packet', 'X', .95, 'crisps'], ['crisps2', 'Crisp packet', 'X', .95, 'crisps'], ['crisps3', 'Crisp packet', 'X', .95, 'crisps'], ['crisps4', 'Crisp packet', 'X', .95, 'crisps'],
    ['wrap', 'Sweet wrapper', 'X', .75], ['choc', 'Chocolate wrapper', 'X', .85, 'choc'], ['choc2', 'Chocolate wrapper', 'X', .7, 'choc'], ['gum', 'Chewing gum', 'X', .55], ['crayon', 'Broken crayon', 'X', .75], ['shav', 'Pencil shavings', 'X', .8],
  ].map(([id, name, bin, r, grp]) => ({ id, name, bin, r, grp: grp || id }));
  // Test-session redesigns (Craig + Ruaridh, 2026-12-19): newspaper -> graded homework, cereal box -> raisin box, egg box -> crayon drawing,
  // used tissue -> coloured paper napkin (now paper & card), empty punnets, yoghurt pots with foil lids, new banana skins, crusts, bitten sandwich,
  // crisp flavours, chocolate wrappers and pencil shavings. Items with the same grp are looks of one item: pick() treats them as one slot.
  const byId = Object.fromEntries(ITEMS.map(it => [it.id, it]));

  const srgb = t => { if ('colorSpace' in t) t.colorSpace = 'srgb'; else t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
  const mats = {};
  function M(col, o = {}) {
    const key = o.map ? null : col + JSON.stringify(o);
    if (key && mats[key]) return mats[key];
    const m = new THREE.MeshPhysicalMaterial({
      color: col, roughness: o.r ?? 0.42, metalness: o.m ?? 0, clearcoat: o.cc ?? 0.35, clearcoatRoughness: 0.28,
      transparent: o.t != null, opacity: o.t ?? 1, side: o.ds ? THREE.DoubleSide : (o.back ? THREE.BackSide : THREE.FrontSide),
      flatShading: !!o.flat, map: o.map || null, transmission: o.tr ?? 0, thickness: o.th ?? 0, ior: 1.45, sheen: o.sheen ?? 0,
    });
    if (key) mats[key] = m; return m;
  }
  function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m;
  }
  function hash3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
  function crumple(geo, amt, seed = 0) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + (hash3(+x.toFixed(3) + seed, +y.toFixed(3), +z.toFixed(3)) - 0.5) * amt;
      p.setXYZ(i, x * k, y * k, z * k);
    }
    geo.computeVertexNormals(); return geo;
  }
  const lie = g => g.rotateX(PI / 2);   // axis y -> z: the item lies flat
  const lathe = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

  // printed faces for the flat items
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
  function fl(c, col) { c.fillStyle = col; c.fill(); }
  function ln(c, pts, lw, col) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.lineWidth = lw; c.strokeStyle = col; c.lineCap = 'round'; c.stroke(); }
  function ci(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, PI * 2); }
  const TEX = {
    news: c => { c.fillStyle = '#efeee8'; c.fillRect(-1, -1, 2, 2); c.font = '900 .16px Georgia, serif'; c.fillStyle = '#2b2830'; c.textAlign = 'center'; c.fillText('THE DAILY DUST', 0, -.42);
      ln(c, [-.74, -.36, .74, -.36], .015, '#2b2830'); rr(c, -.72, -.3, .66, .4, .02); fl(c, '#b9c4cc');
      for (let i = 0; i < 4; i++) ln(c, [.04, -.27 + i * .1, .72, -.27 + i * .1], .03, '#8a8790'); for (let i = 0; i < 4; i++) ln(c, [-.72, .2 + i * .1, .72, .2 + i * .1], .03, '#8a8790'); ln(c, [0, -.6, 0, .6], .012, '#c9c6bd'); },
    cereal: c => { c.fillStyle = '#f08a3c'; c.fillRect(-1, -1, 2, 2); ci(c, 0, .2, .34); fl(c, '#fff6e6'); c.beginPath(); c.ellipse(0, .17, .24, .12, 0, 0, PI * 2); fl(c, '#f4cf6d');
      rr(c, -.42, -.72, .84, .34, .06); fl(c, '#ffd84a'); c.font = '900 .17px system-ui'; c.fillStyle = '#c43c2a'; c.textAlign = 'center'; c.fillText('CRUNCH', 0, -.49); },
    env: c => { c.fillStyle = '#f3e2c1'; c.fillRect(-1, -1, 2, 2); ln(c, [-.75, -.48, 0, .06, .75, -.48], .025, '#c9b48d'); rr(c, .44, -.38, .2, .24, .02); fl(c, '#e2524f');
      for (let i = 0; i < 3; i++) ln(c, [-.4, .12 + i * .1, .25, .12 + i * .1], .025, '#6a6070'); },
    crisps: c => { c.fillStyle = '#3fb0c9'; c.fillRect(-1, -1, 2, 2); ci(c, 0, .05, .34); fl(c, '#ffd84a'); c.font = '900 .2px system-ui'; c.fillStyle = '#c43c2a'; c.textAlign = 'center'; c.fillText('CRISPS', 0, .12);
      for (let i = 0; i < 8; i++) { ln(c, [-.62 + i * .18, -.78, -.62 + i * .18, -.66], .02, '#2a7f93'); ln(c, [-.62 + i * .18, .78, -.62 + i * .18, .66], .02, '#2a7f93'); } },
  };
  const texCache = {};
  function texRegion(key, x0, y0, w, h, ppu = 200) {
    const k = key + w + h; if (texCache[k]) return texCache[k];
    const c = document.createElement('canvas'); c.width = Math.round(w * ppu); c.height = Math.round(h * ppu);
    const g = c.getContext('2d'); g.scale(ppu, ppu); g.translate(-x0, -y0); TEX[key](g);
    return (texCache[k] = srgb(new THREE.CanvasTexture(c)));
  }
  const printed = {};
  function flatBox(w, h, d, side, key) {
    const top = printed[key] || (printed[key] = M('#fff', { map: texRegion(key, -w / 2, -d / 2, w, d), r: .55, cc: .2 }));
    const sm = M(side, { r: .6, cc: .1 });
    return mesh(new THREE.BoxGeometry(w, h, d), [sm, sm, top, sm, sm, sm]);
  }

  const MODELS = {
    news(g) { g.add(flatBox(1.6, .06, 1.2, '#dcdad2', 'news')); return .03; },
    cereal(g) { g.add(flatBox(1.1, .32, 1.7, '#e57a2c', 'cereal')); return .16; },
    ball(g) { mesh(crumple(new THREE.IcosahedronGeometry(.6, 2), .35, 1), M('#f7f5ef', { r: .85, cc: 0, flat: true }), 0, 0, 0, g).scale.y = .85; return .5; },
    plane(g) {
      const geo = new THREE.BufferGeometry();
      const N = [.9, .02, 0], L = [-.75, .16, -.55], R = [-.75, .16, .55], K = [-.42, .1, 0], B = [-.6, -.1, 0];
      geo.setAttribute('position', new THREE.Float32BufferAttribute([...N, ...L, ...K, ...N, ...K, ...R, ...N, ...K, ...B], 3)); geo.computeVertexNormals();
      mesh(geo, M('#ffffff', { ds: true, r: .7, cc: 0, flat: true }), 0, 0, 0, g); return .1;
    },
    tube(g) { mesh(lie(new THREE.CylinderGeometry(.32, .32, 1.4, 28, 1, true)), M('#c99a63', { ds: true, r: .85, cc: 0 }), 0, 0, 0, g); return .32; },
    eggs(g) { const m = M('#b8b2a6', { r: .95, cc: 0 }); mesh(new THREE.BoxGeometry(1.7, .26, .9), m, 0, -.06, 0, g);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) mesh(new THREE.SphereGeometry(.2, 16, 8, 0, PI * 2, 0, PI / 2), m, -.55 + i * .55, .07, -.2 + j * .4, g); return .2; },
    env(g) { g.add(flatBox(1.5, .03, .96, '#e7d3ad', 'env')); return .015; },
    bottle(g) {
      mesh(lie(lathe([[0, -.82], [.26, -.82], [.28, -.76], [.28, .38], [.18, .6], [.13, .7], [.13, .8], [0, .8]])), M('#bfe6ff', { r: .05, tr: .85, th: .5, cc: 1 }), 0, 0, 0, g);
      mesh(lie(new THREE.CylinderGeometry(.15, .15, .2, 20)), M('#3d7fd6', { r: .3 }), 0, 0, .88, g);
      mesh(lie(new THREE.CylinderGeometry(.286, .286, .4, 32, 1, true)), M('#7ac0ee', { r: .4, ds: true }), 0, 0, -.1, g); return .28; },
    yog(g) { mesh(lie(lathe([[0, -.55], [.36, -.55], [.38, -.5], [.5, .52], [.54, .56], [0, .58]])), M('#fbfbfb', { r: .3 }), 0, 0, 0, g);
      mesh(lie(new THREE.CylinderGeometry(.47, .43, .3, 32, 1, true)), M('#ff8fbd', { ds: true, r: .35 }), 0, 0, .15, g); return .48; },
    milk(g) { mesh(lie(lathe([[0, -.82], [.4, -.82], [.42, -.76], [.42, .24], [.2, .6], [.2, .82], [0, .82]])), M('#f6f7f9', { r: .38 }), 0, 0, 0, g);
      mesh(lie(new THREE.CylinderGeometry(.22, .22, .18, 24)), M('#4caf63', { r: .35 }), 0, 0, .9, g);
      mesh(lie(new THREE.CylinderGeometry(.425, .425, .4, 32, 1, true)), M('#4caf63', { ds: true, r: .4 }), 0, 0, -.35, g); return .42; },
    tub(g) { const m = M('#d8eef8', { t: .5, r: .08, cc: 1 });
      mesh(new THREE.BoxGeometry(1.5, .04, 1.1), m, 0, -.18, 0, g); mesh(new THREE.BoxGeometry(1.5, .38, .04), m, 0, 0, .53, g); mesh(new THREE.BoxGeometry(1.5, .38, .04), m, 0, 0, -.53, g);
      mesh(new THREE.BoxGeometry(.04, .38, 1.1), m, .73, 0, 0, g); mesh(new THREE.BoxGeometry(.04, .38, 1.1), m, -.73, 0, 0, g);
      for (const [x, z] of [[-.3, .05], [.28, -.12]]) { mesh(new THREE.SphereGeometry(.18, 16, 12), M('#e0383f', { r: .3, cc: .8 }), x, -.04, z, g).scale.set(1, .9, 1.25); mesh(new THREE.ConeGeometry(.1, .08, 6), M('#4caf63'), x, .1, z - .18, g); }
      return .2; },
    can(g) { const s = M('#c9ccd2', { m: .9, r: .25 }); mesh(lie(new THREE.CylinderGeometry(.38, .38, 1.56, 32)), [M('#e2524f', { m: .55, r: .25, cc: .8 }), s, s], 0, 0, 0, g);
      mesh(lie(new THREE.CylinderGeometry(.385, .385, .1, 32, 1, true)), M('#ffffff', { ds: true }), 0, 0, .1, g); return .38; },
    beans(g) { mesh(lie(new THREE.CylinderGeometry(.6, .6, 1.24, 36)), M('#c9ccd2', { m: .9, r: .3 }), 0, 0, 0, g);
      mesh(lie(new THREE.CylinderGeometry(.606, .606, .84, 36, 1, true)), M('#3d9bd6', { ds: true, r: .5 }), 0, 0, 0, g); return .6; },
    tuna(g) { const s = M('#d5d8dd', { m: .95, r: .22 }); mesh(new THREE.CylinderGeometry(.62, .62, .28, 40), s, 0, 0, 0, g);
      mesh(new THREE.TorusGeometry(.55, .035, 8, 40), s, 0, .14, 0, g).rotation.x = PI / 2; mesh(new THREE.BoxGeometry(.32, .03, .1), M('#9da2aa', { m: 1, r: .3 }), .2, .15, 0, g); return .14; },
    foil(g) { const geo = new THREE.CylinderGeometry(.78, .62, .28, 4, 1).rotateY(PI / 4); geo.scale(1.15, 1, .72); mesh(geo, M('#a9b0b9', { m: 1, r: .28, flat: true }), 0, 0, 0, g);
      mesh(crumple(new THREE.BoxGeometry(1.0, .03, .58, 8, 1, 6), .06, 4), M('#8d949e', { m: 1, r: .45, flat: true }), 0, .13, 0, g); return .14; },
    spray(g) { mesh(lie(new THREE.CylinderGeometry(.32, .32, 1.38, 32)), M('#6a5acd', { m: .6, r: .25, cc: .8 }), 0, 0, 0, g);
      mesh(lie(new THREE.CylinderGeometry(.24, .26, .34, 24)), M('#f2f2f2', { r: .3 }), 0, 0, -.85, g); mesh(lie(new THREE.CylinderGeometry(.323, .323, .28, 32, 1, true)), M('#ffd84a', { ds: true }), 0, 0, .25, g); return .32; },
    core(g) { mesh(lie(lathe([[0, -.5], [.38, -.48], [.36, -.4], [.2, -.24], [.16, 0], [.2, .24], [.36, .4], [.38, .48], [0, .5]])), M('#f6ecc9', { r: .6, cc: .1 }), 0, 0, 0, g);
      for (const z of [-.5, .5]) mesh(new THREE.SphereGeometry(.4, 24, 12), M('#d23b3b', { r: .3, cc: .9 }), 0, 0, z, g).scale.set(1, 1, .28);
      mesh(lie(new THREE.CylinderGeometry(.03, .04, .3, 8)), M('#6b4a2b'), 0, 0, -.7, g); return .4; },
    peel(g) { const y = M('#f7d24a', { r: .45, cc: .3 }), br = M('#5b4122', { r: .6 });
      [[-2.7, .5], [-1.3, .66], [.25, .6], [1.6, .48]].forEach(([a, l]) => { const p = mesh(new THREE.CapsuleGeometry(.12, l, 4, 10), y, 0, 0, 0, g); p.scale.set(1.5, 1, .5);
        p.rotation.order = 'YXZ'; p.rotation.y = a; p.rotation.x = PI / 2 - .12; p.position.set(Math.sin(a) * l * .55, 0, Math.cos(a) * l * .55); });
      mesh(new THREE.CylinderGeometry(.09, .1, .3, 10), y, 0, .05, 0, g); mesh(new THREE.SphereGeometry(.07, 8, 6), br, 0, .2, 0, g); return .1; },
    crust(g) { mesh(new THREE.TorusGeometry(.5, .11, 10, 28, 3.6), M('#c98a48', { r: .8, cc: 0 }), 0, 0, 0, g).rotation.x = PI / 2;
      mesh(new THREE.BoxGeometry(.7, .14, .2), M('#d9a05a', { r: .85, cc: 0 }), .2, 0, .32, g); return .11; },
    orange(g) { const geo = new THREE.SphereGeometry(.55, 20, 10, 0, 1.5, 0, .95);
      for (let i = 0; i < 3; i++) { const p = new THREE.Group(); mesh(geo, M('#f6902d', { r: .55, cc: .3 }), 0, -.42, 0, p); mesh(geo, M('#fff1d6', { back: true, r: .8, cc: 0 }), 0, -.42, 0, p).scale.setScalar(.96);
        p.rotation.y = i * 2.1; p.position.set(Math.sin(i * 2.1) * .3, 0, Math.cos(i * 2.1) * .3); g.add(p); } return .1; },
    sarnie(g) { const sh = new THREE.Shape([new THREE.Vector2(-.72, -.55), new THREE.Vector2(.72, -.55), new THREE.Vector2(-.72, .72)]);
      const bread = y => { const geo = new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }); geo.rotateX(-PI / 2); mesh(geo, [M('#f6e2bb', { r: .9, cc: 0 }), M('#c98a48', { r: .85, cc: 0 })], 0, y, 0, g); };
      bread(-.15); const f = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-.74, -.6), new THREE.Vector2(.8, -.6), new THREE.Vector2(-.74, .8)]), { depth: .05, bevelEnabled: false }); f.rotateX(-PI / 2);
      mesh(f, M('#7fbf5a', { r: .5, ds: true }), 0, 0, 0, g); bread(.03); return .15; },
    crisps(g) { const geo = new THREE.BoxGeometry(1.24, .34, 1.56, 18, 1, 18); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const pf = Math.max(0, (1 - (Math.abs(x) / .62) ** 4) * (1 - (Math.abs(z) / .78) ** 6)); p.setY(i, p.getY(i) * (.12 + .88 * pf) + (hash3(x, z, 2) - .5) * .02 * pf); }
      geo.computeVertexNormals(); const side = M('#3fb0c9', { m: .3, r: .25, cc: 1 });
      const top = printed.crisps || (printed.crisps = M('#fff', { map: texRegion('crisps', -.62, -.78, 1.24, 1.56), m: .25, r: .25, cc: 1 }));
      mesh(geo, [side, side, top, side, side, side], 0, 0, 0, g); return .17; },
    wrap(g) { mesh(new THREE.SphereGeometry(.36, 24, 16), M('#b06ad6', { m: .35, r: .2, cc: 1 }), 0, 0, 0, g).scale.set(1, .6, .75);
      for (const sx of [-1, 1]) { const c = mesh(new THREE.ConeGeometry(.3, .45, 10), M('#c98be8', { m: .35, r: .25, cc: 1, flat: true }), sx * .5, 0, 0, g); c.rotation.z = sx * PI / 2; c.scale.set(1, 1, .4); } return .2; },
    tissue(g) { mesh(crumple(new THREE.IcosahedronGeometry(.62, 2), .55, 3), M('#fbfbfd', { r: .95, cc: 0, flat: true, sheen: .5 }), 0, 0, 0, g).scale.y = .35; return .2; },
    gum(g) { mesh(crumple(new THREE.IcosahedronGeometry(.4, 2), .3, 5), M('#ff9ec4', { r: .55, cc: .2 }), 0, 0, 0, g).scale.y = .3; return .12; },
    crayon(g) { const b = M('#3f7bd8', { r: .5, cc: .2 }), w = M('#f6f0e3', { r: .7, cc: 0 });
      const a = new THREE.Group(); mesh(new THREE.CylinderGeometry(.13, .13, .62, 16), b, 0, 0, 0, a); mesh(new THREE.CylinderGeometry(.135, .135, .36, 16, 1, true), w, 0, -.05, 0, a); mesh(new THREE.ConeGeometry(.13, .2, 16), b, 0, .41, 0, a);
      a.rotation.set(0, 0, PI / 2); a.rotateX(.5); a.position.set(-.2, 0, -.15); g.add(a);
      mesh(lie(new THREE.CylinderGeometry(.13, .13, .4, 16)), b, .35, 0, .35, g).rotation.y = .4; return .13; },
  };


  // ---------- 2026-12-19 redesigns (option sheet litter-review/litter_fixes_options_v1.png)
// Fruit punnet options: empty clear clamshells (ref: Craig 2026-12-19). Each fn(g) adds meshes, returns half height.
const PunnetOpts = function (THREE) {
  const PI = Math.PI, mats = {};
  function M(col, o = {}) { const k = col + JSON.stringify(o); if (mats[k]) return mats[k];
    return (mats[k] = new THREE.MeshPhysicalMaterial({ color: col, roughness: o.r ?? .08, metalness: 0, clearcoat: o.cc ?? 1, clearcoatRoughness: .2,
      transparent: o.t != null, opacity: o.t ?? 1, side: o.ds === false ? THREE.FrontSide : THREE.DoubleSide, depthWrite: o.t == null })); }
  function mesh(geo, mat, x, y, z, p) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !(mat.opacity < .6); m.receiveShadow = true; p.add(m); return m; }
  // open tray: base + 4 walls + rim lip + ribs. y=0 is the base. flip: lid with grid ribs on its floor
  function tray(p, w, d, h, wall, rib, x, z, o = {}) {
    const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); const t = .035;
    mesh(new THREE.BoxGeometry(w, t, d), wall, 0, t / 2, 0, g);
    for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(w, h, t), wall, 0, h / 2, s * d / 2, g); mesh(new THREE.BoxGeometry(t, h, d), wall, s * w / 2, h / 2, 0, g); }
    // rim lip
    for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(w + .16, .03, .08), rib, 0, h, s * (d / 2 + .04), g); mesh(new THREE.BoxGeometry(.08, .03, d + .16), rib, s * (w / 2 + .04), h, 0, g); }
    // vertical ribs on the walls
    const nx = Math.round(w / .22), nz = Math.round(d / .22);
    for (let i = 1; i < nx; i++) for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.05, h * .9, .05), rib, -w / 2 + i * w / nx, h * .45, s * (d / 2 - .02), g);
    for (let i = 1; i < nz; i++) for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.05, h * .9, .05), rib, s * (w / 2 - .02), h * .45, -d / 2 + i * d / nz, g);
    if (o.grid) { for (let i = 1; i < nx; i++) mesh(new THREE.BoxGeometry(.04, .05, d * .9), rib, -w / 2 + i * w / nx, .05, 0, g); for (let i = 1; i < nz; i++) mesh(new THREE.BoxGeometry(w * .9, .05, .04), rib, 0, .05, -d / 2 + i * d / nz, g); }
    if (o.holes) for (const [hx, hz] of [[-.25, -.18], [.25, -.18], [-.25, .18], [.25, .18]]) mesh(new THREE.CylinderGeometry(.05, .05, .01, 14), M('#6f8a99', { t: .7 }), hx * w, .04, hz * d, g);
    return g;
  }
  return {
    // A: open clamshell like the ref, base + lid opened flat beside it
    A(g) { const wall = M('#d6eefa', { t: .42 }), rib = M('#9fcde6', { t: .75 });
      tray(g, .95, .78, .42, wall, rib, -.52, 0, { holes: true });
      tray(g, .95, .78, .2, wall, rib, .52, 0, { grid: true });
      mesh(new THREE.BoxGeometry(.12, .03, .78), rib, -.005, .02, 0, g);   // hinge
      return 0; },
    // B: closed clamshell, empty, with a bright price sticker
    B(g) { const wall = M('#d6eefa', { t: .42 }), rib = M('#9fcde6', { t: .75 });
      tray(g, 1.3, .95, .42, wall, rib, 0, 0, { holes: true });
      const lid = tray(g, 1.3, .95, .16, wall, rib, 0, 0, { grid: true }); lid.rotation.x = PI; lid.position.y = .62;
      const st = mesh(new THREE.BoxGeometry(.42, .012, .28), M('#ffd84a', { r: .5, cc: .2, ds: false }), .28, .63, .18, g);
      mesh(new THREE.BoxGeometry(.3, .014, .05), M('#e2524f', { r: .5, cc: .2, ds: false }), .28, .632, .18, g);
      return 0; },
    // C: open clamshell, plastic tinted bin-yellow so it reads as plastic at game size, recycle sticker on the base
    C(g) { const wall = M('#ffe58a', { t: .5 }), rib = M('#f2bd2c', { t: .85 });
      tray(g, .95, .78, .42, wall, rib, -.52, 0, { holes: true });
      tray(g, .95, .78, .2, wall, rib, .52, 0, { grid: true });
      mesh(new THREE.BoxGeometry(.12, .03, .78), rib, -.005, .02, 0, g);
      const tri = new THREE.Mesh(new THREE.CircleGeometry(.16, 3), M('#4caf63', { r: .5, cc: 0 })); tri.rotation.x = -PI / 2; tri.position.set(-.52, .06, 0); tri.renderOrder = 2; g.add(tri);
      return 0; },
  };
};
// Yoghurt pot options from Craig's ref (2026-12-19): square-rimmed tapered pot, white flange, foil lid peeled back.
const YogOpts = function (THREE) {
  const PI = Math.PI, mats = {};
  function M(col, o = {}) { const k = col + JSON.stringify(o); return mats[k] || (mats[k] = new THREE.MeshPhysicalMaterial({ color: col, roughness: o.r ?? .4, clearcoat: o.cc ?? .3, metalness: o.m ?? 0, side: THREE.DoubleSide, flatShading: !!o.flat })); }
  function mesh(geo, mat, x, y, z, p) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
  function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  const sq = (th, n = 5) => 1 / Math.pow(Math.pow(Math.abs(Math.cos(th)), n) + Math.pow(Math.abs(Math.sin(th)), n), 1 / n);
  // squircle tapered body, open top; y 0..h
  function body(rb, rt, h, squash = 0) {
    const geo = new THREE.CylinderGeometry(rt, rb, h, 48, 6, true), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = sq(Math.atan2(z, x));
      let dent = squash ? 1 - squash * Math.max(0, Math.cos(Math.atan2(z, x) - .6)) * (1 - Math.abs(y / h * 2 - .2)) : 1;
      p.setXYZ(i, x * k * dent, y + h / 2, z * k * dent); }
    geo.computeVertexNormals(); return geo;
  }
  function flange(r, w) {
    const sh = new THREE.Shape(), hole = new THREE.Path(), N = 48;
    for (let i = 0; i <= N; i++) { const t = i / N * PI * 2, k = sq(t, 6); const ox = Math.cos(t) * k * (r + w), oz = Math.sin(t) * k * (r + w); i ? sh.lineTo(ox, oz) : sh.moveTo(ox, oz);
      const ix = Math.cos(t) * sq(t) * r, iz = Math.sin(t) * sq(t) * r; i ? hole.lineTo(ix, iz) : hole.moveTo(ix, iz); }
    sh.holes.push(hole); const g = new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: false }); g.rotateX(PI / 2); return g;
  }
  // foil lid: strip of length w from a hinge on the x axis, bending from angle a0 (0 = flat towards +z, PI/2 = straight up) by curl per unit
  function foil(w, a0, curl) {
    const NU = 16, NV = 10, pos = [], idx = [];
    for (let i = 0; i <= NU; i++) { let y = 0, z = 0; const ds = w / NU;
      for (let k = 0; k < i; k++) { const a = a0 + curl * k * ds; y += Math.sin(a) * ds; z += Math.cos(a) * ds; }
      for (let j = 0; j <= NV; j++) { const x = (j / NV - .5) * w; pos.push(x, y + (hash(i, j) - .5) * .02, z + (hash(j, i) - .5) * .02); } }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
  }
  const white = M('#fbfbfb', { r: .35 }), fm = M('#d9dde4', { r: .3, m: .25, cc: .8, flat: true }), inside = M('#ffffff', { r: .5 });
  function pot(g, col, o = {}) {
    const h = .95, P = new THREE.Group(); g.add(P);
    mesh(body(.3, .4, h, o.squash || 0), M(col, { r: .4 }), 0, 0, 0, P);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(.3, 48), white); bot.rotation.x = -PI / 2; bot.position.y = .02; P.add(bot);
    mesh(flange(.4, .09), white, 0, h + .03, 0, P);
    if (o.lid !== false) { const L = new THREE.Group(); L.position.set(0, h + .035, -.46); P.add(L);
      const f = mesh(foil(.95, o.a0 ?? 2.3, o.curl ?? .9), fm, 0, 0, 0, L); }
    return P;
  }
  return {
    A(g) { pot(g, '#c4df4a', { a0: 2.2, curl: 1.1 }); return 0; },
    B(g) { const P = pot(g, '#ff7fb0', { a0: .9, curl: .6 }); P.rotation.z = PI / 2; P.position.set(.5, .48, 0); return 0; },
    C(g) { pot(g, '#6fbfea', { squash: .35, lid: false }).position.y = -.4;
      const f = mesh(foil(.9, .08, .5), fm, .3, .02 - .4, .25, g); f.rotation.y = -.9; return 0; },
  };
};
// Pencil sharpenings options (Craig 2026-12-19). fn(g) adds meshes, returns half height.
const ShavingOpts = function (THREE) {
  const PI = Math.PI;
  const mats = {};
  function M(col, o = {}) { const k = col + JSON.stringify(o); return mats[k] || (mats[k] = new THREE.MeshPhysicalMaterial({ color: col, roughness: o.r ?? .6, clearcoat: o.cc ?? 0, side: THREE.DoubleSide, vertexColors: !!o.vc, metalness: o.m ?? 0 })); }
  function mesh(geo, mat, x, y, z, p) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
  // one conical frill: wood inside, painted band + dark lip on the wavy outer edge
  function frill(R, paint, open = .85, waves = 7) {
    const geo = new THREE.RingGeometry(R * .12, R, 64, 14, 0, PI * 2 * open), p = geo.attributes.position, cols = [];
    const wood = new THREE.Color('#d9a465'), pc = new THREE.Color(paint), lip = new THREE.Color('#2d2a30');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), th = Math.atan2(y, x), f = r / R;
      const wave = Math.sin(th * waves) * .09 * R * f * f, rr = 1 + .08 * f * Math.sin(th * waves + 1);
      p.setXYZ(i, x * rr, y * rr, (1 - f) * R * 1.1 + wave);
      const c = f > .95 ? lip : f > .72 ? pc : wood.clone().offsetHSL(0, 0, (Math.sin(th * 20) * .03)); const cl = c.clone().convertSRGBToLinear(); cols.push(cl.r, cl.g, cl.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.rotateX(-PI / 2); geo.computeVertexNormals();
    return geo;
  }
  const PAINT = ['#f2c230', '#e2524f', '#3f7bd8', '#57ad4f'];
  const fm = M('#ffffff', { vc: true, r: .75 });
  return {
    // A: little pile of curly shavings in mixed pencil colours + graphite crumbs
    A(g) { [[0, 0, .42, 0, 0], [.4, .18, .34, 1, 2], [-.38, .22, .32, 2, 4], [.1, -.38, .3, 3, 1], [-.2, -.25, .26, 0, 3]].forEach(([x, z, R, c, rot]) => {
        const m = mesh(frill(R, PAINT[c], .8 + c * .03), fm, x, 0, z, g); m.rotation.set((rot - 2) * .25, rot * 1.3, (rot % 2 - .5) * .5); });
      for (let i = 0; i < 9; i++) mesh(new THREE.DodecahedronGeometry(.035), M('#3a3a42', { r: .3, m: .4 }), Math.sin(i * 2.4) * .55, .02, Math.cos(i * 3.1) * .45, g);
      return .12; },
    // B: one big hero curl, standing on its edge so the yellow frill faces the camera
    B(g) { const m = mesh(frill(.62, '#f2c230', .9, 8), fm, 0, .3, 0, g); m.rotation.set(1.05, .3, 0);
      const s = mesh(frill(.3, '#f2c230', .8), fm, .55, .02, .3, g); s.rotation.y = 2;
      return .02; },
    // C: red plastic sharpener with shavings spilling out
    C(g) { const red = M('#e2524f', { r: .3, cc: .8 });
      const b = new THREE.Group(); g.add(b); b.position.set(-.3, .2, -.05); b.rotation.set(0, .4, .35);
      mesh(new THREE.BoxGeometry(.55, .4, .4), red, 0, 0, 0, b);
      const hole = mesh(new THREE.CylinderGeometry(.1, .1, .03, 20), M('#2d2a30', { r: .5 }), .28, 0, 0, b); hole.rotation.z = PI / 2;
      mesh(new THREE.BoxGeometry(.3, .04, .2), M('#c9ccd2', { m: .9, r: .25 }), 0, .21, 0, b);
      [[.25, .3, .3, 0, 0], [.55, -.05, .26, 2, 1], [.15, -.35, .24, 1, 3]].forEach(([x, z, R, c, rot]) => { const m = mesh(frill(R, PAINT[c]), fm, x, 0, z, g); m.rotation.set((rot - 1.5) * .3, rot * 1.7, 0); });
      return .2; },
  };
};
// Chocolate wrapper, bitten sandwich and graded homework options (Craig 2026-12-19).
const MoreOpts = function (THREE) {
  const PI = Math.PI, mats = {};
  function M(col, o = {}) { const k = col + JSON.stringify(o) + (o.map ? o.map.uuid : ''); return mats[k] || (mats[k] = new THREE.MeshPhysicalMaterial({ color: col, map: o.map || null, roughness: o.r ?? .5, clearcoat: o.cc ?? 0, metalness: o.m ?? 0, side: THREE.DoubleSide, flatShading: !!o.flat })); }
  function mesh(geo, mat, x, y, z, p) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
  function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = 'srgb'; else t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }
  // flat shape in XZ with uv mapped to its bounding box, crumpled in y
  function sheet(shape, crumple = 0, seed = 0, lift) {
    const geo = new THREE.ShapeGeometry(shape, 24); const p = geo.attributes.position, uv = geo.attributes.uv; geo.computeBoundingBox(); const bb = geo.boundingBox;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, (x - bb.min.x) / (bb.max.x - bb.min.x), (y - bb.min.y) / (bb.max.y - bb.min.y));
      p.setZ(i, (hash(x * 3 + seed, y * 3) - .5) * crumple + (lift ? lift(x, y) : 0)); }
    geo.rotateX(-PI / 2); geo.computeVertexNormals(); return geo;
  }
  // tessellate a shape finely so crumple has vertices to move: build from a grid instead
  function grid(w, d, nx, nz, fn) {   // fn(u,v) -> [x,y,z]; returns geo with uv
    const pos = [], uvs = [], idx = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const u = i / nx, v = j / nz; pos.push(...fn(u, v)); uvs.push(u, 1 - v); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const zig = (u, v, n = 7) => { const e = Math.min(u, 1 - u) * 12; return e < 1 ? (1 - e) : 0; };
  // ---------- chocolate wrapper
  function wrapTex(col, band, txt) { return canvasTex(512, 256, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h);
    c.fillStyle = band; c.fillRect(0, h * .32, w, h * .36); c.font = '900 64px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(txt, w / 2, h / 2 + 3);
    for (const x of [0, w]) for (let i = 0; i < 12; i++) { c.beginPath(); const yy = i * h / 12; c.moveTo(x, yy); c.lineTo(x + (x ? -14 : 14), yy + h / 24); c.lineTo(x, yy + h / 12); c.fillStyle = '#00000033'; c.fill(); } }); }
  // crimped edge: alpha map with zigzag ends
  const zigAlpha = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(24, 0);
    for (let i = 0; i <= 12; i++) c.lineTo(i % 2 ? 0 : 24, i * h / 12); c.lineTo(w - 24, h); for (let i = 12; i >= 0; i--) c.lineTo(w - (i % 2 ? 0 : 24), i * h / 12); c.closePath(); c.fill(); });
  function wrapMat(col, band, txt, o = {}) { const m = new THREE.MeshPhysicalMaterial({ map: wrapTex(col, band, txt), alphaMap: zigAlpha, alphaTest: .5, roughness: .25, metalness: .15, clearcoat: 1, side: THREE.DoubleSide }); return m; }
  const silver = new THREE.MeshPhysicalMaterial({ color: '#e4e7ee', alphaMap: zigAlpha, alphaTest: .5, roughness: .25, metalness: .3, clearcoat: 1, side: THREE.DoubleSide, flatShading: true });
  const CH = {
    // A: torn open and flattened like the ref: dark purple outside, crinkled silver inside showing
    A(g) { const w = 1.6, d = .8;
      mesh(grid(w, d, 30, 14, (u, v) => [(u - .5) * w, (hash(u * 9, v * 9) - .5) * .025 + Math.sin(v * PI) * .05, (v - .5) * d]), wrapMat('#4a2a6e', '#f2c230', 'CHOCO'), 0, .03, 0, g);
      const s = mesh(grid(w * .8, d * .9, 24, 14, (u, v) => [(u - .5) * w * .78, .02 + (hash(u * 13, v * 11) - .5) * .06 + Math.sin(u * PI) * .12, (v - .5) * d * .7 + .05]), new THREE.MeshPhysicalMaterial({ color: '#e4e7ee', roughness: .25, metalness: .3, clearcoat: 1, side: THREE.DoubleSide, flatShading: true }), -.05, .05, .1, g);
      return 0; },
    // B: empty wrapper still bar-shaped, twisted and dented, crimped ends
    B(g) { const w = 1.6, r = .22;
      mesh(grid(w, 1, 40, 24, (u, v) => { const a = v * PI * 2 + u * .8, end = Math.min(u, 1 - u) < .1 ? Math.min(u, 1 - u) / .1 : 1, rr = r * (.3 + .7 * end) * (1 + (hash(u * 20, v * 20) - .5) * .1);
        return [(u - .5) * w, Math.sin(a) * rr * .55 + rr * .55, Math.cos(a) * rr * 1.2]; }), new THREE.MeshPhysicalMaterial({ map: wrapTex('#c43c2a', '#ffd84a', 'CHOCO'), roughness: .3, metalness: .1, clearcoat: 1, side: THREE.DoubleSide, flatShading: true }), 0, 0, 0, g);
      return 0; },
    // C: scrunched into a loose ball with crimped ends sticking out
    C(g) { const geo = new THREE.IcosahedronGeometry(.42, 3), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (hash(+x.toFixed(2) * 7, +y.toFixed(2) * 5 + z) - .5) * .5; p.setXYZ(i, x * k * 1.25, y * k * .7, z * k); }
      geo.computeVertexNormals(); mesh(geo, new THREE.MeshPhysicalMaterial({ map: wrapTex('#4a2a6e', '#f2c230', 'CHOCO'), roughness: .3, metalness: .1, clearcoat: 1, flatShading: true }), 0, .3, 0, g);
      for (const s of [-1, 1]) { const e = mesh(grid(.4, .45, 6, 8, (u, v) => [u * .4 * s, (hash(u * 7, v * 5 + s) - .5) * .08, (v - .5) * .45]), wrapMat('#4a2a6e', '#4a2a6e', ''), s * .5, .3, 0, g); e.rotation.z = s * -.3; }
      return 0; },
  };
  // ---------- half sandwich with a bite
  function biteShape(bites) {   // right triangle (-.72,-.55) (.72,-.55) (-.72,.72); bites = [[t, r]] along the hypotenuse
    const A = new THREE.Vector2(.72, -.55), B = new THREE.Vector2(-.72, .72), s = new THREE.Shape(); s.moveTo(-.72, -.55); s.lineTo(A.x, A.y);
    const pts = []; const N = 60;
    for (let i = 0; i <= N; i++) { const t = i / N; let x = A.x + (B.x - A.x) * t, y = A.y + (B.y - A.y) * t;
      // pull points inward where a bite is (normal points towards (-1,-1))
      let dent = 0; for (const [bt, br] of bites) { const dd = Math.abs(t - bt) * 1.92; if (dd < br) dent = Math.max(dent, Math.sqrt(br * br - dd * dd)); }
      dent *= 1 + (hash(t * 40, 1) - .5) * .15; s.lineTo(x - dent * .75, y - dent * .66); }
    s.lineTo(-.72, -.55); return s;
  }
  function sarnie(g, bites, fill, crumbs) {
    const sh = biteShape(bites), crust = M('#b7702f', { r: .85 }), bread = M('#f3d9a4', { r: .9 });
    const slab = (y, d) => { const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 4 }); geo.rotateX(-PI / 2); mesh(geo, [bread, crust], 0, y, 0, g); };
    slab(-.15, .12);
    const fsh = biteShape(bites.map(([t, r]) => [t, r * .8]));
    fill.forEach(([col, dy, sc], i) => { const geo = new THREE.ExtrudeGeometry(fsh, { depth: .04, bevelEnabled: false }); geo.rotateX(-PI / 2); const m = mesh(geo, M(col, { r: .5 }), 0, dy, 0, g); m.scale.set(sc, 1, sc); });
    slab(.08, .12);
    if (crumbs) for (let i = 0; i < 10; i++) mesh(new THREE.DodecahedronGeometry(.04 + hash(i, 2) * .03), crust, .35 + Math.sin(i * 2.3) * .35, -.17, .35 + Math.cos(i * 1.7) * .3, g);
  }
  const SW = {
    A(g) { sarnie(g, [[.5, .32]], [['#7fbf5a', -.02, 1.04], ['#f08a9a', .02, 1.0]]); return 0; },               // one neat bite, lettuce + ham
    B(g) { sarnie(g, [[.35, .3], [.62, .34]], [['#7fbf5a', -.02, 1.04], ['#ffd84a', .02, 1.0]], true); return 0; },  // two bites + crumbs, cheese
    C(g) { sarnie(g, [[.15, .26], [.48, .5]], [['#7fbf5a', -.02, 1.06], ['#e0383f', .02, 1.0]], true); return 0; },  // big chomp, tomato
  };
  // ---------- graded homework with an F
  function hwTex(o) { return canvasTex(512, 680, (c, w, h) => { c.fillStyle = o.paper || '#fbfaf3'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#9cc3e6'; c.lineWidth = 3; for (let y = 120; y < h; y += 38) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.strokeStyle = '#e88a8a'; c.beginPath(); c.moveTo(70, 0); c.lineTo(70, h); c.stroke();
    c.fillStyle = '#3d4a8a'; c.font = 'italic 34px Georgia'; c.fillText('Homework', 90, 80);
    c.lineWidth = 4; c.strokeStyle = '#3d4a8a'; for (let i = 0; i < 9; i++) { const y = 150 + i * 38; c.beginPath(); c.moveTo(90, y); for (let x = 90; x < 90 + 260 + hash(i, 3) * 120; x += 14) c.lineTo(x, y - 8 + Math.sin(x * .3 + i) * 6); c.stroke(); }
    c.strokeStyle = '#d8231f'; c.fillStyle = '#d8231f'; c.lineWidth = 12;
    c.beginPath(); c.ellipse(w * .66, h * .7, 120, 110, -.2, 0, PI * 2); c.stroke();
    c.font = '900 200px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('F', w * .66, h * .71);
    if (o.seeme) { c.font = 'italic 700 44px Georgia'; c.fillText('See me!', w * .3, h * .93); }
    for (let i = 0; i < 4; i++) { c.lineWidth = 8; c.beginPath(); const x = 380 + i * 6, y = 160 + i * 76; c.moveTo(x - 20, y - 20); c.lineTo(x + 20, y + 20); c.moveTo(x + 20, y - 20); c.lineTo(x - 20, y + 20); c.stroke(); } }); }
  const HW = {
    // A: single lined sheet lying flat, slightly curled corner, big red circled F
    A(g) { const w = 1.15, d = 1.5; mesh(grid(w, d, 16, 20, (u, v) => [(u - .5) * w, Math.max(0, u + v - 1.6) ** 2 * 1.2 + (hash(u * 5, v * 5) - .5) * .01, (v - .5) * d]), M('#ffffff', { map: hwTex({}), r: .8 }), 0, .02, 0, g); return 0; },
    // B: crumpled-and-flattened sheet, creases, F and "See me!"
    B(g) { const w = 1.15, d = 1.5; mesh(grid(w, d, 24, 30, (u, v) => [(u - .5) * w, Math.abs(Math.sin(u * 7 + v * 3)) * .04 + (hash(u * 11, v * 13) - .5) * .05 + .03, (v - .5) * d]), M('#ffffff', { map: hwTex({ seeme: true }), r: .85, flat: true }), 0, 0, 0, g); return 0; },
    // C: page folded in half, half lifted so the F shows
    C(g) { const w = 1.15, d = 1.5; mesh(grid(w, d, 16, 24, (u, v) => { const z = (v - .5) * d; if (v < .5) return [(u - .5) * w, .02, z]; const a = (v - .5) * d, ang = .9; return [(u - .5) * w, .02 + Math.sin(ang) * a, Math.cos(ang) * a]; }), M('#ffffff', { map: hwTex({ seeme: true }), r: .8 }), 0, 0, -.2, g); return 0; },
  };
  return { CH, SW, HW };
};
// Banana skin, crusts, school paper/card swaps, crisp flavours (Craig 2026-12-19).
const MoreOpts2 = function (THREE) {
  const PI = Math.PI, mats = {};
  function M(col, o = {}) { const k = col + JSON.stringify(o) + (o.map ? o.map.uuid : ''); return mats[k] || (mats[k] = new THREE.MeshPhysicalMaterial({ color: col, map: o.map || null, roughness: o.r ?? .5, clearcoat: o.cc ?? 0, metalness: o.m ?? 0, side: o.side ?? THREE.DoubleSide, flatShading: !!o.flat })); }
  function mesh(geo, mat, x, y, z, p) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
  function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = 'srgb'; else t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }
  function grid(nx, nz, fn) { const pos = [], uvs = [], idx = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const u = i / nx, v = j / nz; pos.push(...fn(u, v)); uvs.push(u, 1 - v); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  // ---------- banana skin
  const peelTex = (brown) => canvasTex(128, 256, (c, w, h) => { c.fillStyle = brown ? '#d9a62a' : '#f7cf2a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#5b4122'; for (let i = 0; i < (brown ? 70 : 18); i++) { c.beginPath(); c.arc(hash(i, 1) * w, hash(i, 2) * h * .9 + h * .05, 1.5 + hash(i, 3) * (brown ? 5 : 3), 0, PI * 2); c.fill(); }
    const gr = c.createLinearGradient(0, h * .82, 0, h); gr.addColorStop(0, '#5b412200'); gr.addColorStop(1, '#5b4122'); c.fillStyle = gr; c.fillRect(0, h * .82, w, h * .18);
    c.strokeStyle = '#c99a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke(); });
  function petal(L, wid, th0, th1, ang, tex, g, up) {
    const m = M('#ffffff', { map: tex, r: .45, cc: .3 });
    const N = 16, prof = []; let r = .12, y = up; for (let i = 0; i <= N; i++) { prof.push([r, y]); const th = th0 + (th1 - th0) * i / N, ds = L / N; r += Math.sin(th) * ds; y = Math.max(.03, y + Math.cos(th) * ds); }
    const geo = grid(N, 8, (u, v) => { const [pr, py] = prof[Math.round(u * N)], wv = (v - .5) * wid * (1 - u * .7) * Math.min(1, .5 + u * 4);
      const curl = Math.cos((v - .5) * PI) * wid * .22 * (1 - u * .6); return [wv, py + curl * (py > .05 ? 1 : .4), pr]; });
    const P = new THREE.Group(); P.rotation.y = ang; g.add(P); mesh(geo, m, 0, 0, 0, P); return P;
  }
  function banana(g, n, brown, flat) { const tex = peelTex(brown), ym = M('#ffffff', { map: tex, r: .45, cc: .3 });
    const P = new THREE.Group(); g.add(P);
    mesh(new THREE.CylinderGeometry(.13, .17, .32, 16), ym, 0, .16, 0, P);
    mesh(new THREE.CylinderGeometry(.06, .08, .16, 10), M('#4a3520', { r: .7 }), 0, -.0, 0, P).position.y = .02;
    for (let i = 0; i < n; i++) petal(.85 + hash(i, 5) * .2, .44, .25, 2.3 + hash(i, 6) * .4, i * PI * 2 / n + .3, tex, P, .32);
    if (flat) { P.rotation.z = PI / 2.4; P.position.y = .2; }
  }
  const BAN = {
    A(g) { banana(g, 4, false); return 0; },      // classic: stalk up, 4 floppy yellow petals splayed out
    B(g) { banana(g, 3, false); g.children[0].rotation.x = .5; return 0; }, // lying on its side, 3 petals fanned
    C(g) { banana(g, 4, true); return 0; },       // old and spotty, browned
  };
  // ---------- crusts
  const crustM = M('#7a4518', { r: .85 }), crumbM = M('#f3e0b0', { r: .95 });
  function bar(len, g, x, z, ry, rz = 0) { const m = mesh(new THREE.BoxGeometry(len, .13, .15, 6, 1, 1), [crustM, crustM, crumbM, crustM, crustM, crustM], x, .08, z, g); m.rotation.set(0, ry, rz);
    const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 4) * .02); m.geometry.computeVertexNormals(); return m; }
  const CR = {
    A(g) { const L = 1.25, h = L / 2;   // the frame left behind: all four crusts still joined in a square
      bar(L, g, 0, -h, 0); bar(L, g, 0, h, 0); bar(L, g, -h, 0, PI / 2); bar(L, g, h, 0, PI / 2); return 0; },
    B(g) { bar(1.2, g, -.1, -.3, .2); bar(1.1, g, .05, .05, -.35); bar(.8, g, .2, .4, .1); const c = bar(.9, g, -.3, .35, 1.2); c.position.y = .2; c.rotation.z = .15; return 0; },   // little heap of strips
    C(g) { const L = 1.25, h = L / 2; bar(L, g, 0, -h, 0); bar(L, g, -h, 0, PI / 2); bar(L * .7, g, h, -h * .3, PI / 2);   // U shape, one side bitten short
      for (let i = 0; i < 8; i++) mesh(new THREE.DodecahedronGeometry(.04 + hash(i, 4) * .03), i % 2 ? crumbM : crustM, Math.sin(i * 2.1) * .4, .03, .3 + Math.cos(i * 1.3) * .25, g); return 0; },
  };
  // ---------- school paper & card (to replace egg box and cereal box)
  function box(w, h, d, faces, g, y = 0) { const mm = faces.map(f => typeof f === 'string' ? M(f, { r: .6 }) : M('#ffffff', { map: f, r: .6 })); const m = mesh(new THREE.BoxGeometry(w, h, d), mm, 0, h / 2 + y, 0, g); return m; }
  const raisinTop = canvasTex(256, 360, (c, w, h) => { c.fillStyle = '#d8231f'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(w / 2, h * .55, 80, 0, PI * 2); c.fill();
    c.fillStyle = '#6b2a6e'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(w / 2 + Math.sin(i * 2) * 40, h * .55 + Math.cos(i * 2.6) * 40, 18, 13, i, 0, PI * 2); c.fill(); }
    c.fillStyle = '#fff'; c.font = '900 52px system-ui'; c.textAlign = 'center'; c.fillText('RAISINS', w / 2, 70); });
  const tissueTop = canvasTex(400, 240, (c, w, h) => { c.fillStyle = '#7fc4e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff88'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(hash(i, 7) * w, hash(i, 8) * h, 18 + hash(i, 9) * 20, 0, PI * 2); c.fill(); }
    c.fillStyle = '#2d5e7a'; c.beginPath(); c.ellipse(w / 2, h / 2, 120, 38, 0, 0, PI * 2); c.fill(); });
  const tissueSide = canvasTex(400, 120, (c, w, h) => { c.fillStyle = '#7fc4e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 44px system-ui'; c.textAlign = 'center'; c.fillText('TISSUES', w / 2, 76); });
  const drawing = canvasTex(400, 300, (c, w, h) => { c.fillStyle = '#fbfaf3'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fc4e8'; c.fillRect(0, 0, w, 60); c.fillStyle = '#57ad4f'; c.fillRect(0, h - 60, w, 60);
    c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(w - 60, 50, 34, 0, PI * 2); c.fill(); c.strokeStyle = '#ffd84a'; c.lineWidth = 6; for (let i = 0; i < 8; i++) { const a = i * PI / 4; c.beginPath(); c.moveTo(w - 60 + Math.cos(a) * 42, 50 + Math.sin(a) * 42); c.lineTo(w - 60 + Math.cos(a) * 60, 50 + Math.sin(a) * 60); c.stroke(); }
    c.fillStyle = '#e2524f'; c.fillRect(110, 130, 110, 110); c.fillStyle = '#6b4a2b'; c.beginPath(); c.moveTo(95, 132); c.lineTo(165, 75); c.lineTo(235, 132); c.fill(); c.fillStyle = '#3f7bd8'; c.fillRect(150, 185, 30, 55);
    c.strokeStyle = '#3a2a26'; c.lineWidth = 5; c.beginPath(); c.arc(300, 150, 18, 0, PI * 2); c.moveTo(300, 168); c.lineTo(300, 215); c.moveTo(280, 185); c.lineTo(320, 185); c.moveTo(300, 215); c.lineTo(285, 240); c.moveTo(300, 215); c.lineTo(315, 240); c.stroke(); });
  const CARD = {
    raisin(g) { const t = M('#ffffff', { map: raisinTop, r: .55, cc: .2 }), r = M('#d8231f', { r: .55 }); const m = mesh(new THREE.BoxGeometry(.7, .32, 1.0), [r, r, t, r, r, r], 0, .16, 0, g); return 0; },
    tissue(g) { const s = M('#ffffff', { map: tissueSide, r: .6 }), t = M('#ffffff', { map: tissueTop, r: .6 }); mesh(new THREE.BoxGeometry(1.5, .5, .85), [s, s, t, s, s, s], 0, .25, 0, g).rotation.z = 0; return 0; },
    lunchbag(g) { const geo = grid(10, 10, (u, v) => { const x = (u - .5) * .8, z = (v - .5) * 1.4; const crump = v > .75 ? (hash(u * 9, v * 9) - .5) * .12 : 0; const y = .02 + Math.sin(u * PI) * .26 * Math.min(1, (1 - v) * 3) + crump; return [x * (v > .75 ? .85 : 1), y, z]; });
      mesh(geo, M('#b98a55', { r: .9, flat: true }), 0, 0, 0, g); mesh(new THREE.BoxGeometry(.8, .02, 1.05), M('#a87a48', { r: .9 }), 0, .01, -.17, g); return 0; },
    drawing(g) { mesh(grid(10, 10, (u, v) => [(u - .5) * 1.5, .02 + Math.max(0, u + v - 1.6) ** 2 * .9, (v - .5) * 1.1]), M('#ffffff', { map: drawing, r: .8 }), 0, 0, 0, g); return 0; },
  };
  // ---------- crisp flavours (same pillow pack as the game, new prints)
  function crispTex(bg, dark, flav) { return canvasTex(256, 320, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(w / 2, h * .45, 78, 0, PI * 2); c.fill(); c.fillStyle = '#c43c2a'; c.font = '900 40px system-ui'; c.textAlign = 'center'; c.fillText('CRISPS', w / 2, h * .45 + 14);
    c.fillStyle = '#fff'; c.font = '800 28px system-ui'; c.fillText(flav, w / 2, h * .82);
    for (let i = 0; i < 9; i++) { c.fillStyle = dark; c.fillRect(10 + i * 28, 0, 10, 26); c.fillRect(10 + i * 28, h - 26, 10, 26); } }); }
  function crisp(g, bg, dark, flav, scr = 0) { const geo = new THREE.BoxGeometry(1.24, .34, 1.56, 18, 1, 18); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const pf = Math.max(0, (1 - (Math.abs(x) / .62) ** 4) * (1 - (Math.abs(z) / .78) ** 6)); p.setY(i, p.getY(i) * (.12 + .88 * pf) + (hash(x * 5, z * 5) - .5) * (.02 + scr) * pf); }
    geo.computeVertexNormals(); const side = M(bg, { m: .3, r: .25, cc: 1 }), top = M('#ffffff', { map: crispTex(bg, dark, flav), m: .25, r: .25, cc: 1, flat: scr > 0 });
    mesh(geo, [side, side, top, side, side, side], 0, .17, 0, g); return 0; }
  const CRISP = {
    salted(g) { return crisp(g, '#e2342f', '#9e1f1b', 'READY SALTED'); },
    cheese(g) { return crisp(g, '#2f6fd6', '#1d4592', 'CHEESE & ONION'); },
    vinegar(g) { return crisp(g, '#2fae5a', '#1c7438', 'SALT & VINEGAR', .12); },
    prawn(g) { return crisp(g, '#f27ab0', '#b24680', 'PRAWN COCKTAIL', .12); },
  };
  // ---------- coloured paper napkin (paper & card)
  const napTex = (bg, fg, dots) => canvasTex(256, 256, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = fg; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = fg; if (dots) for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { c.beginPath(); c.arc(30 + i * 40 + (j % 2) * 20, 30 + j * 40, 7, 0, PI * 2); c.fill(); }
  });
  const NAP = {
    A(g) { const t = napTex('#e2524f', '#ffffff'); mesh(grid(12, 12, (u, v) => [(u - .5) * 1.0, .06 + (hash(u * 7, v * 7) - .5) * .03 + Math.max(0, u + v - 1.5) ** 2 * .8, (v - .5) * 1.0]), M('#ffffff', { map: t, r: .9 }), 0, 0, 0, g);
      mesh(grid(2, 2, (u, v) => [(u - .5) * 1.0, .015, (v - .5) * 1.0]), M('#ffffff', { map: t, r: .9 }), .02, -.01, .02, g); return 0; },   // folded square, corner lifting
    B(g) { const geo = new THREE.IcosahedronGeometry(.45, 3), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (hash(+x.toFixed(2) * 9, +y.toFixed(2) * 7 + z) - .5) * .6; p.setXYZ(i, x * k * 1.2, y * k * .55, z * k * 1.1); }
      geo.computeVertexNormals(); const m = mesh(geo, M('#3f8fd8', { r: .9, flat: true }), 0, .22, 0, g);
      mesh(grid(8, 6, (u, v) => [(u - .5) * .6 + .45, .03 + (hash(u * 5, v * 5) - .5) * .06, (v - .5) * .5 + .2]), M('#3f8fd8', { r: .9, flat: true }), 0, 0, 0, g); return 0; },   // loose blue scrunch with a flap
    C(g) { const t = napTex('#ffd84a', '#e2524f', true); mesh(grid(16, 16, (u, v) => [(u - .5) * 1.3, .03 + Math.abs(Math.sin(u * 5 + v * 2)) * .06 + (hash(u * 9, v * 9) - .5) * .04, (v - .5) * 1.3]), M('#ffffff', { map: t, r: .9, flat: true }), 0, 0, 0, g); return 0; },   // spotty party napkin, crinkled flat
  };
  return { BAN, CR, CARD, CRISP, NAP };
};

  const PO = PunnetOpts(THREE), YO = YogOpts(THREE), SO = ShavingOpts(THREE), MO = MoreOpts(THREE), M2 = MoreOpts2(THREE);
  const NEW = {
    homework: MO.HW.B, raisin: M2.CARD.raisin, drawing: M2.CARD.drawing, napkin: M2.NAP.A,
    yog: YO.A, yog2: YO.B, tub: PO.A, tub2: PO.C,
    peel: M2.BAN.C, peel2: M2.BAN.B, crust: M2.CR.A, sarnie: MO.SW.C,
    crisps: M2.CRISP.salted, crisps2: M2.CRISP.cheese, crisps3: M2.CRISP.vinegar, crisps4: M2.CRISP.prawn,
    choc: MO.CH.A, choc2: MO.CH.C, shav: SO.A,
  };
  // new models are built floor-up at any size: centre them and size them like the old set (longest side ~1.65 x r)
  function buildNew(id) {
    const obj = new THREE.Group(), sc = new THREE.Group(), inner = new THREE.Group(); obj.add(sc); sc.add(inner); NEW[id](inner);
    inner.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    inner.position.sub(c); const s = 1.65 * byId[id].r / Math.max(size.x, size.z, size.y * .8); sc.scale.setScalar(s);
    obj.name = 'litter_' + id; return { obj, h: size.y / 2 * s };
  }
  // LIFT (2026-12-19): flat items (drawing, napkin, envelope, homework...) sat exactly on the floor / Bag Sort mat and z-fought with it.
  // Every item now rests a hair above the surface it lands on (callers place obj at y = h * scale).
  const LIFT = 0.05;
  function build(id) { if (NEW[id]) { const b = buildNew(id); b.h += LIFT; return b; } const obj = new THREE.Group(); obj.name = 'litter_' + id; const h = MODELS[id](obj); return { obj, h: h + LIFT }; }
  // pick a mixed set, at least `per` of each bin where count allows; weights let a room favour some bins
  function pick(count, weights = {}) {
    const slots = {}; ITEMS.forEach(it => (slots[it.grp] = slots[it.grp] || []).push(it));
    const pool = Object.values(slots), look = s => s[Math.random() * s.length | 0], out = [];
    const per = Math.floor(count / 5) >= 1 ? 1 : 0;
    for (const b of BINS) for (let k = 0; k < per; k++) { const c = pool.filter(s => s[0].bin === b.id); out.push(look(c[Math.random() * c.length | 0])); }
    while (out.length < count) {
      const tot = pool.reduce((s, sl) => s + (weights[sl[0].bin] ?? 1), 0); let r = Math.random() * tot;
      for (const sl of pool) { r -= weights[sl[0].bin] ?? 1; if (r <= 0) { out.push(look(sl)); break; } }
    }
    return out.map(it => it.id);
  }
  return { ITEMS, BINS, byId, build, pick };
};
})(typeof window !== 'undefined' ? window : globalThis);
