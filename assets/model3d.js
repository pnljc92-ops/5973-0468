/* Aviera 3D massing model (Three.js r128, loaded as a classic script before app.js).
   Massing from the approved building plans (Keratan A-A…D-D, Pandangan Hadapan/Belakang/Sisi) and the
   Units Plan key plans:
   - Site 123.15 m N–S (gridlines 1–15); Tower A (Aviera Flex) at the north end, 62.2 m × ≈18.3 m, Level 35,
     roof crown on one half; Tower B (Aviera Skye) at the south end, 69.4 m wide × ≈33.5 m deep in two staggered
     bars: the west 39.45 m rises to Level 57 + louvre crown, the east 29.95 m stops at Level 53A (sky garden roof).
   - Podium G, 1, 2, 3, 3A, 5 (car park, ≈3 m each), Level 6 facilities deck (6.7 m to Level 7),
     towers 3.3 m per storey. Heights are approximate — a schematic massing model.
   window.AviModel.mount(container, opts) → { select(i), destroy() } */
(function () {
  "use strict";
  if (!window.THREE) return;
  var T = window.THREE;

  var POD_H = 18, L7 = 24.7, FL = 3.3;
  function lvY(n) { return L7 + (n - 7) * FL; }           // n = storey index above L7 (53A ≈ index 54)
  // blocks: [x, z, w, d, topY, crownH]
  var SKYE = { blocks: [[-34.7, 38.2, 46.4, 23.3, lvY(57) + 3.3, 9], [-2.2, 28.0, 36.9, 22.6, lvY(54), 0]] };
  var FLEX = { blocks: [[-31.1, -61.5, 31.1, 18.3, lvY(35) + 3.3, 0], [0, -61.5, 31.1, 18.3, lvY(35) + 3.3, 9]] };
  function topOf(t) { return t.blocks[0][4]; }

  function facadeTex(opts) {
    var c = document.createElement("canvas"); c.width = 128; c.height = 136;
    var g = c.getContext("2d");
    g.fillStyle = opts.wall; g.fillRect(0, 0, 128, 136);
    for (var f = 0; f < 2; f++) {
      var y0 = f * 68;
      // glazing with a soft sky reflection
      var gr = g.createLinearGradient(0, y0, 0, y0 + 68); gr.addColorStop(0, "#9DB3C4"); gr.addColorStop(0.5, "#4E6273"); gr.addColorStop(1, "#33414E");
      g.fillStyle = gr; g.fillRect(14, y0 + 12, 46, 44); g.fillRect(70, y0 + 12, 44, 44);
      g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(14, y0 + 12, 46, 6); g.fillRect(70, y0 + 12, 44, 6);
      // balcony rail + slab edge
      g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(14, y0 + 46, 100, 2);
      g.fillStyle = opts.frame; g.fillRect(0, y0 + 62, 128, 6);
    }
    // vertical white fins at the bay edges (the render's white frames)
    g.fillStyle = opts.frame; g.fillRect(0, 0, 7, 136); g.fillRect(121, 0, 7, 136); g.fillRect(62, 0, 4, 136);
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    return t;
  }
  function louvreTex() {
    var c = document.createElement("canvas"); c.width = 64; c.height = 64;
    var g = c.getContext("2d"); g.fillStyle = "#F4F1EA"; g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#A9A194"; for (var y = 0; y < 64; y += 6) g.fillRect(0, y, 64, 2);
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; return t;
  }
  function deckTex() {
    var c = document.createElement("canvas"); c.width = 512; c.height = 512;
    var g = c.getContext("2d");
    g.fillStyle = "#C9C0A8"; g.fillRect(0, 0, 512, 512);
    // planting
    for (var i = 0; i < 520; i++) { var x = Math.random() * 512, y = Math.random() * 512, r = 4 + Math.random() * 9; g.fillStyle = ["#6F8F5A", "#5E7D4C", "#88A56B"][i % 3]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    // paths
    g.strokeStyle = "#E7DFCB"; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 250); g.bezierCurveTo(150, 200, 330, 320, 512, 260); g.stroke();
    // 40 m pool
    g.fillStyle = "#EDE6D6"; g.fillRect(140, 300, 236, 70);
    var pg = g.createLinearGradient(150, 308, 366, 362); pg.addColorStop(0, "#6FC3D6"); pg.addColorStop(1, "#2E8FAE");
    g.fillStyle = pg; g.fillRect(150, 308, 216, 54);
    // pavilion roof
    g.fillStyle = "#F2EFE8"; g.fillRect(60, 120, 90, 60);
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }

  function boxWithFacade(w, h, d, tex, floors) {
    function mat(width) { var t = tex.clone(); t.needsUpdate = true; t.repeat.set(width / 6.2, floors / 2); return new T.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.08 }); }
    var top = new T.MeshStandardMaterial({ color: 0xE9E4DA, roughness: 0.8 });
    var m = new T.Mesh(new T.BoxGeometry(w, h, d), [mat(d), mat(d), top, top, mat(w), mat(w)]);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  function buildTower(scene, t, tex) {
    var group = new T.Group(), white = new T.MeshStandardMaterial({ color: 0xF6F3EC, roughness: 0.5 });
    t.blocks.forEach(function (b) {
      var w = b[2], d = b[3], cx = b[0] + w / 2, cz = b[1] + d / 2, h = b[4] - POD_H, floors = Math.round(h / FL), crownH = b[5];
      var body = boxWithFacade(w, h, d, tex, floors); body.position.set(cx, POD_H + h / 2, cz); group.add(body);
      for (var k = 10; k < floors; k += 10) { var band = new T.Mesh(new T.BoxGeometry(w + 0.6, 0.7, d + 0.6), white); band.position.set(cx, POD_H + k * FL, cz); band.castShadow = true; group.add(band); }
      if (crownH) {
        var lt = louvreTex(); lt.repeat.set(w / 4, crownH / 2.5);
        var crown = new T.Mesh(new T.BoxGeometry(w, crownH, d), new T.MeshStandardMaterial({ map: lt, roughness: 0.6 }));
        crown.position.set(cx, POD_H + h + crownH / 2, cz); crown.castShadow = true; group.add(crown);
      }
      // white corner frames running the full height
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) { var f = new T.Mesh(new T.BoxGeometry(1.2, h + (crownH || 0), 1.2), white); f.position.set(cx + s[0] * w / 2, POD_H + (h + (crownH || 0)) / 2, cz + s[1] * d / 2); group.add(f); });
    });
    scene.add(group); return group;
  }

  function shapeOf(t, grow, y) {
    return t.blocks.filter(function (b) { return y === undefined || b[4] >= y - 0.5; }).map(function (b) { return [b[0] - grow, b[1] - grow, b[2] + 2 * grow, b[3] + 2 * grow]; });
  }

  function mount(host, opts) {
    opts = opts || {};
    var reduce = !!opts.reduce, levels = opts.levels || [], onPick = opts.onPick || function () {};
    var canvas = document.createElement("canvas"); canvas.className = "m3-cv"; host.appendChild(canvas);
    var labels = document.createElement("div"); labels.className = "m3-labels"; host.appendChild(labels);
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(30, 1, 5, 4000);
    cam.position.set(560, 300, 640);

    scene.add(new T.HemisphereLight(0xFFF2DC, 0x5A1A15, 0.75));
    var sun = new T.DirectionalLight(0xFFE3B8, 1.35); sun.position.set(-260, 420, 260); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -200; sc.right = 200; sc.top = 260; sc.bottom = -200; sc.near = 50; sc.far = 1200; sun.shadow.bias = -0.0005;
    scene.add(sun);
    var fill = new T.DirectionalLight(0xF3D293, 0.35); fill.position.set(300, 120, -200); scene.add(fill);

    // ground: brand-coloured disc with gold distance rings
    // ground: transparent shadow catcher over a soft dark disc, so the brand panel shows through
    var disc = new T.Mesh(new T.CircleGeometry(300, 96), new T.MeshBasicMaterial({ color: 0x2A0806, transparent: true, opacity: 0.35, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = -0.05; scene.add(disc);
    var ground = new T.Mesh(new T.CircleGeometry(300, 96), new T.ShadowMaterial({ opacity: 0.38 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    [100, 170, 235, 295].forEach(function (r, i) {
      var ring = new T.Mesh(new T.RingGeometry(r - 0.5, r + 0.5, 128), new T.MeshBasicMaterial({ color: 0xF3D293, transparent: true, opacity: 0.35 - i * 0.06 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; scene.add(ring);
    });
    // podium + landscaped deck
    var podW = 76, podD = 123.15;
    var podium = new T.Mesh(new T.BoxGeometry(podW, POD_H, podD), new T.MeshStandardMaterial({ color: 0xDCD4C6, roughness: 0.75 }));
    podium.position.set(0, POD_H / 2, 0); podium.castShadow = true; podium.receiveShadow = true; scene.add(podium);
    for (var p = 1; p < 6; p++) { var ln = new T.Mesh(new T.BoxGeometry(podW + 0.4, 0.35, podD + 0.4), new T.MeshStandardMaterial({ color: 0x8C8172 })); ln.position.y = p * 3; scene.add(ln); }
    // level 6 facilities pavilion between the towers (pitched roof, as on the sections)
    var pav = new T.Mesh(new T.BoxGeometry(30, 5.2, 16), new T.MeshStandardMaterial({ color: 0xF3EFE7, roughness: 0.5 })); pav.position.set(-8, POD_H + 2.6, -8); pav.castShadow = true; scene.add(pav);
    var roofG = new T.CylinderGeometry(0.01, 11, 4.5, 4, 1); roofG.rotateY(Math.PI / 4); var roof = new T.Mesh(roofG, new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.4 })); roof.scale.set(1.45, 1, 0.78); roof.position.set(-8, POD_H + 7.4, -8); roof.castShadow = true; scene.add(roof);
    var deck = new T.Mesh(new T.PlaneGeometry(podW - 1, podD - 1), new T.MeshStandardMaterial({ map: deckTex(), roughness: 0.9 }));
    deck.rotation.x = -Math.PI / 2; deck.position.y = POD_H + 0.06; deck.receiveShadow = true; scene.add(deck);

    var wallSkye = facadeTex({ wall: "#D7BF98", frame: "#F7F4EE" }), wallFlex = facadeTex({ wall: "#D9C6A6", frame: "#F7F4EE" });
    buildTower(scene, SKYE, wallSkye);
    buildTower(scene, FLEX, wallFlex);

    // level highlight slabs (built per level, toggled on select)
    var glowMat = function (o) { return new T.MeshBasicMaterial({ color: 0xF3D293, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending }); };
    var slabs = levels.map(function (L) {
      var g = new T.Group(), y = L.y;
      var tw = L.area === "flex" ? FLEX : SKYE;
      var rects = L.area === "podium" ? [[-podW / 2 - 1, -podD / 2 - 1, podW + 2, podD + 2]]
        : L.roof ? shapeOf({ blocks: tw.blocks.filter(function (k) { return Math.abs(k[4] - y) < 1; }) }, 1.2) // rooftop garden: only the roof it sits on
        : shapeOf(tw, 1.2, y);
      rects.forEach(function (r) {
        var m = new T.Mesh(new T.BoxGeometry(r[2], L.area === "podium" ? 1.2 : 3.2, r[3]), glowMat(0.55)); m.position.set(r[0] + r[2] / 2, y, r[1] + r[3] / 2); g.add(m);
        var e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(r[2], L.area === "podium" ? 1.2 : 3.2, r[3])), new T.LineBasicMaterial({ color: 0xFFF1D0 })); e.position.copy(m.position); g.add(e);
      });
      g.visible = false; scene.add(g);
      var lab = document.createElement("button"); lab.type = "button"; lab.className = "m3-lab"; lab.textContent = L.tag;
      lab.addEventListener("click", function () { onPick(levels.indexOf(L)); });
      labels.appendChild(lab);
      return { g: g, lab: lab, anchor: new T.Vector3(L.ax, y, L.az), y: y };
    });

    var controls = new T.OrbitControls(cam, canvas);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
    controls.minDistance = 260; controls.maxDistance = 1100; controls.maxPolarAngle = Math.PI * 0.47; controls.minPolarAngle = Math.PI * 0.12;
    controls.target.set(0, 90, 0); controls.autoRotate = !reduce; controls.autoRotateSpeed = 0.55; controls.rotateSpeed = 0.7;
    var lastTouch = 0;
    controls.addEventListener("start", function () { controls.autoRotate = false; lastTouch = performance.now(); });
    controls.addEventListener("end", function () { lastTouch = performance.now(); });

    var sel = -1, tgtY = 90, tgtDist = null, pulseT = 0;
    function select(i) {
      sel = i;
      slabs.forEach(function (s, k) { s.g.visible = k === i; s.lab.classList.toggle("on", k === i); });
      if (i >= 0) { tgtY = 60 + Math.max(0, Math.min(1, slabs[i].y / 180)) * 70; tgtDist = 680; }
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
      if (sel >= 0 && !reduce) { pulseT = now; var o = 0.35 + 0.25 * Math.sin(now / 260); slabs[sel].g.children.forEach(function (c) { if (c.material && c.material.opacity !== undefined && c.type === "Mesh") c.material.opacity = o; }); }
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
      destroy: function () { alive = false; cancelAnimationFrame(raf); if (io) io.disconnect(); controls.dispose(); renderer.dispose(); scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); }); }); }
    };
  }

  window.AviModel = { mount: mount, POD_H: POD_H, lvY: lvY, SKYE_TOP: topOf(SKYE) };
})();
