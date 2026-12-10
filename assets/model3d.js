/* Aviera 3D massing model (Three.js r128, loaded as a classic script before app.js).
   Built from the approved building plans and the Units Plan key plans:
   - Pandangan Hadapan (Tower B / Aviera Skye): grid AA–BJ = 69.4 m; the tall bar spans BA–BG (42.1 m) and rises to
     Level 57 + lower roof + upper roof + louvre crown; the bar behind it (east, to BJ) stops at Level 53A (roof = Level 55
     slab) — the Skye rooftop garden.
   - Pandangan Sisi Kanan/Kiri + Keratan A-A: grid 1–15 = 123.15 m N–S. Skye tall bar on grids 13–15 (22.8 m deep),
     Skye east bar on grids 12–14 (22.8 m); Tower A (Aviera Flex) on grids 1–3 (18.3 m); podium between them.
   - Pandangan Belakang + Keratan C-C (Tower A): grid AB–AL = 62.2 m; crown over AB–AF (west, 24.9 m), rooftop garden
     on the east roof; recess in the north face at the core (Units Plan key plan).
   - Levels: G, 1, 2, 3, 3A, 5 at 3.0 m; Level 5→6 4.5 m; Level 6→7 6.7 m; typical storey 3.35 m. Flex has LG1–LG3
     below G on the lower (north) side of the site. Floor numbers skip 14/24/34/44/54 (13A … 53A).
   Heights rounded; a schematic massing model, not the actual appearance.
   window.AviModel.mount(container, opts) → { select(i), destroy() } */
