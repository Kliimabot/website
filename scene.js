/* Kliimabot 3D building: Magnus's scene (Oct 2026), lifted unchanged from his canvas's initScene.
   Call with `this` bound to a context: { root, mx, sCur, state: { mode, step }, setState(o), raf, renderer }. */
window.kbInitScene = function (T, canvas) {
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  this.renderer = renderer;

  const scene = new T.Scene();
  scene.fog = new T.Fog(0x0A0F14, 90, 260);
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 500);

  const SUN = V(-26, 32, 36);
  scene.add(new T.HemisphereLight(0xBFD9FF, 0x1A140F, 0.6));
  const sun = new T.DirectionalLight(0xFFE0B5, 2.0);
  sun.position.copy(SUN);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 160;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  const rim = new T.DirectionalLight(0x7FB8FF, 0.45);
  rim.position.set(20, 12, -18);
  scene.add(rim);

  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8, metalness: 0 }, o || {}));
  let cur = scene;
  const add = (geo, mat, x, y, z, parent) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    (parent || cur).add(m);
    return m;
  };
  const B = (w, h, d) => new T.BoxGeometry(w, h, d);
  const tube = (pts, r, mat, seg) => {
    const c = new T.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])), false, 'centripetal', 0.1);
    const m = new T.Mesh(new T.TubeGeometry(c, seg || 40, r, 10, false), mat);
    m.castShadow = true;
    cur.add(m);
    return m;
  };
  const pipeSets = [];
  const pipe = (a, b, r, mat) => {
    let set = pipeSets.find((s) => s.mat === mat && s.parent === cur);
    if (!set) { set = { mat: mat, parent: cur, pos: [], nor: [], idx: [] }; pipeSets.push(set); }
    const dv = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    let geo = new T.CylinderGeometry(r, r, dv.length(), 10);
    if (!geo.attributes) geo = new T.CylinderBufferGeometry(r, r, dv.length(), 10);
    const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dv.normalize());
    const pa = geo.attributes.position.array, na = geo.attributes.normal.array, ia = geo.index.array;
    const off = set.pos.length / 3, v = V(0, 0, 0);
    for (let i = 0; i < pa.length; i += 3) {
      v.set(pa[i], pa[i + 1], pa[i + 2]).applyQuaternion(q);
      set.pos.push(v.x + (a[0] + b[0]) / 2, v.y + (a[1] + b[1]) / 2, v.z + (a[2] + b[2]) / 2);
      v.set(na[i], na[i + 1], na[i + 2]).applyQuaternion(q);
      set.nor.push(v.x, v.y, v.z);
    }
    for (let i = 0; i < ia.length; i++) set.idx.push(ia[i] + off);
    geo.dispose();
  };
  const buildPipes = () => {
    pipeSets.forEach((set) => {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(set.pos, 3));
      geo.setAttribute('normal', new T.Float32BufferAttribute(set.nor, 3));
      geo.setIndex(set.idx);
      const m = new T.Mesh(geo, set.mat);
      m.castShadow = true; m.receiveShadow = true;
      set.parent.add(m);
    });
    pipeSets.length = 0;
  };
  const route = (pts) => {
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const c = pts[i];
      [pts[i - 1], null, pts[i + 1]].forEach((q) => {
        if (!q) { out.push(c); return; }
        const len = Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]);
        const k = Math.min(0.25, len / 3) / len;
        out.push([c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k, c[2] + (q[2] - c[2]) * k]);
      });
    }
    out.push(pts[pts.length - 1]);
    return out;
  };

  const dotC = document.createElement('canvas');
  dotC.width = 64; dotC.height = 64;
  const dctx = dotC.getContext('2d');
  const grd = dctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.6)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  dctx.fillStyle = grd; dctx.fillRect(0, 0, 64, 64);
  const dotTex = new T.CanvasTexture(dotC);

  const ground = add(new T.CircleGeometry(90, 72), std(0x0F151A, { roughness: 1 }), 0, 0, 0);
  ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  const lawn = add(new T.CircleGeometry(19, 72), std(0x17221C, { roughness: 1 }), 0, 0.01, 0);
  lawn.rotation.x = -Math.PI / 2; lawn.castShadow = false;
  const treeMat = std(0x2C4636, { flatShading: true, roughness: 0.9 });
  const trunkMat = std(0x4A3A2E);
  [[-12, 7], [12.5, -7.5], [-11, -9.5], [13, 7.5], [-15, -1], [4, -13], [-4, 14.5]].forEach((p, i) => {
    const s = 0.9 + (i % 3) * 0.25;
    add(new T.CylinderGeometry(0.12, 0.16, 1.4 * s, 8), trunkMat, p[0], 0.7 * s, p[1]);
    const c = add(new T.IcosahedronGeometry(1.4 * s, 0), treeMat, p[0], 2.2 * s, p[1]);
    c.scale.y = 1.35;
  });

  const sunDisk = new T.Mesh(new T.SphereGeometry(2.6, 32, 16), new T.MeshBasicMaterial({ color: 0xFFE2A8, transparent: true, opacity: 0, fog: false }));
  sunDisk.position.copy(SUN.clone().normalize().multiplyScalar(95));
  scene.add(sunDisk);
  const sunGlow = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: 0xFFB347, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  sunGlow.scale.set(32, 32, 1);
  sunGlow.position.copy(sunDisk.position);
  scene.add(sunGlow);

  const cloudG = new T.Group();
  scene.add(cloudG);
  const cloudCore = new T.MeshStandardMaterial({ color: 0x0E2A1A, emissive: 0x3CC6B4, emissiveIntensity: 1.2, flatShading: true, transparent: true, opacity: 0 });
  cloudG.add(new T.Mesh(new T.IcosahedronGeometry(0.85, 1), cloudCore));
  const cloudWire = new T.MeshBasicMaterial({ color: 0x3CC6B4, wireframe: true, transparent: true, opacity: 0 });
  cloudG.add(new T.Mesh(new T.IcosahedronGeometry(1.45, 1), cloudWire));
  const cloudRing = new T.Mesh(new T.TorusGeometry(2.0, 0.025, 8, 96), new T.MeshBasicMaterial({ color: 0x3CC6B4, transparent: true, opacity: 0 }));
  cloudRing.rotation.x = 1.2;
  cloudG.add(cloudRing);

  const mkModel = () => { const g = new T.Group(); scene.add(g); return { g: g, walls: [], streams: [], hl: [], rings: [], LB: [], K: [], lights: [], s: 0, roofLift: 0 }; };
  const mkWall = (model, geo, x, y, z, n, wins) => {
    const wm = std(0xF2EFE9, { roughness: 0.85, transparent: true, opacity: 1 });
    const mesh = add(geo, wm, x, y, z);
    const mats = [wm];
    (wins || []).forEach((w) => {
      const gm = new T.MeshStandardMaterial({ color: w.dark ? 0x2A231E : 0x1E2B34, roughness: w.dark ? 0.6 : 0.08, metalness: w.dark ? 0 : 0.4, emissive: w.dark ? 0x000000 : 0xFFB870, emissiveIntensity: w.dark ? 0 : 0.28, transparent: true, opacity: 1 });
      add(B(w.s[0], w.s[1], w.s[2]), gm, w.p[0], w.p[1], w.p[2], mesh);
      mats.push(gm);
    });
    model.walls.push({ mesh: mesh, n: n, mats: mats, k: 1 });
    return mesh;
  };
  const stream = (model, pts, n, size, color, key, speed) => {
    const curve = new T.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])), false, 'centripetal');
    const arr = new Float32Array(n * 3);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(arr, 3));
    const mat = new T.PointsMaterial({ color: color, size: size, map: dotTex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true });
    const p = new T.Points(geo, mat);
    p.frustumCulled = false;
    model.g.add(p);
    const offs = [];
    for (let i = 0; i < n; i++) offs.push(i / n + Math.random() * 0.02);
    model.streams.push({ curve: curve, arr: arr, geo: geo, mat: mat, pts: p, offs: offs, key: key, speed: speed, n: n });
  };
  const ring = (model, pos, color, key, sc2) => {
    const rm = new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending });
    const r = new T.Mesh(new T.RingGeometry(0.13, 0.17, 40), rm);
    r.position.set(pos[0], pos[1], pos[2]);
    model.g.add(r);
    model.rings.push({ ring: r, mat: rm, ph: Math.random(), key: key, sc: sc2 || 1 });
  };

  const base = { az: 34, el: 18, r: 34, tx: 0, ty: 3, tz: 0, roof: 0, cut: 0, links: 0, cloud: 0, sun: 0, shaft: 0, cool: 0, vent: 0, pvflow: 0, heat: 0, boil: 0, hp: 0, sens: 0, edge: 0, pv: 0, lab: 0, leak: 0, alarm: 0, sx: 1 };
  const kf = (o) => Object.assign({}, base, o);

  /* ---------------- ERAMAJA ---------------- */
  const house = mkModel();
  cur = house.g;
  house.cloudPos = V(7, 13, -5);
  add(B(6.5, 0.14, 2.6), std(0x8A8279, { roughness: 0.9 }), 1.2, 0.07, 4.9);
  add(B(1.4, 0.1, 6), std(0x6E6861, { roughness: 0.9 }), 2.6, 0.05, 9);
  add(B(10.7, 0.3, 7.7), std(0xCBC6BE, { roughness: 0.9 }), 0, 0.15, 0);
  add(B(9.6, 0.04, 6.4), std(0x9C7B5B, { roughness: 0.7 }), 0, 0.32, 0);
  add(B(10, 0.25, 6.5), std(0xDAD6CF, { roughness: 0.9 }), 0, 3.125, 0);
  add(B(9.6, 0.04, 6.3), std(0xA88663, { roughness: 0.7 }), 0, 3.27, 0);
  const partMat = std(0xE7E3DC, { roughness: 0.9 });
  add(B(0.14, 2.7, 4.4), partMat, 0, 1.65, -1.3);
  add(B(0.14, 2.9, 4.4), partMat, 0, 4.75, -1.3);
  add(B(0.14, 2.7, 2.6), partMat, -3.2, 1.65, 1.9);
  add(B(2.4, 0.65, 0.95), std(0x56606C, { roughness: 0.9 }), 2.6, 0.65, -2.4);
  add(B(1.9, 0.92, 0.8), std(0xEDEAE5, { roughness: 0.4 }), -1.5, 0.8, -0.8);
  add(B(1.6, 0.05, 0.95), std(0x1E2226, { roughness: 0.3 }), 2.4, 0.9, 1.0);
  add(B(2.1, 0.5, 2.3), std(0xD9D3CA, { roughness: 0.9 }), 2.8, 3.55, -1.7);
  add(B(1.2, 0.5, 0.6), std(0x8C7A68), -2.0, 3.55, 1.6);

  const H = 5.9, WY = 0.3 + H / 2;
  mkWall(house, B(10.25, H, 0.25), 0, WY, 3.375, V(0, 0, 1), [
    { s: [5, 2.2, 0.08], p: [1.5, 1.35, 0.14] },
    { s: [3, 1.9, 0.08], p: [-2.5, -1.4, 0.14] },
    { s: [1.1, 2.3, 0.08], p: [3.4, -1.8, 0.14], dark: true },
    { s: [2.4, H, 0.06], p: [-3.9, 0, 0.13], dark: true }
  ]);
  mkWall(house, B(10.25, H, 0.25), 0, WY, -3.375, V(0, 0, -1), [
    { s: [1.6, 1.2, 0.08], p: [2.5, 1.4, -0.14] },
    { s: [1.6, 1.2, 0.08], p: [2.5, -1.4, -0.14] }
  ]);
  mkWall(house, B(0.25, H, 6.5), 4.875, WY, 0, V(1, 0, 0), [
    { s: [0.08, 1.6, 2.6], p: [0.14, 1.3, 0.4] },
    { s: [0.08, 1.6, 2.2], p: [0.14, -1.3, -1.2] }
  ]);
  mkWall(house, B(0.25, H, 6.5), -4.875, WY, 0, V(-1, 0, 0), [
    { s: [0.08, 1.4, 1.8], p: [-0.14, 1.3, 1.6] }
  ]);

  const roofG = new T.Group();
  house.g.add(roofG);
  const roofMat = std(0xE4E0D9, { roughness: 0.9, transparent: true, opacity: 1 });
  add(B(10.8, 0.3, 7.8), roofMat, 0, 6.35, 0, roofG);
  add(B(10.82, 0.08, 7.82), std(0x2A2E33), 0, 6.53, 0, roofG);
  const pvMat = new T.MeshStandardMaterial({ color: 0x14263D, roughness: 0.25, metalness: 0.6, emissive: 0x2E6FA8, emissiveIntensity: 0.05 });
  const frameMat = std(0xC9CDD2, { metalness: 0.6, roughness: 0.35 });
  [-3.6, -1.2, 1.2, 3.6].forEach((x) => [-2.2, 0.1, 2.4].forEach((z) => {
    const p = add(B(2.1, 0.05, 1.6), pvMat, x, 6.85, z, roofG);
    p.rotation.x = 0.3;
    const f = add(B(2.16, 0.03, 1.66), frameMat, x, 6.82, z, roofG);
    f.rotation.x = 0.3;
  }));

  const heatMat = new T.MeshStandardMaterial({ color: 0xFF9F0A, emissive: 0xFF9F0A, emissiveIntensity: 0.15, roughness: 0.4 });
  const serp = (x0, x1, z0, z1, y, n) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const z = z0 + (z1 - z0) * i / n;
      if (i % 2 === 0) { pts.push(V(x0, y, z)); pts.push(V(x1, y, z)); }
      else { pts.push(V(x1, y, z)); pts.push(V(x0, y, z)); }
    }
    return new T.CatmullRomCurve3(pts, false, 'centripetal');
  };
  [serp(-2.9, 4.4, -2.9, 2.9, 0.37, 14), serp(-4.4, 4.4, -2.8, 2.8, 3.32, 14)].forEach((c) => {
    cur.add(new T.Mesh(new T.TubeGeometry(c, 600, 0.035, 6, false), heatMat));
  });

  const hpG = new T.Group();
  hpG.position.set(6.3, 0, 0.6);
  house.g.add(hpG);
  add(B(1.4, 0.12, 2.2), std(0x77716B), 0, 0.06, 0, hpG);
  const hpMat = new T.MeshStandardMaterial({ color: 0x3C4248, roughness: 0.45, metalness: 0.35, emissive: 0xFF9F0A, emissiveIntensity: 0 });
  add(B(0.9, 1.3, 1.8), hpMat, 0, 0.77, 0, hpG);
  const fanFace = add(new T.CircleGeometry(0.5, 40), std(0x15191D), 0.46, 0.8, 0, hpG);
  fanFace.rotation.y = Math.PI / 2;
  const blades = new T.Group();
  blades.position.set(0.47, 0.8, 0);
  hpG.add(blades);
  for (let i = 0; i < 3; i++) {
    const b = add(B(0.02, 0.42, 0.1), std(0x8A9096, { metalness: 0.5 }), 0, 0.2, 0, blades);
    const piv = new T.Group(); piv.rotation.x = i * Math.PI * 2 / 3; piv.add(b); blades.add(piv);
  }
  const pipeMat = std(0xB87333, { metalness: 0.7, roughness: 0.35 });
  [0.35, 0.6].forEach((y) => tube([[5.85, y, 0.6 + y], [5.3, y, 0.6 + y], [4.6, y, 0.6 + y]], 0.05, pipeMat, 8));

  const boilMat = new T.MeshStandardMaterial({ color: 0xF4F4F4, roughness: 0.25, metalness: 0.1, emissive: 0xFF9F0A, emissiveIntensity: 0 });
  add(new T.CylinderGeometry(0.45, 0.45, 1.9, 40), boilMat, -4.05, 1.27, 2.4);
  add(new T.SphereGeometry(0.45, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), boilMat, -4.05, 2.22, 2.4);
  const invMat = new T.MeshStandardMaterial({ color: 0xE8E8E8, roughness: 0.4, emissive: 0xFFD60A, emissiveIntensity: 0 });
  add(B(0.12, 0.75, 0.55), invMat, -4.68, 1.75, -0.6);
  add(B(0.25, 1.1, 0.6), std(0x2A2F35, { metalness: 0.3 }), -4.6, 0.87, -1.6);
  add(B(0.1, 0.26, 0.42), std(0x1C2126, { metalness: 0.4, roughness: 0.4 }), -4.7, 1.5, 0.7);
  const edgeLed = new T.MeshStandardMaterial({ color: 0x3CC6B4, emissive: 0x3CC6B4, emissiveIntensity: 0.6 });
  add(B(0.02, 0.04, 0.32), edgeLed, -4.64, 1.58, 0.7);
  const edgeLight = new T.PointLight(0x3CC6B4, 0, 4);
  edgeLight.position.set(-4.3, 1.6, 0.7);
  scene.add(edgeLight);

  const ventMat = new T.MeshStandardMaterial({ color: 0xD8DCE0, roughness: 0.5, metalness: 0.2, emissive: 0x64D2FF, emissiveIntensity: 0 });
  add(B(1.5, 0.78, 0.7), ventMat, -3.7, 3.7, -2.75);
  const ductMat = std(0xB7BDC3, { metalness: 0.6, roughness: 0.35 });
  tube([[-3.4, 4.05, -2.75], [-3.4, 5.75, -2.75], [3.6, 5.75, -2.75]], 0.11, ductMat);
  tube([[-1.0, 5.75, -2.75], [-1.0, 5.75, 2.2]], 0.09, ductMat);
  tube([[-4.2, 3.9, -2.95], [-4.2, 5.0, -3.0], [-4.2, 5.0, -3.4]], 0.12, ductMat);
  tube([[-3.0, 3.9, -2.6], [-3.6, 5.0, -2.0], [-4.8, 5.0, -2.0]], 0.12, ductMat);
  const grilleMat = new T.MeshStandardMaterial({ color: 0x2B3036, roughness: 0.6, emissive: 0x64D2FF, emissiveIntensity: 0 });
  const grilleMat2 = new T.MeshStandardMaterial({ color: 0x2B3036, roughness: 0.6, emissive: 0xFF9F0A, emissiveIntensity: 0 });
  add(B(0.6, 0.6, 0.08), grilleMat, -4.2, 5.0, -3.56);
  add(B(0.08, 0.6, 0.6), grilleMat2, -5.06, 5.0, -2.0);

  const d = SUN.clone().normalize().multiplyScalar(-1);
  const FY = 3.31;
  const Wn = [V(-1, 3.5, 3.5), V(4, 3.5, 3.5), V(4, 5.7, 3.5), V(-1, 5.7, 3.5)];
  const Fl = Wn.map((w) => { const t = (FY - w.y) / d.y; return V(w.x + d.x * t, FY, w.z + d.z * t); });
  const shaftGeo = new T.BufferGeometry();
  const sv = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    [Wn[i], Wn[j], Fl[j], Wn[i], Fl[j], Fl[i]].forEach((p) => sv.push(p.x, p.y, p.z));
  }
  shaftGeo.setAttribute('position', new T.Float32BufferAttribute(sv, 3));
  const shaftMat = new T.MeshBasicMaterial({ color: 0xFFD27A, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending });
  cur.add(new T.Mesh(shaftGeo, shaftMat));
  const patchGeo = new T.BufferGeometry();
  const pv2 = [];
  [Fl[0], Fl[1], Fl[2], Fl[0], Fl[2], Fl[3]].forEach((p) => pv2.push(p.x, p.y + 0.01, p.z));
  patchGeo.setAttribute('position', new T.Float32BufferAttribute(pv2, 3));
  const patchMat = new T.MeshBasicMaterial({ color: 0xFF9F0A, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending });
  cur.add(new T.Mesh(patchGeo, patchMat));
  const roomLight = new T.PointLight(0xFFB347, 0, 7);
  roomLight.position.set(1.5, 4.4, 1.5);
  scene.add(roomLight);

  const sensMat = new T.MeshBasicMaterial({ color: 0x64D2FF, transparent: true, opacity: 0.4 });
  [[-1.5, 1.6, -3.18], [3.6, 1.6, -3.18], [-1.5, 4.6, -3.18], [-3.0, 4.6, 3.18], [4.66, 4.6, -1.5]].forEach((p) => {
    add(new T.SphereGeometry(0.09, 16, 12), sensMat, p[0], p[1], p[2]);
    ring(house, p, 0x64D2FF, 'sens', 1);
  });

  stream(house, [[-4.2, 6.2, -11], [-4.2, 5.4, -7], [-4.2, 5.0, -4.2], [-4.2, 5.0, -3.2], [-4.2, 4.2, -2.95], [-3.9, 3.8, -2.75]], 70, 0.32, 0x64D2FF, 'vent', 0.09);
  stream(house, [[-3.0, 3.9, -2.6], [-3.6, 5.0, -2.0], [-5.1, 5.0, -2.0], [-7.5, 5.5, -2.2], [-11, 7.2, -2.8]], 60, 0.32, 0xFF9F0A, 'vent', 0.09);
  stream(house, [[-3.4, 4.1, -2.75], [-3.4, 5.75, -2.75], [3.5, 5.75, -2.75]], 40, 0.2, 0x9FE3FF, 'vent', 0.12);
  stream(house, [[1.2, 6.9, 0.1], [-2.5, 6.8, -2.0], [-4.5, 6.6, -3.65], [-4.5, 2.0, -3.65], [-4.6, 1.8, -1.6], [-4.62, 1.75, -0.7]], 60, 0.26, 0xFFD60A, 'pvflow', 0.1);
  stream(house, [[-4.6, 1.75, -0.6], [-4.5, 1.2, 0.6], [-4.3, 1.4, 1.8], [-4.05, 1.4, 2.35]], 30, 0.24, 0xFF9F0A, 'boil', 0.16);
  const E1 = [-4.6, 1.55, 0.7];
  [[[6.2, 1.2, 0.6], [5.0, 1.3, 0.6], [2, 1.5, 0.7], E1],
   [[-3.7, 3.7, -2.4], [-4.2, 2.6, -1.0], E1],
   [[-4.6, 1.75, -0.6], [-4.6, 1.65, 0.1], E1],
   [[-4.05, 1.5, 2.4], [-4.4, 1.5, 1.4], E1],
   [[-1.5, 4.6, -3.1], [-3.2, 3.0, -1.0], E1]].forEach((pts) => stream(house, pts, 22, 0.16, 0x3CC6B4, 'links', 0.22));
  stream(house, [E1, [-4.5, 3.5, 0.6], [-4.3, 7.4, 0.2], [0, 11.5, -2.5], [7, 13, -5]], 50, 0.24, 0x3CC6B4, 'cloud', 0.12);

  house.hl = [
    { m: hpMat, k: 'hp', base: 0 }, { m: boilMat, k: 'boil', base: 0 }, { m: invMat, k: 'pvflow', base: 0 },
    { m: ventMat, k: 'vent', base: 0 }, { m: grilleMat, k: 'vent', base: 0 }, { m: grilleMat2, k: 'vent', base: 0 },
    { m: pvMat, k: 'pv', base: 0.05 }, { m: edgeLed, k: 'edge', base: 0.6 }
  ];
  house.LB = [
    ['hp', V(6.3, 1.9, 0.6), 'hp', false, true],
    ['heat', V(-1.5, 0.45, 2.0), 'heat', false, true],
    ['pv', V(0, 7.3, 0.1), 'pv', true, true],
    ['inv', V(-4.68, 2.3, -0.6), 'pvflow', false, true],
    ['boiler', V(-4.05, 2.85, 2.4), 'boil', false, true],
    ['vent', V(-3.7, 4.3, -2.75), 'vent', false, true],
    ['intake', V(-4.2, 5.9, -6.5), 'vent', false, false],
    ['exhaust', V(-7.6, 6.0, -2.2), 'vent', false, false],
    ['sun', V(1.0, 5.3, 2.6), 'shaft', false, false],
    ['cool', V(-2.6, 3.45, -0.6), 'cool', false, false],
    ['sens', V(-1.5, 4.95, -3.18), 'sens', false, true],
    ['edge', V(-4.7, 1.9, 0.7), 'edge', false, true],
    ['cloud', V(7, 15.2, -5), 'cloud', false, false]
  ];
  house.K = [
    kf({}),
    kf({ az: 62, el: 34, r: 31, ty: 2.8, roof: 1, cut: 1, links: 1, edge: 1, lab: 1, sx: -1 }),
    kf({ az: 112, el: 22, r: 24, tx: 1, ty: 1.6, roof: 1, cut: 1, heat: 1, hp: 1, sx: 1 }),
    kf({ az: 158, el: 40, r: 31, ty: 4.2, sun: 1, pvflow: 1, pv: 1, sx: -1 }),
    kf({ az: 222, el: 22, r: 27, tx: -2.5, ty: 4.4, tz: -2, cut: 1, vent: 1, sens: 0.6, sx: 1 }),
    kf({ az: 256, el: 18, r: 19, tx: -3.2, ty: 1.6, tz: 1, cut: 1, boil: 1, pvflow: 1, sx: -1 }),
    kf({ az: 288, el: 22, r: 22, tx: 0.6, ty: 4.2, tz: 0.8, cut: 1, sun: 0.6, shaft: 1, cool: 1, sens: 1, sx: 1 }),
    kf({ az: 394, el: 30, r: 44, ty: 5, cloud: 1, links: 1, edge: 1, sx: -1 })
  ];
  const warm = new T.Color(0xFF9F0A), cold = new T.Color(0x64D2FF), tmpC = new T.Color();
  house.lights = [edgeLight, roomLight];
  house.update = (P, time, dt) => {
    roofG.position.y = P.roof * 5.2;
    house.roofLift = roofG.position.y;
    roofMat.opacity = 1 - 0.2 * P.roof;
    heatMat.color.copy(tmpC.copy(warm).lerp(cold, P.cool));
    heatMat.emissive.copy(heatMat.color);
    heatMat.emissiveIntensity = 0.12 + 1.1 * Math.max(P.heat, P.cool) * (0.85 + 0.15 * Math.sin(time * 3));
    edgeLight.intensity = P.edge * 1.6;
    blades.rotation.x += dt * (2 + P.hp * 10);
    shaftMat.opacity = 0.16 * P.shaft;
    patchMat.opacity = 0.45 * P.shaft * (1 - 0.5 * P.cool);
    roomLight.intensity = 2.2 * P.shaft;
    sensMat.opacity = 0.35 + 0.65 * P.sens;
  };

  /* ---------------- KORTERMAJA ---------------- */
  const apt = mkModel();
  cur = apt.g;
  apt.cloudPos = V(12, 24, -8);
  const pave = std(0x6E6861, { roughness: 0.9 });
  add(B(2.4, 0.1, 7), pave, 0, 0.05, 7.6);
  add(B(16, 0.06, 5), std(0x252A2E, { roughness: 1 }), 0, 0.03, 13.6);
  const lineMat = std(0xD9D9D9, { roughness: 0.8 });
  for (let i = -3; i <= 4; i++) add(B(0.08, 0.07, 2.4), lineMat, i * 2 - 1, 0.04, 12.6);

  add(B(16.2, 0.3, 8.2), std(0xCBC6BE, { roughness: 0.9 }), 0, 0.15, 0);
  const slabMat = std(0xDAD6CF, { roughness: 0.9 });
  const woodMat = std(0xA88663, { roughness: 0.7 });
  const FLOORS = [2.4, 5.2, 8.0, 10.8];
  FLOORS.forEach((y) => { add(B(15.5, 0.25, 7.5), slabMat, 0, y, 0); add(B(15.2, 0.04, 7.2), woodMat, 0, y + 0.145, 0); });
  const aPart = std(0xE7E3DC, { roughness: 0.9 });
  [-1.3, 1.3].forEach((x) => add(B(0.14, 11.2, 7.5), aPart, x, 8.0, 0));
  [-4.6, 4.6].forEach((x) => add(B(0.12, 11.2, 7.5), aPart, x, 8.0, 0));
  add(B(0.14, 2.1, 7.5), aPart, 3, 1.35, 0);
  const furn = [[-6.3, -1.4], [-2.95, 1.2], [2.95, -1.2], [6.3, 1.4]];
  FLOORS.forEach((y, fi) => furn.forEach((f, j) => {
    if ((fi + j) % 2) add(B(1.6, 0.45, 0.7), std(fi % 2 ? 0x56606C : 0x8C7A68), f[0], y + 0.4, f[1]);
    else add(B(1.2, 0.7, 0.8), std(0xD9D3CA, { roughness: 0.6 }), f[0], y + 0.5, f[1]);
  }));
  for (let i = 0; i < 4; i++) {
    const st = add(B(1.0, 0.16, 3.4), std(0xBDB7AE), -0.55 + (i % 2) * 1.1, FLOORS[i] - 1.25, -1.4);
    st.rotation.x = 0.68 * (i % 2 ? -1 : 1);
  }

  const AY = 6.8;
  const fwin = [], bwin = [];
  [3.9, 6.7, 9.5, 12.3].forEach((yc) => [-6.3, -2.95, 2.95, 6.3].forEach((x) => {
    fwin.push({ s: [1.8, 1.5, 0.08], p: [x, yc - AY, 0.17] });
    bwin.push({ s: [1.8, 1.5, 0.08], p: [x, yc - AY, -0.17] });
  }));
  [5.3, 8.1, 10.9].forEach((y) => fwin.push({ s: [0.9, 1.1, 0.08], p: [0, y - AY, 0.17] }));
  [-6.3, -2.95, 6.3].forEach((x) => fwin.push({ s: [1.3, 0.5, 0.08], p: [x, 1.5 - AY, 0.17] }));
  [-6.3, -2.95].forEach((x) => bwin.push({ s: [1.3, 0.5, 0.08], p: [x, 1.5 - AY, -0.17] }));
  fwin.push({ s: [1.6, 2.2, 0.08], p: [0, 1.25 - AY, 0.17], dark: true });
  const rwin = [], lwin = [];
  [3.9, 6.7, 9.5, 12.3].forEach((yc) => { rwin.push({ s: [0.08, 1.5, 1.4], p: [0.17, yc - AY, 1.8] }); lwin.push({ s: [0.08, 1.5, 1.4], p: [-0.17, yc - AY, 1.8] }); });
  rwin.push({ s: [0.08, 0.5, 1.2], p: [0.17, 1.5 - AY, 1.8] });
  mkWall(apt, B(16.3, 13.6, 0.3), 0, AY, 4.0, V(0, 0, 1), fwin);
  mkWall(apt, B(16.3, 13.6, 0.3), 0, AY, -4.0, V(0, 0, -1), bwin);
  mkWall(apt, B(0.3, 13.6, 8.3), 8.0, AY, 0, V(1, 0, 0), rwin);
  mkWall(apt, B(0.3, 13.6, 8.3), -8.0, AY, 0, V(-1, 0, 0), lwin);
  add(B(2.8, 0.12, 1.3), slabMat, 0, 2.55, 4.75);

  const aRoofMat = std(0xE4E0D9, { roughness: 0.9, transparent: true, opacity: 1 });
  const aMembMat = std(0x2A2E33, { transparent: true, opacity: 1 });
  add(B(16.6, 0.35, 8.6), aRoofMat, 0, 13.775, 0);
  add(B(16.62, 0.06, 8.62), aMembMat, 0, 13.98, 0);
  const aPvMat = new T.MeshStandardMaterial({ color: 0x14263D, roughness: 0.25, metalness: 0.6, emissive: 0x2E6FA8, emissiveIntensity: 0.05 });
  [-2.2, 0, 2.2, 4.4, 6.6].forEach((x) => [-3.0, -1.5, 0, 1.5, 3.0].forEach((z) => {
    const p = add(B(2.0, 0.05, 1.0), aPvMat, x, 14.35, z);
    p.rotation.x = 0.35;
    const f = add(B(2.06, 0.03, 1.06), frameMat, x, 14.32, z);
    f.rotation.x = 0.35;
    add(B(0.06, 0.3, 0.06), frameMat, x, 14.15, z - 0.3);
  }));

  const aVentMat = new T.MeshStandardMaterial({ color: 0xD8DCE0, roughness: 0.5, metalness: 0.2, emissive: 0x64D2FF, emissiveIntensity: 0 });
  add(B(2.2, 1.0, 1.4), aVentMat, -5.6, 14.55, -1.8);
  add(B(2.2, 1.0, 1.4), aVentMat, -5.6, 14.55, 1.8);
  const aGrIn = new T.MeshStandardMaterial({ color: 0x2B3036, roughness: 0.6, emissive: 0x64D2FF, emissiveIntensity: 0 });
  const aGrOut = new T.MeshStandardMaterial({ color: 0x2B3036, roughness: 0.6, emissive: 0xFF9F0A, emissiveIntensity: 0 });
  add(B(0.06, 0.7, 1.0), aGrIn, -6.72, 14.55, -1.8);
  add(new T.CylinderGeometry(0.28, 0.28, 0.9, 24), aGrOut, -5.6, 15.5, 1.8);
  /* Ventilatsioon: kollektorid katusel, igasse ruumi oma 90 mm toru mööda fassaadi (sissepuhe roheline, väljatõmme oranž), sisse akna kõrvalt */
  const aSupDuct = new T.MeshStandardMaterial({ color: 0x3FAF6C, roughness: 0.45, metalness: 0.25, emissive: 0x3CC6B4, emissiveIntensity: 0 });
  const aExtDuct = new T.MeshStandardMaterial({ color: 0xE08A2B, roughness: 0.45, metalness: 0.25, emissive: 0xFF9F0A, emissiveIntensity: 0 });
  const ZF = -4.21, Y_GRN = 14.38, Y_ORG = 14.14, Z_GRN = -3.72, Z_ORG = -4.05, X_FEED = -3.55;
  const WINX = [-6.3, -2.95, 2.95, 6.3], WOFF = [1.15, 1.26, 1.37, 1.48];
  pipe([-5.6, Y_GRN, -2.4], [-5.6, Y_GRN, Z_GRN - 0.1], 0.1, aSupDuct);
  pipe([-6.3 - 1.315, Y_GRN, Z_GRN], [6.3 - 1.315, Y_GRN, Z_GRN], 0.1, aSupDuct);
  pipe([-4.6, Y_ORG, 1.8], [X_FEED + 0.11, Y_ORG, 1.8], 0.11, aExtDuct);
  pipe([X_FEED, Y_ORG, 1.91], [X_FEED, Y_ORG, Z_ORG - 0.11], 0.11, aExtDuct);
  pipe([-6.3 + 1.315, Y_ORG, Z_ORG], [6.3 + 1.315, Y_ORG, Z_ORG], 0.11, aExtDuct);
  WINX.forEach((xc) => [[-1, aSupDuct, Y_GRN, Z_GRN, 0.5], [1, aExtDuct, Y_ORG, Z_ORG, 0.3]].forEach((sp) => {
    add(B(0.56, sp[4], 0.3), sp[1], xc + sp[0] * 1.315, 14.01 + sp[4] / 2, sp[3]);
    FLOORS.forEach((y, f) => {
      const x = xc + sp[0] * WOFF[f];
      pipe([x, sp[2], sp[3]], [x, sp[2], ZF - 0.05], 0.05, sp[1]);
      pipe([x, y + 1.9, ZF], [x, sp[2] + 0.05, ZF], 0.05, sp[1]);
      pipe([x, y + 1.95, ZF], [x, y + 1.95, -3.5], 0.05, sp[1]);
    });
  }));

  const subMat = new T.MeshStandardMaterial({ color: 0xC9CDD2, roughness: 0.35, metalness: 0.6, emissive: 0xFF9F0A, emissiveIntensity: 0 });
  add(B(1.8, 0.12, 1.2), std(0x55595E), 6.2, 0.36, -2.6);
  for (let i = 0; i < 10; i++) add(B(0.04, 0.9, 0.5), subMat, 5.65 + i * 0.06, 0.95, -2.9);
  const pumpMat = std(0x2E6FD0, { metalness: 0.3, roughness: 0.4 });
  [6.6, 7.0].forEach((x) => { const pm = add(new T.CylinderGeometry(0.15, 0.15, 0.35, 20), pumpMat, x, 0.95, -2.3); pm.rotation.z = Math.PI / 2; });
  add(new T.CylinderGeometry(0.25, 0.25, 0.7, 24), std(0xC0392B, { roughness: 0.4 }), 7.4, 0.75, -3.4);
  add(B(0.5, 0.6, 0.12), std(0x3A3F45, { roughness: 0.5 }), 6.4, 1.6, -3.78);
  const dhMat = std(0x3A3F44, { roughness: 0.7 });
  tube([[6.6, 0.5, -10], [6.6, 0.5, -3.9], [6.3, 0.8, -3.0]], 0.08, dhMat, 12);
  tube([[6.95, 0.75, -10], [6.95, 0.75, -3.9], [6.6, 1.0, -3.0]], 0.08, dhMat, 12);
  /* Küttetorustik: pealevool punane, tagasivool sinine; püstikud radiaatorite kõrval */
  const supMat = new T.MeshStandardMaterial({ color: 0xD63A2F, metalness: 0.35, roughness: 0.4, emissive: 0xFF453A, emissiveIntensity: 0 });
  const retMat = new T.MeshStandardMaterial({ color: 0x2F6BDB, metalness: 0.35, roughness: 0.4, emissive: 0x0A84FF, emissiveIntensity: 0 });
  const RADX = [-6.3, -2.95, 2.95, 6.3];
  const Y_SUP = 2.06, Y_RET = 1.9, Z_SUP = 3.77, Z_RET = 3.61, X_SUP = 6.25, X_RET = 6.45;
  pipe([X_SUP, 1.0, -2.9], [X_SUP, Y_SUP + 0.045, -2.9], 0.045, supMat);
  pipe([X_RET, 1.0, -2.3], [X_RET, Y_RET + 0.045, -2.3], 0.045, retMat);
  pipe([X_SUP, Y_SUP, -Z_SUP - 0.045], [X_SUP, Y_SUP, Z_SUP + 0.045], 0.045, supMat);
  pipe([X_RET, Y_RET, -Z_RET - 0.045], [X_RET, Y_RET, Z_RET + 0.045], 0.045, retMat);
  const radMat = new T.MeshStandardMaterial({ color: 0xF2F2F2, roughness: 0.4, emissive: 0xFF9F0A, emissiveIntensity: 0 });
  [1, -1].forEach((sd) => {
    pipe([-7.145, Y_SUP, sd * Z_SUP], [7.145, Y_SUP, sd * Z_SUP], 0.045, supMat);
    pipe([-7.305, Y_RET, sd * Z_RET], [7.305, Y_RET, sd * Z_RET], 0.045, retMat);
    RADX.forEach((x) => {
      const o = x > 0 ? 1 : -1;
      pipe([x + o * 0.8, Y_SUP - 0.045, sd * Z_SUP], [x + o * 0.8, FLOORS[3] + 0.9, sd * Z_SUP], 0.04, supMat);
      pipe([x + o * 0.96, Y_RET - 0.045, sd * Z_RET], [x + o * 0.96, FLOORS[3] + 0.49, sd * Z_RET], 0.04, retMat);
      FLOORS.forEach((y) => {
        add(B(1.3, 0.55, 0.08), radMat, x, y + 0.65, sd * 3.62);
        pipe([x + o * 0.8, y + 0.855, sd * Z_SUP], [x + o * 0.65, y + 0.855, sd * 3.62], 0.03, supMat);
        pipe([x + o * 0.96, y + 0.445, sd * Z_RET], [x + o * 0.65, y + 0.445, sd * 3.62], 0.03, retMat);
      });
    });
  });

  const aBoilMat = new T.MeshStandardMaterial({ color: 0xF4F4F4, roughness: 0.25, metalness: 0.1, emissive: 0xFF9F0A, emissiveIntensity: 0 });
  add(new T.CylinderGeometry(0.45, 0.45, 1.9, 40), aBoilMat, 4.2, 1.25, 2.9);
  add(new T.SphereGeometry(0.45, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), aBoilMat, 4.2, 2.2, 2.9);
  add(new T.CylinderGeometry(0.55, 0.55, 2.0, 40), aBoilMat, 5.45, 1.3, 2.75);
  add(new T.SphereGeometry(0.55, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), aBoilMat, 5.45, 2.3, 2.75);
  const aInvMat = new T.MeshStandardMaterial({ color: 0xE8E8E8, roughness: 0.4, emissive: 0xFFD60A, emissiveIntensity: 0 });
  add(B(0.12, 0.75, 0.55), aInvMat, 7.78, 1.6, 0.8);
  add(B(0.1, 0.26, 0.42), std(0x1C2126, { metalness: 0.4, roughness: 0.4 }), 7.8, 1.45, -0.5);
  const aEdgeLed = new T.MeshStandardMaterial({ color: 0x3CC6B4, emissive: 0x3CC6B4, emissiveIntensity: 0.6 });
  add(B(0.02, 0.04, 0.32), aEdgeLed, 7.74, 1.53, -0.5);
  const aEdgeLight = new T.PointLight(0x3CC6B4, 0, 4);
  aEdgeLight.position.set(7.3, 1.5, -0.5);
  scene.add(aEdgeLight);
  tube([[8.35, 13.9, -4.35], [8.35, 1.8, -4.35]], 0.04, std(0x2A2E33), 4);

  const waterMat = std(0x3B6FB6, { metalness: 0.5, roughness: 0.4 });
  tube([[3.6, 0.4, -10], [3.6, 0.4, -3.9], [3.4, 0.5, -3.5], [2.6, 0.6, -3.5], [2.6, 13.2, -3.5]], 0.05, waterMat, 40);
  const meterMat = new T.MeshStandardMaterial({ color: 0x2B3036, roughness: 0.5, emissive: 0xFF453A, emissiveIntensity: 0 });
  add(B(0.25, 0.25, 0.18), meterMat, 3.3, 0.55, -3.5);
  ring(apt, [3.3, 0.6, -3.3], 0xFF453A, 'leak', 1.6);
  ring(apt, [-5.6, 15.3, -1.0], 0xFF9F0A, 'alarm', 3);

  stream(apt, [[6.6, 0.5, -10], [6.6, 0.5, -3.9], [6.3, 0.8, -3.0]], 30, 0.3, 0xFF9F0A, 'heat', 0.12);
  [1, -1].forEach((sd) => {
    stream(apt, route([[X_SUP, 1.0, -2.9], [X_SUP, Y_SUP, -2.9], [X_SUP, Y_SUP, sd * Z_SUP], [7.1, Y_SUP, sd * Z_SUP], [7.1, FLOORS[3] + 0.9, sd * Z_SUP]]), 56, 0.16, 0xFF453A, 'heat', 0.11);
    stream(apt, route([[7.26, FLOORS[3] + 0.49, sd * Z_RET], [7.26, Y_RET, sd * Z_RET], [X_RET, Y_RET, sd * Z_RET], [X_RET, Y_RET, -2.3], [X_RET, 1.0, -2.3]]), 56, 0.16, 0x409CFF, 'heat', 0.11);
  });
  stream(apt, [[-13, 16.4, -1.8], [-9.5, 15.2, -1.8], [-7.6, 14.6, -1.8], [-6.7, 14.55, -1.8]], 60, 0.42, 0x64D2FF, 'vent', 0.08);
  [[-6.3 - WOFF[2], 2], [-2.95 - WOFF[1], 1]].forEach((q) => stream(apt, route([[-5.6, Y_GRN, -2.4], [-5.6, Y_GRN, Z_GRN], [q[0], Y_GRN, Z_GRN], [q[0], Y_GRN, ZF], [q[0], FLOORS[q[1]] + 1.95, ZF], [q[0], FLOORS[q[1]] + 1.95, -3.3]]), 46, 0.22, 0x5CFF9D, 'vent', 0.1));
  [[-6.3 + WOFF[2], 2], [-2.95 + WOFF[1], 1]].forEach((q) => stream(apt, route([[q[0], FLOORS[q[1]] + 1.95, -3.3], [q[0], FLOORS[q[1]] + 1.95, ZF], [q[0], Y_ORG, ZF], [q[0], Y_ORG, Z_ORG], [X_FEED, Y_ORG, Z_ORG], [X_FEED, Y_ORG, 1.8], [-4.6, Y_ORG, 1.8]]), 56, 0.22, 0xFF9F0A, 'vent', 0.075));
  stream(apt, [[-5.6, 15.3, 1.8], [-5.7, 17.5, 2.5], [-6.8, 21, 3.8]], 36, 0.34, 0xFF9F0A, 'vent', 0.12);
  stream(apt, [[1.0, 14.4, 0], [5, 14.3, -2.5], [7.9, 14.0, -4.2], [8.35, 13.6, -4.35], [8.35, 2.0, -4.35], [8.2, 1.7, -3], [7.75, 1.6, 0.8]], 70, 0.3, 0xFFD60A, 'pvflow', 0.09);
  stream(apt, [[7.7, 1.6, 0.8], [6.7, 1.5, 1.6], [6.0, 1.4, 2.75]], 24, 0.26, 0xFF9F0A, 'boil', 0.16);
  stream(apt, [[7.7, 1.6, 0.8], [6.5, 1.8, 1.7], [5.0, 2.0, 2.0], [4.4, 1.5, 2.5]], 30, 0.26, 0xFF9F0A, 'boil', 0.14);
  stream(apt, [[3.6, 0.4, -10], [3.6, 0.4, -3.9], [3.4, 0.5, -3.5], [2.6, 0.6, -3.5], [2.6, 13.2, -3.5]], 60, 0.24, 0x64D2FF, 'leak', 0.14);
  const E2 = [7.7, 1.45, -0.5];
  [[[6.2, 1.2, -2.6], [7, 1.4, -1.4], E2],
   [[4.2, 1.6, 2.9], [6.4, 1.6, 1.2], E2],
   [[7.7, 1.6, 0.8], [7.7, 1.5, 0.1], E2],
   [[3.3, 0.7, -3.5], [5.5, 1.2, -2.0], E2],
   [[-5.4, 13.9, -3.3], [-5.4, 3.0, -3.1], [0, 2.2, -3.0], [5.5, 1.8, -1.8], E2]].forEach((pts) => stream(apt, pts, 26, 0.18, 0x3CC6B4, 'links', 0.2));
  stream(apt, [E2, [8.6, 1.8, -0.5], [8.8, 13, -1], [10, 20, -5], [12, 24, -8]], 60, 0.28, 0x3CC6B4, 'cloud', 0.1);

  buildPipes();

  apt.hl = [
    { m: subMat, k: 'heat', base: 0 }, { m: radMat, k: 'heat', base: 0 }, { m: supMat, k: 'heat', base: 0 }, { m: retMat, k: 'heat', base: 0 },
    { m: aSupDuct, k: 'vent', base: 0 }, { m: aExtDuct, k: 'vent', base: 0 },
    { m: aBoilMat, k: 'boil', base: 0 }, { m: aInvMat, k: 'pvflow', base: 0 },
    { m: aVentMat, k: 'vent', base: 0 }, { m: aGrIn, k: 'vent', base: 0 }, { m: aGrOut, k: 'vent', base: 0 },
    { m: aPvMat, k: 'pv', base: 0.05 }, { m: aEdgeLed, k: 'edge', base: 0.6 }, { m: meterMat, k: 'leak', base: 0 }
  ];
  apt.LB = [
    ['a_sub', V(6.2, 1.7, -2.6), 'heat', false, false],
    ['a_dh', V(6.75, 0.9, -8.5), 'heat', false, false],
    ['a_rad', V(-2.95, 9.0, 3.62), 'heat', false, false],
    ['a_pv', V(1.8, 15.0, 0), 'pv', false, true],
    ['a_inv', V(7.8, 2.2, 0.8), 'pvflow', false, false],
    ['a_boil', V(4.8, 3.0, 2.85), 'boil', false, true],
    ['a_ahu', V(-5.6, 15.4, 0), 'vent', false, true],
    ['a_in', V(-11.5, 16.4, -1.8), 'vent', false, false],
    ['a_out', V(-6.8, 20.8, 3.8), 'vent', false, false],
    ['a_meter', V(3.3, 1.0, -3.5), 'leak', false, false],
    ['a_leak', V(2.6, 8.5, -3.5), 'leak', false, false],
    ['a_edge', V(7.75, 1.9, -0.5), 'edge', false, true],
    ['a_cloud', V(12, 26.2, -8), 'cloud', false, false],
    ['a_alarm', V(-5.6, 16.8, -1.0), 'alarm', false, false]
  ];
  apt.K = [
    kf({ az: 28, el: 14, r: 60, ty: 7.5 }),
    kf({ az: 52, el: 30, r: 54, ty: 7, roof: 1, cut: 1, links: 1, edge: 1, lab: 1, sx: -1 }),
    kf({ az: 92, el: 14, r: 28, tx: 5, ty: 3.5, cut: 1, heat: 1, sx: 1 }),
    kf({ az: 150, el: 36, r: 50, ty: 11, sun: 1, pv: 1, pvflow: 1, sx: -1 }),
    kf({ az: 215, el: 26, r: 34, tx: -5, ty: 12, tz: -1, cut: 1, vent: 1, sx: 1 }),
    kf({ az: 420, el: 16, r: 22, tx: 5, ty: 1.8, tz: 1, cut: 1, boil: 1, pvflow: 1, sx: -1 }),
    kf({ az: 480, el: 20, r: 28, tx: 3.5, ty: 4.5, tz: -2, cut: 1, leak: 1, sx: 1 }),
    kf({ az: 560, el: 28, r: 72, ty: 11, cloud: 1, links: 1, edge: 1, alarm: 1, sx: -1 })
  ];
  apt.lights = [aEdgeLight];
  apt.update = (P) => {
    const o = 1 - 0.85 * P.roof;
    aRoofMat.opacity = o; aMembMat.opacity = o;
    aRoofMat.depthWrite = o > 0.6; aMembMat.depthWrite = o > 0.6;
    aEdgeLight.intensity = P.edge * 1.6;
  };

  /* ---------------- LOOP ---------------- */
  const models = [house, apt];
  const lbls = {};
  this.root.querySelectorAll('[data-label]').forEach((el) => { lbls[el.getAttribute('data-label')] = el; });
  const N = 8;
  const keys = Object.keys(base);
  const P = Object.assign({}, base);
  const CK = ['az', 'el', 'r', 'tx', 'ty', 'tz', 'sx'];
  let C = null;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const target = V(0, 0, 0), dirH = V(0, 0, 0), tmp = V(0, 0, 0), tv = V(0, 0, 0);
  const clock = new T.Clock();
  const scroller = this.root.querySelector('[data-scroller]');
  let cw = 0, ch = 0;

  const frame = () => {
    this.raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const rect = scroller.getBoundingClientRect();
    if (rect.bottom < -50) return;
    if (w !== cw || h !== ch) { cw = w; ch = h; renderer.setSize(w, h, false); camera.aspect = w / h; }

    const active = this.state.mode === 'house' ? house : apt;
    const total = Math.max(1, rect.height - h);
    const p = Math.min(1, Math.max(0, -rect.top / total));
    this.sCur += (p * (N - 1) - this.sCur) * Math.min(1, dt * 4);
    const s = this.sCur;
    const i0 = Math.min(N - 2, Math.floor(s));
    const e = smooth(0.18, 0.82, s - i0);
    const A = active.K[i0], Bk = active.K[i0 + 1];
    keys.forEach((k) => { P[k] = A[k] + (Bk[k] - A[k]) * e; });
    const step = Math.round(s);
    if (step !== this.state.step) this.setState({ step: step });

    if (!C) { C = {}; CK.forEach((k) => { C[k] = P[k]; }); }
    CK.forEach((k) => { C[k] += (P[k] - C[k]) * Math.min(1, dt * 4.5); });

    models.forEach((m) => {
      const tgt = m === active ? 1 : 0;
      m.s += (tgt - m.s) * Math.min(1, dt * (tgt ? 3.2 : 6));
      if (Math.abs(m.s - tgt) < 0.002) m.s = tgt;
      const ys = tgt ? 1 - Math.pow(1 - m.s, 3) : m.s;
      m.g.scale.set(1, Math.max(0.001, ys), 1);
      m.g.visible = m.s > 0.01;
      if (m !== active) m.lights.forEach((l) => { l.intensity = 0; });
    });

    const aspect = w / h;
    const mobile = aspect < 0.9;
    const rr = C.r * (mobile ? 1.7 : (aspect < 1.3 ? 1.2 : 1));
    const az = (C.az + this.mx * 4 + (s < 0.6 ? Math.sin(time * 0.25) * 5 : 0)) * Math.PI / 180;
    const el = C.el * Math.PI / 180;
    target.set(C.tx, C.ty, C.tz);
    camera.position.set(target.x + rr * Math.cos(el) * Math.sin(az), target.y + rr * Math.sin(el), target.z + rr * Math.cos(el) * Math.cos(az));
    camera.lookAt(target);
    const sx = mobile ? 0 : C.sx;
    camera.setViewOffset(w, h, -sx * w * 0.17, mobile ? h * 0.16 : 0, w, h);

    dirH.set(camera.position.x - target.x, 0, camera.position.z - target.z).normalize();
    active.walls.forEach((wl) => {
      const facing = wl.n.dot(dirH);
      const tk = facing > 0.5 ? 1 - P.cut * 0.94 : 1;
      wl.k += (tk - wl.k) * Math.min(1, dt * 6);
      wl.mats.forEach((m) => { m.opacity = wl.k; m.depthWrite = wl.k > 0.6; });
      wl.mesh.traverse((o) => { if (o.isMesh) o.castShadow = wl.k > 0.5; });
    });

    active.update(P, time, dt);
    active.hl.forEach((x) => { x.m.emissiveIntensity = x.base + P[x.k] * (0.7 + 0.2 * Math.sin(time * 2.5)); });

    sun.intensity = 1.6 + 1.2 * P.sun;
    sunDisk.material.opacity = P.sun;
    sunGlow.material.opacity = P.sun * 0.9;

    active.rings.forEach((rn) => {
      const f = (time * 0.6 + rn.ph) % 1;
      rn.ring.lookAt(camera.position);
      rn.ring.scale.setScalar(rn.sc * (1 + f * 3));
      rn.mat.opacity = P[rn.key] * (1 - f);
    });

    cloudG.position.lerp(active.cloudPos, Math.min(1, dt * 3));
    cloudG.rotation.y += dt * 0.4;
    cloudCore.opacity = P.cloud;
    cloudWire.opacity = P.cloud * 0.4;
    cloudRing.material.opacity = P.cloud * 0.6;
    cloudG.scale.setScalar(0.6 + 0.4 * P.cloud);

    active.streams.forEach((st) => {
      const v = P[st.key];
      st.mat.opacity = Math.min(1, v * 1.2);
      st.pts.visible = v > 0.02;
      if (!st.pts.visible) return;
      for (let i = 0; i < st.n; i++) {
        const t = (st.offs[i] + time * st.speed) % 1;
        st.curve.getPointAt(t, tmp);
        st.arr[i * 3] = tmp.x; st.arr[i * 3 + 1] = tmp.y; st.arr[i * 3 + 2] = tmp.z;
      }
      st.geo.attributes.position.needsUpdate = true;
    });

    renderer.render(scene, camera);

    models.forEach((m) => {
      const act = m === active && m.s > 0.92;
      m.LB.forEach((L) => {
        const el2 = lbls[L[0]];
        if (!el2) return;
        if (!act) { el2.style.opacity = '0'; return; }
        tv.copy(L[1]);
        if (L[3]) tv.y += m.roofLift;
        tv.project(camera);
        const vis = Math.max(P[L[2]], L[4] ? P.lab : 0);
        const on = tv.z < 1 && Math.abs(tv.x) < 1.1 && Math.abs(tv.y) < 1.1;
        const x = (tv.x * 0.5 + 0.5) * w, y = (-tv.y * 0.5 + 0.5) * h;
        el2.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (y - 18).toFixed(1) + 'px) translate(-50%,-100%)';
        el2.style.opacity = on ? Math.max(0, Math.min(1, (vis - 0.4) * 2.5)).toFixed(2) : '0';
      });
    });
  };
  frame();
};
