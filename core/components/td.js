/* TD: deterministic three.js scenes inside slides (window.TD). Needs assets/vendor/three.min.js loaded first (a classic
   <script> in the project's index.html, before the core block); without it TD.ok is false and slides should fall back.

   Why it is shaped like this:
   - One shared WebGL renderer per page. Every slide's DOM exists all the time, so a context per slide would mean dozens
     of live contexts; instead each 3D slide owns a plain 2D <canvas>, and its frame() renders the scene on the shared
     renderer and copies the pixels in (drawImage), synchronously, so the per-frame screenshot sees it with no async wait.
   - Everything is a function of time. Cameras, arrows and objects are set from ctx.local and beats on every frame; no
     clock, no state carried between frames, so any pool worker renders frame N the same (checked: same pixels after a
     seek back and in a fresh page, Metal via ANGLE on Apple silicon).
   - Text never goes into WebGL. Labels are HTML pinned to projected 3D points (TD.pin): crisp at 4K, readable by the
     probe (contrast, overlap, tiny text), animated on their words like any other element.
   - Requests are arrows on straight paths that draw themselves (house rule: never a dot easing along a curve). */
(function () {
  const T = window.THREE;
  const TD = { ok: !!T };
  window.TD = TD;
  if (!T) return;

  let R = null;
  // the one renderer: an offscreen canvas, transparent clear (over-the-face windows capture with alpha)
  function renderer() {
    if (R) return R;
    R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    R.setClearColor(0x000000, 0);
    R.outputColorSpace = T.SRGBColorSpace;
    R.toneMapping = T.ACESFilmicToneMapping;
    R.toneMappingExposure = 1;
    R.shadowMap.enabled = true;
    R.shadowMap.type = T.PCFSoftShadowMap;
    return R;
  }

  /* a view: the slide's own 2D canvas, w x h stage px, drawn at devicePixelRatio (2 at 4K) */
  TD.view = function (canvas, w, h) {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    return { canvas, ctx: canvas.getContext('2d'), w, h, dpr };
  };

  /* render scene through camera into the view: the shared renderer is resized only when the view size changes */
  TD.render = function (view, scene, camera) {
    const r = renderer();
    const size = r.getSize(new T.Vector2());
    if (r.getPixelRatio() !== view.dpr) r.setPixelRatio(view.dpr);
    if (size.x !== view.w || size.y !== view.h) r.setSize(view.w, view.h, false);
    camera.aspect = view.w / view.h;
    camera.updateProjectionMatrix();
    r.render(scene, camera);
    view.ctx.clearRect(0, 0, view.canvas.width, view.canvas.height);
    view.ctx.drawImage(r.domElement, 0, 0);
  };

  // ---------- time ----------
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  TD.clamp = clamp;
  TD.ease = { io: x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), out: x => 1 - Math.pow(1 - x, 3), lin: x => x };
  /* progress 0..1 of [a, a+d] at time t, eased */
  TD.at = (t, a, d = 0.6, e = TD.ease.io) => e(clamp((t - a) / d));

  /* camera on keyframes: keys [{t, pos:[x,y,z], look:[x,y,z], fov?}] sorted by t; between two keys it eases (io) over
     `move` seconds starting at the later key's t - move, so a move lands on its word. Pure in t. */
  TD.camera = function (cam, keys, t, move = 1.2) {
    // B = the latest key whose move has begun; A = the key before it (the move runs from A to B)
    let k = 0;
    while (k + 1 < keys.length && t >= keys[k + 1].t - move) k++;
    const B = keys[k], A = keys[Math.max(0, k - 1)];
    const u = k === 0 ? 1 : TD.at(t, B.t - move, move);
    const mix = (p, q) => p.map((v, i) => v + (q[i] - v) * u);
    const pos = mix(A.pos, B.pos), look = mix(A.look, B.look);
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.fov = (A.fov || 30) + ((B.fov || 30) - (A.fov || 30)) * u;
    cam.lookAt(look[0], look[1], look[2]);
    cam.updateMatrixWorld();
    return cam;
  };

  // ---------- labels ----------
  /* place an HTML element (absolutely positioned inside the view's parent) on a projected 3D point; hidden behind the
     camera. align: 'c' centre, 'b' bottom-centre (sits on top of the point) */
  TD.pin = function (el, p, camera, view, align = 'b') {
    const v = new T.Vector3(p[0], p[1], p[2]).project(camera);
    const x = (v.x + 1) / 2 * view.w, y = (1 - v.y) / 2 * view.h;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.style.transform = align === 'c' ? 'translate(-50%,-50%)' : 'translate(-50%,-100%)';
    el.style.visibility = v.z > 1 ? 'hidden' : '';
    return [x, y];
  };

  // ---------- arrows ----------
  /* a straight arrow from a to b: shaft + cone head; TD.draw(arrow, u) draws it from a to its tip at u (0..1), the head
     always at the tip. Greyed routes: pass a muted colour and u = 1. */
  TD.arrow = function (a, b, { color = 0xffffff, r = 0.035, head = 0.16, emissive = 0.35 } = {}) {
    const g = new T.Group();
    const mat = new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: emissive, roughness: 0.4 });
    const shaft = new T.Mesh(new T.CylinderGeometry(r, r, 1, 16), mat);
    const cone = new T.Mesh(new T.ConeGeometry(r * 3, head, 20), mat);
    g.add(shaft, cone);
    g.userData = { a: new T.Vector3(...a), b: new T.Vector3(...b), head, shaft, cone };
    TD.draw(g, 1);
    return g;
  };
  TD.draw = function (g, u) {
    const { a, b, head, shaft, cone } = g.userData;
    const dir = b.clone().sub(a), len = dir.length(), n = dir.clone().normalize();
    const tip = a.clone().addScaledVector(n, len * clamp(u));
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n);
    const sl = Math.max(0.0001, tip.distanceTo(a) - head);
    shaft.scale.set(1, sl, 1);
    shaft.position.copy(a).addScaledVector(n, sl / 2);
    shaft.quaternion.copy(q);
    cone.position.copy(tip).addScaledVector(n, -head / 2);
    cone.quaternion.copy(q);
    g.visible = u > 0.001;
    return g;
  };

  // ---------- building blocks ----------
  TD.mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: o.rough ?? 0.75, metalness: o.metal ?? 0, emissive: o.glow ?? 0x000000, emissiveIntensity: o.glowI ?? 1, transparent: o.opacity != null, opacity: o.opacity ?? 1 });
  /* a box from its min corner and size (x, y, z), shadows on */
  TD.box = function (pos, size, material) {
    const m = new T.Mesh(new T.BoxGeometry(size[0], size[1], size[2]), material);
    m.position.set(pos[0] + size[0] / 2, pos[1] + size[1] / 2, pos[2] + size[2] / 2);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  };
  /* crisp edges on a mesh (the blueprint look) */
  TD.edges = function (mesh, color, opacity = 1) {
    const l = new T.LineSegments(new T.EdgesGeometry(mesh.geometry, 20), new T.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
    mesh.add(l);
    return l;
  };
  /* studio light: hemisphere fill, a key with soft shadows, a rim from behind */
  TD.lights = function (scene, { key = 2.2, fill = 0.9, rim = 1.2, sky = 0xdfe8ff, ground = 0x1a1f2a } = {}) {
    scene.add(new T.HemisphereLight(sky, ground, fill));
    const k = new T.DirectionalLight(0xffffff, key);
    k.position.set(6, 10, 7); k.castShadow = true;
    k.shadow.mapSize.set(2048, 2048);
    Object.assign(k.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
    k.shadow.bias = -0.0005; k.shadow.radius = 4;
    const r = new T.DirectionalLight(0x9fc4ff, rim);
    r.position.set(-6, 5, -8);
    scene.add(k, r);
    return { key: k, rim: r };
  };
  /* a floor that only catches shadows (the slide's own ground shows through) */
  TD.shadowFloor = function (scene, size = 40, opacity = 0.35) {
    const f = new T.Mesh(new T.PlaneGeometry(size, size), new T.ShadowMaterial({ opacity }));
    f.rotation.x = -Math.PI / 2; f.receiveShadow = true;
    scene.add(f);
    return f;
  };
  TD.camera3 = (fov = 30) => new T.PerspectiveCamera(fov, 16 / 9, 0.1, 200);
})();