(function () {
  "use strict";
  if (!window.THREE) return;
  var T = window.THREE;

  // ---- levels (metres above G) ----
  var L6 = 19.5, L7 = 26.2, FL = 3.35, LG3 = -9;
  var SEQ = [];                                  // storey names from Level 7 upwards
  for (var n = 7; n <= 57; n++) SEQ.push(n % 10 === 4 ? (n - 1) + "A" : String(n));
  function lv(name) { var i = SEQ.indexOf(String(name)); return L7 + i * FL; }
  var SKYE_ROOF = lv(57) + 4.35, SKYE_TOW = SKYE_ROOF + 3.5 + 7.6;   // 198.1 / 209.2
  var SKYE_E_ROOF = lv(55);                                           // east bar roof = Level 55 slab (garden above 53A)
  var FLEX_ROOF = lv(35) + 4.35, FLEX_TOW = FLEX_ROOF + 5.5 + 5.3;   // 124.4 / 135.2

  // ---- plan (x: west → east, z: north (Flex) → south (Skye)); origin at site centre ----
  var X0 = -37;                                   // Skye grid AA
  var ZN = -61.6;                                 // grid 1
  function gz(m) { return ZN + m; }               // metres from grid 1
  var SKYE_W = { x: X0 + 5.9, z: gz(100.35), w: 42.1, d: 22.8 };    // BA–BG × grid 13–15
  var SKYE_E = { x: X0 + 32.0, z: gz(89.6), w: 38.0, d: 22.8 };     // to BJ × grid 12–14
  var FLEX = { x: X0 + 5.7, z: gz(0), w: 62.2, d: 18.3 };           // AB–AL × grid 1–3
  var FLEX_CROWN_W = 24.9;                                           // AB–AF
  var POD = { x: X0 + 4.5, z: gz(0) - 1, w: 67, d: 125.2 };

  // level zones used by the highlight slabs and labels
  var ZONES = {
    "3a": { y: 12, rect: [POD.x, gz(86), POD.w, POD.z + POD.d - gz(86)], anchor: [POD.x + POD.w, 12, gz(112)] },
    "6": { y: L6, rect: [POD.x, POD.z, POD.w, POD.d], anchor: [POD.x, L6, gz(55)] },
    "35": { y: FLEX_ROOF, rect: [FLEX.x + 31.1, FLEX.z, FLEX.w - 31.1, FLEX.d], anchor: [FLEX.x + 46, FLEX_ROOF + 2, FLEX.z + 9] },
    "53a": { y: SKYE_E_ROOF, rect: [SKYE_W.x + SKYE_W.w, SKYE_E.z, SKYE_E.x + SKYE_E.w - SKYE_W.x - SKYE_W.w, SKYE_E.d], anchor: [SKYE_E.x + SKYE_E.w - 10, SKYE_E_ROOF + 2, SKYE_E.z + 6] }
  };

  // ---------- procedural textures (one tile = one structural bay × one storey) ----------
  function canvasTex(w, h, draw, opts) {
    var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    if (opts && opts.nomip) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; }
    return t;
  }
  function glass(g, x, y, w, h, lit) {
    var gr = g.createLinearGradient(x, y, x + w * 0.3, y + h);
    gr.addColorStop(0, lit ? "#F1DDB4" : "#B9C7CF"); gr.addColorStop(0.5, lit ? "#C9A27A" : "#7E909C"); gr.addColorStop(1, lit ? "#8E6C52" : "#5D6D79");
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(x, y, w, h * 0.12);
  }
  // Skye long faces: two bays per tile — a balcony bay and a window bay, white fins, slab edge
  function skyeTex(wall) {
    return canvasTex(512, 140, function (g, W, H) {
      g.fillStyle = wall; g.fillRect(0, 0, W, H);
      glass(g, 22, 14, 214, 102); glass(g, 280, 14, 96, 102); glass(g, 400, 14, 92, 64);
      g.fillStyle = "rgba(247,244,238,.75)"; g.fillRect(22, 84, 214, 3); g.fillRect(22, 98, 214, 2);   // balcony rail
      g.fillStyle = "#EFEAE0"; g.fillRect(0, 118, W, 22);                                                  // slab edge / balcony
      g.fillStyle = "#F8F6F1"; g.fillRect(0, 0, 14, H); g.fillRect(250, 0, 14, H); g.fillRect(498, 0, 14, H); // fins
      g.fillStyle = "rgba(0,0,0,.10)"; g.fillRect(14, 0, 3, H); g.fillRect(264, 0, 3, H);
    });
  }
  // tower ends: cladding with the core slot and narrow windows
  function endTex(wall) {
    return canvasTex(256, 140, function (g, W, H) {
      g.fillStyle = wall; g.fillRect(0, 0, W, H);
      g.fillStyle = "#9EA3A6"; g.fillRect(104, 0, 48, H);
      glass(g, 30, 26, 40, 78); glass(g, 186, 26, 40, 78);
      g.fillStyle = "#EFEAE0"; g.fillRect(0, 124, W, 16);
      g.fillStyle = "#F8F6F1"; g.fillRect(0, 0, 10, H); g.fillRect(246, 0, 10, H);
    });
  }
  // Flex long faces: compact SOHO bays (3.1 m), two per tile
  function flexTex(wall) {
    return canvasTex(256, 140, function (g, W, H) {
      g.fillStyle = wall; g.fillRect(0, 0, W, H);
      glass(g, 14, 16, 92, 96); glass(g, 142, 16, 92, 96);
      g.fillStyle = "rgba(247,244,238,.7)"; g.fillRect(14, 86, 92, 3); g.fillRect(142, 86, 92, 3);
      g.fillStyle = "#EFEAE0"; g.fillRect(0, 120, W, 20);
      g.fillStyle = "#F8F6F1"; g.fillRect(0, 0, 8, H); g.fillRect(122, 0, 12, H); g.fillRect(248, 0, 8, H);
    });
  }
  function lobbyTex() {           // Level 6→7 (6.7 m): facilities glazing with warm interior light
    return canvasTex(256, 270, function (g, W, H) {
      g.fillStyle = "#EDE7DC"; g.fillRect(0, 0, W, H);
      glass(g, 10, 30, 236, 220, true);
      g.fillStyle = "#F8F6F1"; for (var x = 0; x <= W; x += 64) g.fillRect(x - 4, 0, 8, H);
      g.fillStyle = "#E6DFD2"; g.fillRect(0, 0, W, 26);
    });
  }
  function podiumTex() {          // car-park podium: vertical screen fins + slab lines
    return canvasTex(256, 120, function (g, W, H) {
      g.fillStyle = "#CFC6B6"; g.fillRect(0, 0, W, H);
      g.fillStyle = "#4D4A45"; g.fillRect(0, 22, W, 70);
      g.fillStyle = "#D9D1C2"; for (var x = 0; x < W; x += 16) g.fillRect(x, 22, 9, 70);
      g.fillStyle = "#EFEAE0"; g.fillRect(0, 100, W, 20);
    });
  }
  function louvreTex() {          // crown screens: horizontal slats, see-through gaps
    return canvasTex(128, 128, function (g, W, H) {
      g.fillStyle = "#BDB6A9"; g.fillRect(0, 0, W, H);
      g.fillStyle = "#F6F3EC"; for (var y = 0; y < H; y += 16) g.fillRect(0, y, W, 10);
      g.fillStyle = "#FBFAF6"; g.fillRect(0, 0, 8, H); g.fillRect(W - 8, 0, 8, H);
    });
  }
  function deckTex() {            // Level 6 landscaped deck (canvas x = east, y = south)
    var PX = 8;                   // px per metre
    return canvasTex(Math.round(POD.w * PX), Math.round(POD.d * PX), function (g, W, H) {
      function X(x) { return (x - POD.x) * PX; } function Z(z) { return (z - POD.z) * PX; }
      g.fillStyle = "#93A777"; g.fillRect(0, 0, W, H);
      // paving & courts
      g.fillStyle = "#E4DCCB"; g.fillRect(X(POD.x + 2), Z(gz(18.3) + 2), W - 4 * PX, 10 * PX);
      g.fillRect(X(-8), Z(gz(18.3)), 14 * PX, (gz(89.6) - gz(18.3)) * PX);
      // jogging trail around the deck
      g.strokeStyle = "#C98F6B"; g.lineWidth = 2.2 * PX; g.strokeRect(X(POD.x + 3), Z(gz(21)), (POD.w - 6) * PX, (gz(86) - gz(21)) * PX);
      // Oasis pool (≈40 m × 7.5 m) + deck, kids' pool, jacuzzi
      g.fillStyle = "#EFE8D8"; g.fillRect(X(-27), Z(gz(62)), 44 * PX, 13 * PX);
      var pg = g.createLinearGradient(X(-25), 0, X(15), 0); pg.addColorStop(0, "#7ED0DE"); pg.addColorStop(1, "#2D90B0");
      g.fillStyle = pg; g.fillRect(X(-25), Z(gz(64)), 40 * PX, 7.5 * PX);
      g.fillStyle = "#8AD8E6"; g.beginPath(); g.arc(X(22), Z(gz(67)), 4 * PX, 0, 7); g.fill();
      g.fillStyle = "#68C2D6"; g.beginPath(); g.arc(X(-21), Z(gz(76)), 2.4 * PX, 0, 7); g.fill();
      // sun loungers
      g.fillStyle = "#FBF8F2"; for (var i = 0; i < 9; i++) g.fillRect(X(-23 + i * 4.2), Z(gz(72)), 1.4 * PX, 3 * PX);
      // playground (rubber)
      g.fillStyle = "#D98C6A"; g.fillRect(X(18), Z(gz(40)), 12 * PX, 10 * PX);
      // urban farm beds
      g.fillStyle = "#6E5A3E"; for (var k = 0; k < 6; k++) g.fillRect(X(-28), Z(gz(30 + k * 3)), 9 * PX, 1.6 * PX);
    });
  }
  function gardenTex(w, d) {      // rooftop garden: lawn, decking, planters
    var PX = 8;
    return canvasTex(Math.round(w * PX), Math.round(d * PX), function (g, W, H) {
      g.fillStyle = "#D8CCB4"; g.fillRect(0, 0, W, H);
      g.fillStyle = "#8EA572"; g.fillRect(2 * PX, 2 * PX, W * 0.55, H - 4 * PX);
      g.fillStyle = "#B88E62"; g.fillRect(W * 0.62, 3 * PX, W * 0.33, H * 0.45);
      g.fillStyle = "#6E5A3E"; for (var k = 0; k < 4; k++) g.fillRect(W * 0.64, H * 0.58 + k * 2.2 * PX, W * 0.3, 1.2 * PX);
    });
  }

  // ---------- builders ----------
  var M = {};
  function std(color, rough) { return new T.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.7 : rough, metalness: 0.02 }); }
  function texMat(tex, rw, rh, offY) {
    var t = tex.clone(); t.needsUpdate = true; t.repeat.set(rw, rh); if (offY) t.offset.y = offY;
    return new T.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.06 });
  }
  // box with façade tiles sized in metres: [+x, -x, +y, -y, +z, -z]
  function facadeBox(b, y0, y1, longTex, endTexture, bayLong, bayEnd, storey) {
    var h = y1 - y0, rows = h / storey;
    var top = std(0xE6E0D4, 0.85);
    var mats = [texMat(endTexture, b.d / bayEnd, rows), texMat(endTexture, b.d / bayEnd, rows), top, top, texMat(longTex, b.w / bayLong, rows), texMat(longTex, b.w / bayLong, rows)];
    var m = new T.Mesh(new T.BoxGeometry(b.w, h, b.d), mats);
    m.position.set(b.x + b.w / 2, y0 + h / 2, b.z + b.d / 2); m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function addBox(parent, x, y, z, w, h, d, mat, noShadow) {
    var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x + w / 2, y + h / 2, z + d / 2); if (!noShadow) { m.castShadow = true; m.receiveShadow = true; }
    parent.add(m); return m;
  }
  // crown: louvre screens around a roof, the end screens open in the middle third (as on the side elevations)
  function crown(parent, b, y0, y1, louvre) {
    var h = y1 - y0, t = 0.5;
    function lm(len) { var tx = louvre.clone(); tx.needsUpdate = true; tx.repeat.set(len / 3, h / 3); return new T.MeshStandardMaterial({ map: tx, side: T.DoubleSide, roughness: 0.5 }); }
    addBox(parent, b.x, y0, b.z, b.w, h, t, lm(b.w));
    addBox(parent, b.x, y0, b.z + b.d - t, b.w, h, t, lm(b.w));
    var seg = b.d / 3;
    [[b.x, b.z], [b.x, b.z + 2 * seg], [b.x + b.w - t, b.z], [b.x + b.w - t, b.z + 2 * seg]].forEach(function (p) { addBox(parent, p[0], y0, p[1], t, h, seg, lm(seg)); });
    // roof plant box inside the screen
    addBox(parent, b.x + 4, y0, b.z + 4, b.w - 8, h * 0.45, b.d - 8, M.white);
    // white frame caps
    addBox(parent, b.x - 0.4, y1, b.z - 0.4, b.w + 0.8, 0.6, 0.9, M.white);
    addBox(parent, b.x - 0.4, y1, b.z + b.d - 0.5, b.w + 0.8, 0.6, 0.9, M.white);
  }
  // horizontal white bands and corner frames (the render's white grid of frames)
  function frames(parent, b, y0, y1, every) {
    for (var y = y0 + every * FL; y < y1 - 2; y += every * FL) addBox(parent, b.x - 0.35, y, b.z - 0.35, b.w + 0.7, 0.55, b.d + 0.7, M.white);
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (s) { addBox(parent, b.x + s[0] * b.w - 0.6, y0, b.z + s[1] * b.d - 0.6, 1.2, y1 - y0 + 0.6, 1.2, M.white); });
  }
  function trees(parent, spots) {
    var trunk = new T.InstancedMesh(new T.CylinderGeometry(0.18, 0.28, 2.2, 5), std(0x6B5640), spots.length);
    var crownG = new T.IcosahedronGeometry(1, 1);
    var leaf = new T.InstancedMesh(crownG, new T.MeshStandardMaterial({ color: 0x6E8E58, roughness: 0.95, flatShading: true }), spots.length);
    var o = new T.Object3D();
    spots.forEach(function (s, i) {
      var r = s[3] || 2.2;
      o.position.set(s[0], s[1] + 1.1, s[2]); o.scale.set(1, 1, 1); o.rotation.set(0, 0, 0); o.updateMatrix(); trunk.setMatrixAt(i, o.matrix);
      o.position.set(s[0], s[1] + 2.2 + r * 0.7, s[2]); o.scale.set(r, r * 0.85, r); o.rotation.set(0, i, 0); o.updateMatrix(); leaf.setMatrixAt(i, o.matrix);
    });
    trunk.castShadow = leaf.castShadow = true; parent.add(trunk); parent.add(leaf);
  }
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function buildScene(scene) {
    M.white = std(0xF7F4EE, 0.45);
    var louvre = louvreTex();
    var root = new T.Group(); scene.add(root);

    // ---- podium (LG3 on the north side, G on the south side) ----
    var pt = podiumTex();
    var podH = L6 - LG3;
    var pm = [texMat(pt, POD.d / 8, podH / 3), texMat(pt, POD.d / 8, podH / 3), std(0xE3DCCD), std(0xE3DCCD), texMat(pt, POD.w / 8, podH / 3), texMat(pt, POD.w / 8, podH / 3)];
    var pod = new T.Mesh(new T.BoxGeometry(POD.w, podH, POD.d), pm);
    pod.position.set(POD.x + POD.w / 2, LG3 + podH / 2, POD.z + POD.d / 2); pod.castShadow = pod.receiveShadow = true; root.add(pod);
    // south forecourt at G (Skye drop-off) and the sloping ground to the north
    addBox(root, POD.x - 6, LG3, gz(70), POD.w + 14, -LG3, POD.z + POD.d - gz(70) + 8, std(0xB9AE9C, 0.9));
    // L6 parapet + deck
    var deck = new T.Mesh(new T.PlaneGeometry(POD.w - 0.6, POD.d - 0.6), new T.MeshStandardMaterial({ map: deckTex(), roughness: 0.95 }));
    deck.rotation.x = -Math.PI / 2; deck.position.set(POD.x + POD.w / 2, L6 + 0.05, POD.z + POD.d / 2); deck.receiveShadow = true; root.add(deck);
    var glassRail = new T.MeshStandardMaterial({ color: 0xDDE8EC, transparent: true, opacity: 0.45, roughness: 0.1 });
    addBox(root, POD.x, L6, POD.z, POD.w, 1.1, 0.25, glassRail, true); addBox(root, POD.x, L6, POD.z + POD.d - 0.25, POD.w, 1.1, 0.25, glassRail, true);
    addBox(root, POD.x, L6, POD.z, 0.25, 1.1, POD.d, glassRail, true); addBox(root, POD.x + POD.w - 0.25, L6, POD.z, 0.25, 1.1, POD.d, glassRail, true);
    // multipurpose hall between the towers (pitched roof on Keratan A-A) + pavilion & cabanas
    var hall = { x: -8, z: gz(37), w: 24, d: 22 };
    addBox(root, hall.x, L6, hall.z, hall.w, 5.6, hall.d, std(0xF1ECE3, 0.5));
    var rg = new T.CylinderGeometry(0.01, 1, 1, 4, 1); rg.rotateY(Math.PI / 4);
    var roofM = new T.Mesh(rg, std(0xFBFAF6, 0.4)); roofM.scale.set((hall.w + 2) * 0.71, 4.2, (hall.d + 2) * 0.71);
    roofM.position.set(hall.x + hall.w / 2, L6 + 5.6 + 2.1, hall.z + hall.d / 2); roofM.castShadow = true; root.add(roofM);
    var pav = addBox(root, 8, L6, gz(73), 7, 3.2, 5, std(0xF4EFE6, 0.5)); pav.position.y += 0;
    var pr = new T.Mesh(rg, std(0xFBFAF6, 0.4)); pr.scale.set(6.4, 2.2, 4.8); pr.position.set(11.5, L6 + 4.3, gz(75.5)); pr.castShadow = true; root.add(pr);
    for (var c = 0; c < 4; c++) addBox(root, -26 + c * 6, L6, gz(54.5), 3, 2.6, 3, std(0xFBF8F2, 0.5));

    // ---- Aviera Skye (Tower B) ----
    var sWall = skyeTex("#E4D3B3"), sWall2 = skyeTex("#ECE0C9"), sEnd = endTex("#DCD9D2");
    // Level 6→7 facilities storey under both bars
    var lt = lobbyTex();
    [SKYE_W, SKYE_E].forEach(function (b) { root.add(facadeBox(b, L6, L7, lt, lt, 6.2, 6.2, L7 - L6)); });
    root.add(facadeBox(SKYE_W, L7, SKYE_ROOF, sWall, sEnd, 12.4, 6.2, FL));
    root.add(facadeBox(SKYE_E, L7, SKYE_E_ROOF, sWall2, sEnd, 12.4, 6.2, FL));
    frames(root, SKYE_W, L7, SKYE_ROOF, 8); frames(root, SKYE_E, L7, SKYE_E_ROOF, 8);
    crown(root, SKYE_W, SKYE_ROOF, SKYE_TOW, louvre);
    // east bar roof: rooftop garden with parapet glass, deck, trees, glamping tents
    var ge = { x: SKYE_W.x + SKYE_W.w, z: SKYE_E.z, w: SKYE_E.x + SKYE_E.w - SKYE_W.x - SKYE_W.w, d: SKYE_E.d };
    var gpl = new T.Mesh(new T.PlaneGeometry(ge.w, ge.d), new T.MeshStandardMaterial({ map: gardenTex(ge.w, ge.d), roughness: 0.95 }));
    gpl.rotation.x = -Math.PI / 2; gpl.position.set(ge.x + ge.w / 2, SKYE_E_ROOF + 0.06, ge.z + ge.d / 2); gpl.receiveShadow = true; root.add(gpl);
    addBox(root, SKYE_E.x, SKYE_E_ROOF, SKYE_E.z, SKYE_E.w, 1.2, 0.3, glassRail, true); addBox(root, SKYE_E.x + SKYE_E.w - 0.3, SKYE_E_ROOF, SKYE_E.z, 0.3, 1.2, SKYE_E.d, glassRail, true);
    addBox(root, SKYE_E.x, SKYE_E_ROOF, SKYE_E.z + SKYE_E.d - 0.3, SKYE_E.w, 1.2, 0.3, glassRail, true);

    // ---- Aviera Flex (Tower A) — north face recess at the core (AG–AF) ----
    var fWall = flexTex("#E0CCA8"), fEnd = endTex("#DAD6CE");
    root.add(facadeBox(FLEX, L6, L7, lt, lt, 6.2, 6.2, L7 - L6));
    var fWest = { x: FLEX.x, z: FLEX.z, w: 24.9, d: FLEX.d }, fCore = { x: FLEX.x + 24.9, z: FLEX.z + 7, w: 6.2, d: FLEX.d - 7 }, fEast = { x: FLEX.x + 31.1, z: FLEX.z, w: 31.1, d: FLEX.d };
    root.add(facadeBox(fWest, L7, FLEX_ROOF, fWall, fEnd, 6.2, 6.2, FL));
    root.add(facadeBox(fEast, L7, FLEX_ROOF, fWall, fEnd, 6.2, 6.2, FL));
    root.add(facadeBox(fCore, L7, FLEX_ROOF + 2, fEnd, fEnd, 6.2, 6.2, FL));
    frames(root, fWest, L7, FLEX_ROOF, 12); frames(root, fEast, L7, FLEX_ROOF, 12);
    crown(root, { x: FLEX.x, z: FLEX.z, w: FLEX_CROWN_W, d: FLEX.d }, FLEX_ROOF, FLEX_TOW, louvre);
    var gf = new T.Mesh(new T.PlaneGeometry(fEast.w, fEast.d), new T.MeshStandardMaterial({ map: gardenTex(fEast.w, fEast.d), roughness: 0.95 }));
    gf.rotation.x = -Math.PI / 2; gf.position.set(fEast.x + fEast.w / 2, FLEX_ROOF + 0.06, fEast.z + fEast.d / 2); gf.receiveShadow = true; root.add(gf);
    addBox(root, fEast.x, FLEX_ROOF, fEast.z, fEast.w, 1.2, 0.3, glassRail, true); addBox(root, fEast.x, FLEX_ROOF, fEast.z + fEast.d - 0.3, fEast.w, 1.2, 0.3, glassRail, true);
    addBox(root, fEast.x + fEast.w - 0.3, FLEX_ROOF, fEast.z, 0.3, 1.2, fEast.d, glassRail, true);

    // ---- planting: deck trees (perimeter + courtyard), rooftop gardens ----
    var R = rnd(7), spots = [];
    for (var i = 0; i < 26; i++) spots.push([POD.x + 2.5, L6, gz(22 + i * 2.5), 1.4 + R() * 0.8]);
    for (i = 0; i < 26; i++) spots.push([POD.x + POD.w - 2.5, L6, gz(22 + i * 2.5), 1.4 + R() * 0.8]);
    for (i = 0; i < 22; i++) spots.push([POD.x + 6 + R() * (POD.w - 12), L6, gz(22 + R() * 14), 1.6 + R() * 1.2]);
    for (i = 0; i < 16; i++) spots.push([POD.x + 6 + R() * 22, L6, gz(48 + R() * 8), 1.6 + R() * 1.2]);
    for (i = 0; i < 10; i++) spots.push([POD.x + 40 + R() * 22, L6, gz(44 + R() * 20), 1.5 + R()]);
    for (i = 0; i < 8; i++) spots.push([ge.x + 2 + R() * (ge.w * 0.5), SKYE_E_ROOF, ge.z + 2 + R() * (ge.d - 4), 1.2 + R() * 0.6]);
    for (i = 0; i < 9; i++) spots.push([fEast.x + 2 + R() * (fEast.w * 0.5), FLEX_ROOF, fEast.z + 2 + R() * (fEast.d - 4), 1.2 + R() * 0.6]);
    // street trees along the site edges
    for (i = 0; i < 12; i++) spots.push([POD.x - 4, 0, gz(70 + i * 4.5), 2.4 + R()]);
    for (i = 0; i < 14; i++) spots.push([POD.x + 2 + i * 4.8, 0, POD.z + POD.d + 4, 2.4 + R()]);
    trees(root, spots);
    // glamping tents on both rooftop gardens
    var tentG = new T.ConeGeometry(1.8, 2.6, 4); tentG.rotateY(Math.PI / 4);
    [[ge.x + ge.w * 0.78, SKYE_E_ROOF, ge.z + 5], [ge.x + ge.w * 0.9, SKYE_E_ROOF, ge.z + 5], [fEast.x + fEast.w * 0.8, FLEX_ROOF, fEast.z + 5]].forEach(function (p) {
      var tn = new T.Mesh(tentG, std(0xFBF6EA, 0.6)); tn.position.set(p[0], p[1] + 1.3, p[2]); tn.castShadow = true; root.add(tn);
    });
    return root;
  }

  function mount(host, opts) {
    opts = opts || {};
    var reduce = !!opts.reduce, levels = opts.levels || [], onPick = opts.onPick || function () {};
    var canvas = document.createElement("canvas"); canvas.className = "m3-cv"; host.appendChild(canvas);
    var labels = document.createElement("div"); labels.className = "m3-labels"; host.appendChild(labels);
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(28, 1, 5, 4000);
    cam.position.set(-430, 230, 650);   // south-west, the viewpoint of the developer's facade render

    scene.add(new T.HemisphereLight(0xFFF4E2, 0x6A2A22, 0.8));
    var sun = new T.DirectionalLight(0xFFE6BF, 1.3); sun.position.set(-240, 420, 300); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -160; sc.right = 160; sc.top = 240; sc.bottom = -160; sc.near = 50; sc.far = 1200; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.4;
    scene.add(sun);
    var fill = new T.DirectionalLight(0xF3D293, 0.4); fill.position.set(320, 140, -220); scene.add(fill);

    // ground: soft dark disc + shadow catcher (brand panel shows through) + gold rings
    var disc = new T.Mesh(new T.CircleGeometry(300, 96), new T.MeshBasicMaterial({ color: 0x2A0806, transparent: true, opacity: 0.35, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = LG3 - 0.05; scene.add(disc);
    var ground = new T.Mesh(new T.CircleGeometry(300, 96), new T.ShadowMaterial({ opacity: 0.38 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = LG3; ground.receiveShadow = true; scene.add(ground);
    [110, 175, 238, 295].forEach(function (r, i) {
      var ring = new T.Mesh(new T.RingGeometry(r - 0.5, r + 0.5, 128), new T.MeshBasicMaterial({ color: 0xF3D293, transparent: true, opacity: 0.35 - i * 0.06 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = LG3 + 0.05; scene.add(ring);
    });

    buildScene(scene);

    // level highlight slabs (toggled on select)
    var glowMat = function (o) { return new T.MeshBasicMaterial({ color: 0xF3D293, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending }); };
    var slabs = levels.map(function (L) {
      var Z = ZONES[L.zone], g = new T.Group(), r = Z.rect, grow = 1.2, th = 1.6;
      var geo = new T.BoxGeometry(r[2] + 2 * grow, th, r[3] + 2 * grow);
      var m = new T.Mesh(geo, glowMat(0.55)); m.position.set(r[0] + r[2] / 2, Z.y + th / 2, r[1] + r[3] / 2); g.add(m);
      var e = new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color: 0xFFF1D0 })); e.position.copy(m.position); g.add(e);
      g.visible = false; scene.add(g);
      var lab = document.createElement("button"); lab.type = "button"; lab.className = "m3-lab"; lab.textContent = L.tag;
      lab.addEventListener("click", function () { onPick(levels.indexOf(L)); });
      labels.appendChild(lab);
      return { g: g, lab: lab, anchor: new T.Vector3(Z.anchor[0], Z.anchor[1], Z.anchor[2]), y: Z.y };
    });

    var controls = new T.OrbitControls(cam, canvas);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
    controls.minDistance = 200; controls.maxDistance = 1000; controls.maxPolarAngle = Math.PI * 0.48; controls.minPolarAngle = Math.PI * 0.1;
    controls.target.set(0, 90, 0); controls.autoRotate = !reduce; controls.autoRotateSpeed = 0.55; controls.rotateSpeed = 0.7;
    var lastTouch = 0;
    controls.addEventListener("start", function () { controls.autoRotate = false; lastTouch = performance.now(); });
    controls.addEventListener("end", function () { lastTouch = performance.now(); });

    var sel = -1, tgtY = 90, tgtDist = null;
    function select(i) {
      sel = i;
      slabs.forEach(function (s, k) { s.g.visible = k === i; s.lab.classList.toggle("on", k === i); });
      if (i >= 0) { tgtY = 55 + Math.max(0, Math.min(1, slabs[i].y / SKYE_TOW)) * 80; tgtDist = 640; }
    }

    var W = 0, H = 0, raf = 0, visible = true, alive = true, tmp = new T.Vector3();
    function resize() {
      var w = host.clientWidth, h = host.clientHeight; if (!w || !h || (w === W && h === H)) return;
      W = w; H = h; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    }
    function loop(now) {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      resize();
      if (!reduce && !controls.autoRotate && now - lastTouch > 6000) controls.autoRotate = true;
      controls.target.y += (tgtY - controls.target.y) * 0.06;
      if (tgtDist) {
        var off = cam.position.clone().sub(controls.target), d = off.length();
        off.setLength(d + (tgtDist - d) * 0.05); cam.position.copy(controls.target).add(off);
        if (Math.abs(tgtDist - d) < 2) tgtDist = null;
      }
      controls.update();
      if (sel >= 0 && !reduce) { var o = 0.35 + 0.25 * Math.sin(now / 260); slabs[sel].g.children[0].material.opacity = o; }
      renderer.render(scene, cam);
      slabs.forEach(function (s) {
        tmp.copy(s.anchor).project(cam);
        var x = (tmp.x * 0.5 + 0.5) * W, y = (-tmp.y * 0.5 + 0.5) * H;
        s.lab.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
        s.lab.style.opacity = tmp.z < 1 ? "" : "0";
      });
    }
    var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.05 }) : null;
    if (io) io.observe(host);
    raf = requestAnimationFrame(loop);
    return {
      select: select,
      snapshot: function () { renderer.render(scene, cam); return canvas.toDataURL("image/png"); },   // PNG of the current view (transparent background)
      setAutoRotate: function (on) { controls.autoRotate = !!on; lastTouch = on ? -1e9 : 1e15; },
      resetView: function () { cam.position.set(-430, 230, 650); tgtY = 90; tgtDist = null; controls.target.set(0, 90, 0); select(-1); },
      destroy: function () { alive = false; cancelAnimationFrame(raf); if (io) io.disconnect(); controls.dispose(); renderer.dispose(); scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); }); }); }
    };
  }

  // The buildings alone (no lights, ground or highlight slabs), for export to .glb.
  // Instanced trees are expanded into plain meshes because the r128 glTF exporter has no instancing.
  function exportGroup() {
    var scene = new T.Scene(); buildScene(scene);
    var root = scene.children[0]; root.name = "Aviera @ Bangsar South (massing)";
    var inst = []; root.traverse(function (o) { if (o.isInstancedMesh) inst.push(o); });
    inst.forEach(function (im) {
      var m = new T.Matrix4();
      for (var i = 0; i < im.count; i++) {
        im.getMatrixAt(i, m);
        var c = new T.Mesh(im.geometry, im.material); c.matrix.copy(im.matrix).multiply(m); c.matrix.decompose(c.position, c.quaternion, c.scale);
        im.parent.add(c);
      }
      im.parent.remove(im);
    });
    return root;
  }

  window.AviModel = { mount: mount, lv: lv, ZONES: ZONES, exportGroup: exportGroup };
})();
