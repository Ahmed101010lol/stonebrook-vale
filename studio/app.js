/* Stonebrook Studio v1 - a small 3D editor for the browser.
   Built on three.js (bundled locally as three.min.js). */
(function () {
  'use strict';

  var T = window.THREE;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  if (!T) {
    $('#stage').innerHTML = '<div class="fatal">three.js did not load. Reload the page.</div>';
    return;
  }

  // ------------------------------------------------------------------ state
  var STORAGE_KEY = 'sbstudio.scene.v1';
  var CODE_KEY = 'sbstudio.code.v1';

  var state = {
    parts: [],
    selectedId: null,
    mode: 'select',          // select | move | rotate | scale
    snap: true,
    snapStep: 0.5,
    rotStep: Math.PI / 12,   // 15 degrees
    scaleStep: 0.1,
    nextId: 1,
    counters: {},
    anim: { duration: 4, time: 0, playing: false, keys: {} }
  };

  var frameFns = [];
  var undoStack = [];
  var undoLock = false;

  function byId(id) {
    for (var i = 0; i < state.parts.length; i++) if (state.parts[i].id === id) return state.parts[i];
    return null;
  }
  function byName(name) {
    for (var i = 0; i < state.parts.length; i++) if (state.parts[i].name === name) return state.parts[i];
    return null;
  }
  function byMesh(mesh) {
    for (var i = 0; i < state.parts.length; i++) if (state.parts[i].mesh === mesh) return state.parts[i];
    return null;
  }
  function selected() { return state.selectedId ? byId(state.selectedId) : null; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function snapTo(v, step) { return step > 0 ? Math.round(v / step) * step : v; }
  function deg(rad) { return rad * 180 / Math.PI; }
  function rad(d) { return d * Math.PI / 180; }

  // ------------------------------------------------------------------ renderer
  var canvas = $('#view');
  var renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    $('#stage').innerHTML = '<div class="fatal">This browser could not start WebGL, so the 3D view cannot run. Chrome on Android, or a desktop browser, works.</div>';
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  var scene = new T.Scene();
  scene.background = new T.Color(0x0b1512);
  scene.fog = new T.Fog(0x0b1512, 30, 78);

  var camera = new T.PerspectiveCamera(52, 1, 0.1, 400);
  var cam = { target: new T.Vector3(0, 1, 0), radius: 10, theta: 0.72, phi: 1.02 };

  var hemi = new T.HemisphereLight(0xbfe8ff, 0x183028, 1.1);
  scene.add(hemi);

  var keyLight = new T.DirectionalLight(0xfff2d5, 2.0);
  keyLight.position.set(9, 16, 8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 70;
  keyLight.shadow.camera.left = -18;
  keyLight.shadow.camera.right = 18;
  keyLight.shadow.camera.top = 18;
  keyLight.shadow.camera.bottom = -18;
  keyLight.shadow.bias = -0.0009;
  scene.add(keyLight);
  scene.add(keyLight.target);

  var rimLight = new T.DirectionalLight(0x5fd0ff, 0.6);
  rimLight.position.set(-11, 7, -10);
  scene.add(rimLight);

  var ground = new T.Mesh(
    new T.PlaneGeometry(240, 240),
    new T.MeshStandardMaterial({ color: 0x17261f, roughness: 1, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = 'ground';
  scene.add(ground);

  var grid = new T.GridHelper(60, 60, 0x5aa88b, 0x2d5749);
  grid.position.y = 0.004;
  grid.material.transparent = true;
  grid.material.opacity = 0.9;
  grid.material.depthWrite = false;
  scene.add(grid);

  // selection box
  var selBox = new T.Box3Helper(new T.Box3(), 0x6ef2c8);
  selBox.visible = false;
  selBox.material.depthTest = false;
  selBox.material.transparent = true;
  selBox.material.opacity = 0.9;
  selBox.renderOrder = 6;
  scene.add(selBox);

  // ------------------------------------------------------------------ geometry
  var geoCache = {};

  function wedgeGeometry() {
    var x0 = -0.5, x1 = 0.5, y0 = -0.5, y1 = 0.5, z0 = -0.5, z1 = 0.5;
    var v = [
      // bottom (y = y0), normal -Y
      x0, y0, z0, x1, y0, z0, x1, y0, z1,
      x0, y0, z0, x1, y0, z1, x0, y0, z1,
      // vertical back face (z = z1), normal +Z
      x0, y0, z1, x1, y0, z1, x1, y1, z1,
      x0, y0, z1, x1, y1, z1, x0, y1, z1,
      // sloped face from (z0,y0) to (z1,y1)
      x0, y0, z0, x0, y1, z1, x1, y1, z1,
      x0, y0, z0, x1, y1, z1, x1, y0, z0,
      // side x = x1, normal +X
      x1, y0, z0, x1, y1, z1, x1, y0, z1,
      // side x = x0, normal -X
      x0, y0, z0, x0, y0, z1, x0, y1, z1
    ];
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    return g;
  }

  function geometryFor(type) {
    if (geoCache[type]) return geoCache[type];
    var g;
    if (type === 'ball') g = new T.SphereGeometry(0.5, 30, 20);
    else if (type === 'cylinder') g = new T.CylinderGeometry(0.5, 0.5, 1, 30, 1);
    else if (type === 'wedge') g = wedgeGeometry();
    else g = new T.BoxGeometry(1, 1, 1);
    geoCache[type] = g;
    return g;
  }

  var MATERIALS = {
    plastic:  { label: 'Plastic', roughness: 0.55, metalness: 0.0 },
    smooth:   { label: 'Smooth plastic', roughness: 0.22, metalness: 0.0 },
    neon:     { label: 'Neon', roughness: 0.85, metalness: 0.0, emissive: 0.72 },
    metal:    { label: 'Metal', roughness: 0.26, metalness: 1.0 },
    glass:    { label: 'Glass', roughness: 0.08, metalness: 0.1, opacity: 0.4 },
    concrete: { label: 'Concrete', roughness: 1.0, metalness: 0.0 }
  };

  function makeMaterial(hex, matName) {
    var spec = MATERIALS[matName] || MATERIALS.plastic;
    var color = new T.Color(hex);
    var m = new T.MeshStandardMaterial({
      color: color,
      roughness: spec.roughness,
      metalness: spec.metalness
    });
    if (spec.emissive) {
      m.emissive = color.clone();
      m.emissiveIntensity = spec.emissive;
    }
    if (spec.opacity) {
      m.transparent = true;
      m.opacity = spec.opacity;
      m.depthWrite = false;
      m.side = T.DoubleSide;
    }
    return m;
  }

  function applyColor(rec, hex) {
    rec.color = hex;
    var c = new T.Color(hex);
    rec.mesh.material.color.copy(c);
    if (rec.mesh.material.emissive && MATERIALS[rec.material] && MATERIALS[rec.material].emissive) {
      rec.mesh.material.emissive.copy(c);
    }
    rec.mesh.material.needsUpdate = true;
  }

  function applyMaterial(rec, matName) {
    if (!MATERIALS[matName]) matName = 'plastic';
    rec.material = matName;
    var old = rec.mesh.material;
    rec.mesh.material = makeMaterial(rec.color, matName);
    if (old && old.dispose) old.dispose();
  }

  function uniqueName(type) {
    var base = { block: 'Block', ball: 'Ball', cylinder: 'Cylinder', wedge: 'Wedge' }[type] || 'Part';
    state.counters[base] = (state.counters[base] || 0) + 1;
    var n = state.counters[base];
    var name = base + n;
    while (byName(name)) { state.counters[base]++; n = state.counters[base]; name = base + n; }
    return name;
  }

  var DEFAULT_COLORS = ['#5fe0b8', '#ffcf5c', '#ff6b8a', '#7cb8ff', '#c79bff', '#ffa45c', '#9fe36b', '#f2f2f2'];

  function createPart(type, opts) {
    opts = opts || {};
    if (!geometryFor(type)) type = 'block';
    var mesh = new T.Mesh(geometryFor(type), makeMaterial(opts.color || DEFAULT_COLORS[state.parts.length % DEFAULT_COLORS.length], opts.material || 'plastic'));
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    var rec = {
      id: 'p' + (state.nextId++),
      name: opts.name || uniqueName(type),
      type: type,
      color: opts.color || '#5fe0b8',
      material: opts.material || 'plastic',
      mesh: mesh
    };
    rec.color = '#' + mesh.material.color.getHexString();
    mesh.userData.partId = rec.id;
    mesh.name = rec.name;

    if (opts.position) mesh.position.fromArray(opts.position);
    else mesh.position.set(0, 0.5, 0);
    if (opts.rotation) mesh.rotation.set(rad(opts.rotation[0]), rad(opts.rotation[1]), rad(opts.rotation[2]));
    var size = opts.size || opts.scale;
    if (size) mesh.scale.set(size[0], size[1], size[2]);

    scene.add(mesh);
    state.parts.push(rec);
    return rec;
  }

  function removePart(rec) {
    if (!rec) return;
    var i = state.parts.indexOf(rec);
    if (i >= 0) state.parts.splice(i, 1);
    scene.remove(rec.mesh);
    if (rec.mesh.material && rec.mesh.material.dispose) rec.mesh.material.dispose();
    delete state.anim.keys[rec.id];
    if (state.selectedId === rec.id) selectPart(null);
  }

  function duplicatePart(rec) {
    if (!rec) return null;
    var copy = createPart(rec.type, {
      color: rec.color,
      material: rec.material,
      position: [rec.mesh.position.x + 1, rec.mesh.position.y, rec.mesh.position.z + 1],
      rotation: [deg(rec.mesh.rotation.x), deg(rec.mesh.rotation.y), deg(rec.mesh.rotation.z)],
      size: [rec.mesh.scale.x, rec.mesh.scale.y, rec.mesh.scale.z]
    });
    copy.name = uniqueName(rec.type);
    copy.mesh.name = copy.name;
    return copy;
  }

  // ------------------------------------------------------------------ serialise
  function serialize() {
    return {
      app: 'stonebrook-studio',
      version: 1,
      savedAt: new Date().toISOString(),
      nextId: state.nextId,
      counters: state.counters,
      parts: state.parts.map(function (r) {
        return {
          id: r.id,
          name: r.name,
          type: r.type,
          color: r.color,
          material: r.material,
          position: [r.mesh.position.x, r.mesh.position.y, r.mesh.position.z],
          rotation: [deg(r.mesh.rotation.x), deg(r.mesh.rotation.y), deg(r.mesh.rotation.z)],
          scale: [r.mesh.scale.x, r.mesh.scale.y, r.mesh.scale.z],
          visible: r.mesh.visible
        };
      }),
      anim: { duration: state.anim.duration, keys: state.anim.keys }
    };
  }

  function loadData(data, opts) {
    opts = opts || {};
    if (!data || !Array.isArray(data.parts)) throw new Error('That file is not a Studio scene.');
    undoLock = !!opts.silent;
    state.parts.slice().forEach(function (r) { removePart(r); });
    state.parts = [];
    state.anim.keys = {};
    state.anim.time = 0;
    state.anim.playing = false;
    state.nextId = 1;
    state.counters = data.counters || {};
    selectPart(null);

    data.parts.forEach(function (p) {
      var rec = createPart(p.type, {
        name: p.name,
        color: p.color,
        material: p.material,
        position: p.position,
        rotation: p.rotation,
        size: p.scale
      });
      rec.id = p.id || rec.id;
      rec.mesh.userData.partId = rec.id;
      rec.mesh.visible = p.visible !== false;
      var num = parseInt(String(rec.id).replace(/[^0-9]/g, ''), 10);
      if (num >= state.nextId) state.nextId = num + 1;
    });

    if (data.anim && typeof data.anim === 'object') {
      state.anim.duration = data.anim.duration || 4;
      state.anim.keys = data.anim.keys || {};
    }
    undoLock = false;
    refreshSceneUI();
    refreshAnimUI();
    markDirty(opts.noSave);
  }

  // ------------------------------------------------------------------ camera
  function updateCamera() {
    var sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
    camera.position.set(
      cam.target.x + cam.radius * sp * Math.sin(cam.theta),
      cam.target.y + cam.radius * cp,
      cam.target.z + cam.radius * sp * Math.cos(cam.theta)
    );
    camera.lookAt(cam.target);
  }

  function resize() {
    var w = canvas.clientWidth || 1;
    var h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);

  function panBy(dx, dy, radius) {
    camera.updateMatrixWorld();
    var right = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    var up = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    var scale = radius * 0.0019;
    cam.target.addScaledVector(right, -dx * scale);
    cam.target.addScaledVector(up, dy * scale);
    if (cam.target.y < 0) cam.target.y = 0;
  }

  function focusSelection() {
    var rec = selected();
    if (!rec) return;
    cam.target.copy(rec.mesh.position);
    cam.radius = clamp(cam.radius, 4, 22);
    updateCamera();
  }

  // ------------------------------------------------------------------ gizmo
  var gizmo = new T.Group();
  gizmo.visible = false;
  scene.add(gizmo);

  var AXES = {
    x: { v: new T.Vector3(1, 0, 0), color: 0xff5f6d },
    y: { v: new T.Vector3(0, 1, 0), color: 0x7dff9b },
    z: { v: new T.Vector3(0, 0, 1), color: 0x5bb8ff }
  };
  var Y_UP = new T.Vector3(0, 1, 0);

  function gizmoMat(hex) {
    return new T.MeshBasicMaterial({ color: hex, depthTest: false, transparent: true, opacity: 0.96 });
  }
  function pickMat() {
    return new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false });
  }

  function clearGizmo() {
    for (var i = gizmo.children.length - 1; i >= 0; i--) {
      var c = gizmo.children[i];
      gizmo.remove(c);
      if (c.geometry) c.geometry.dispose();
      if (c.material) c.material.dispose();
    }
  }

  function addGizmoMesh(geo, mat, axisKey, kind, position, quaternion) {
    var m = new T.Mesh(geo, mat);
    if (position) m.position.copy(position);
    if (quaternion) m.quaternion.copy(quaternion);
    m.userData.giz = { axis: axisKey, kind: kind };
    m.renderOrder = 20;
    m.frustumCulled = false;
    gizmo.add(m);
    return m;
  }

  function buildGizmo() {
    clearGizmo();
    if (state.mode === 'select') return;
    Object.keys(AXES).forEach(function (key) {
      var axis = AXES[key].v;
      var color = AXES[key].color;
      var q = new T.Quaternion().setFromUnitVectors(Y_UP, axis);
      var kind = state.mode;

      if (kind === 'move') {
        addGizmoMesh(new T.CylinderGeometry(0.022, 0.022, 0.82, 10), gizmoMat(color), key, kind, axis.clone().multiplyScalar(0.41), q);
        addGizmoMesh(new T.ConeGeometry(0.075, 0.22, 14), gizmoMat(color), key, kind, axis.clone().multiplyScalar(0.95), q);
        addGizmoMesh(new T.CylinderGeometry(0.14, 0.14, 1.05, 8), pickMat(), key, kind, axis.clone().multiplyScalar(0.52), q);
      } else if (kind === 'rotate') {
        var ring = new T.TorusGeometry(0.86, 0.016, 8, 64);
        var pick = new T.TorusGeometry(0.86, 0.13, 6, 24);
        var rq = new T.Quaternion();
        if (key === 'x') rq.setFromAxisAngle(Y_UP, Math.PI / 2);
        else if (key === 'y') rq.setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2);
        addGizmoMesh(ring, gizmoMat(color), key, kind, null, rq);
        addGizmoMesh(pick, pickMat(), key, kind, null, rq);
      } else if (kind === 'scale') {
        addGizmoMesh(new T.CylinderGeometry(0.02, 0.02, 0.78, 10), gizmoMat(color), key, kind, axis.clone().multiplyScalar(0.39), q);
        addGizmoMesh(new T.BoxGeometry(0.13, 0.13, 0.13), gizmoMat(color), key, kind, axis.clone().multiplyScalar(0.85), null);
        addGizmoMesh(new T.CylinderGeometry(0.14, 0.14, 0.95, 8), pickMat(), key, kind, axis.clone().multiplyScalar(0.47), q);
      }
    });
    // centre dot: a visual anchor only, never a drag handle
    var dot = addGizmoMesh(new T.SphereGeometry(0.055, 12, 10), gizmoMat(0xffffff), 'y', state.mode, null, null);
    delete dot.userData.giz;
  }

  function updateGizmo() {
    var rec = selected();
    selBox.visible = !!rec;
    if (rec) {
      selBox.box.setFromObject(rec.mesh);
    }
    var show = !!rec && state.mode !== 'select' && rec.mesh.visible;
    gizmo.visible = show;
    if (!show) return;
    gizmo.position.copy(rec.mesh.position);
    var k = clamp(cam.radius * 0.14, 0.35, 4.5);
    gizmo.scale.setScalar(k);
    gizmo.quaternion.identity();
  }

  // ------------------------------------------------------------------ picking
  var raycaster = new T.Raycaster();
  var ndc = new T.Vector2();

  function setRay(clientX, clientY) {
    var r = canvas.getBoundingClientRect();
    ndc.x = ((clientX - r.left) / Math.max(r.width, 1)) * 2 - 1;
    ndc.y = -((clientY - r.top) / Math.max(r.height, 1)) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
  }

  function pickPart() {
    var meshes = state.parts.filter(function (p) { return p.mesh.visible; }).map(function (p) { return p.mesh; });
    var hits = raycaster.intersectObjects(meshes, false);
    return hits.length ? byMesh(hits[0].object) : null;
  }

  function pickGizmo() {
    if (!gizmo.visible) return null;
    var targets = gizmo.children.filter(function (c) { return c.userData && c.userData.giz; });
    var hits = raycaster.intersectObjects(targets, false);
    return hits.length ? hits[0].object.userData.giz : null;
  }

  // ------------------------------------------------------------------ transforms
  var drag = null;
  var pointers = {};
  var gesture = null;
  var tap = null;
  var orbitLast = null;
  var panLast = null;
  var pinch = null;

  function axisPlane(origin, axis) {
    var camDir = camera.position.clone().sub(origin).normalize();
    var n = new T.Vector3().crossVectors(axis, camDir).cross(axis);
    if (n.lengthSq() < 1e-6) n.copy(camDir);
    n.normalize();
    return new T.Plane().setFromNormalAndCoplanarPoint(n, origin);
  }

  function planeBasis(axis) {
    var ref = Math.abs(axis.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
    var u = new T.Vector3().crossVectors(ref, axis).normalize();
    var v = new T.Vector3().crossVectors(axis, u).normalize();
    return { u: u, v: v };
  }

  function beginTransform(g) {
    var rec = selected();
    if (!rec) return false;
    var axis = AXES[g.axis].v.clone();
    var origin = rec.mesh.position.clone();
    var hit = new T.Vector3();
    if (g.kind === 'rotate') {
      var plane = new T.Plane().setFromNormalAndCoplanarPoint(axis, origin);
      if (!raycaster.ray.intersectPlane(plane, hit)) return false;
      var basis = planeBasis(axis);
      var p = hit.clone().sub(origin);
      drag = {
        kind: 'rotate', rec: rec, axis: axis, plane: plane, basis: basis, origin: origin,
        start: Math.atan2(p.dot(basis.v), p.dot(basis.u)),
        rot0: rec.mesh.rotation.clone()
      };
    } else {
      var pl = axisPlane(origin, axis);
      if (!raycaster.ray.intersectPlane(pl, hit)) return false;
      drag = {
        kind: g.kind, rec: rec, axis: axis, plane: pl, origin: origin,
        t0: hit.clone().sub(origin).dot(axis),
        pos0: rec.mesh.position.clone(),
        scale0: rec.mesh.scale.clone()
      };
    }
    hideHint();
    return true;
  }

  function updateTransform() {
    if (!drag) return;
    var hit = new T.Vector3();
    if (!raycaster.ray.intersectPlane(drag.plane, hit)) return;
    var rec = drag.rec;

    if (drag.kind === 'move') {
      var t = hit.clone().sub(drag.origin).dot(drag.axis);
      var p = drag.pos0.clone().addScaledVector(drag.axis, t - drag.t0);
      if (state.snap) {
        p.x = snapTo(p.x, state.snapStep);
        p.y = snapTo(p.y, state.snapStep);
        p.z = snapTo(p.z, state.snapStep);
      }
      rec.mesh.position.copy(p);
    } else if (drag.kind === 'scale') {
      var ts = hit.clone().sub(drag.origin).dot(drag.axis);
      var idx = Math.abs(drag.axis.x) > 0.5 ? 'x' : (Math.abs(drag.axis.y) > 0.5 ? 'y' : 'z');
      var nv = drag.scale0[idx] + (ts - drag.t0);
      if (state.snap) nv = snapTo(nv, state.scaleStep);
      rec.mesh.scale[idx] = Math.max(0.05, nv);
    } else if (drag.kind === 'rotate') {
      var pv = hit.clone().sub(drag.origin);
      var ang = Math.atan2(pv.dot(drag.basis.v), pv.dot(drag.basis.u));
      var da = ang - drag.start;
      if (state.snap) da = snapTo(da, state.rotStep);
      var q = new T.Quaternion().setFromAxisAngle(drag.axis, da);
      var q0 = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeRotationFromEuler(drag.rot0));
      rec.mesh.quaternion.copy(q.multiply(q0));
    }
    refreshPropsValues();
    markDirty();
  }

  // ------------------------------------------------------------------ pointer input
  function pointerCount() { return Object.keys(pointers).length; }

  function onDown(e) {
    if (e.button !== undefined && e.button > 1) return;
    if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    hideHint();

    if (pointerCount() === 2) {
      var ids = Object.keys(pointers);
      var a = pointers[ids[0]], b = pointers[ids[1]];
      gesture = 'pinch';
      drag = null;
      tap = null;
      pinch = {
        dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2,
        radius: cam.radius
      };
      return;
    }
    if (pointerCount() > 2) return;

    setRay(e.clientX, e.clientY);

    if (e.button === 1 || e.shiftKey) {
      gesture = 'pan';
      panLast = { x: e.clientX, y: e.clientY };
      return;
    }

    var g = pickGizmo();
    if (g && beginTransform(g)) {
      gesture = 'transform';
      tap = null;
      return;
    }

    var hitPart = pickPart();
    gesture = 'orbit';
    orbitLast = { x: e.clientX, y: e.clientY };
    tap = { x: e.clientX, y: e.clientY, partId: hitPart ? hitPart.id : null, moved: 0 };
  }

  function onMove(e) {
    if (!pointers[e.pointerId]) return;
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };

    if (gesture === 'pinch' && pointerCount() >= 2 && pinch) {
      var ids = Object.keys(pointers);
      var a = pointers[ids[0]], b = pointers[ids[1]];
      var dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      cam.radius = clamp(pinch.radius * (pinch.dist / dist), 2.2, 90);
      panBy(mx - pinch.mx, my - pinch.my, cam.radius);
      pinch.mx = mx;
      pinch.my = my;
      updateCamera();
      return;
    }

    if (gesture === 'transform') {
      setRay(e.clientX, e.clientY);
      updateTransform();
      return;
    }

    if (gesture === 'pan' && panLast) {
      panBy(e.clientX - panLast.x, e.clientY - panLast.y, cam.radius);
      panLast = { x: e.clientX, y: e.clientY };
      updateCamera();
      return;
    }

    if (gesture === 'orbit' && orbitLast) {
      var ox = e.clientX - orbitLast.x;
      var oy = e.clientY - orbitLast.y;
      orbitLast = { x: e.clientX, y: e.clientY };
      if (tap) tap.moved += Math.abs(ox) + Math.abs(oy);
      cam.theta -= ox * 0.0075;
      cam.phi = clamp(cam.phi - oy * 0.0075, 0.12, Math.PI / 2 - 0.02);
      updateCamera();
    }
  }

  function onUp(e) {
    delete pointers[e.pointerId];
    var count = pointerCount();

    if (gesture === 'transform') {
      drag = null;
      pushUndo();
    } else if (gesture === 'orbit' && tap && tap.moved < 9) {
      selectPart(tap.partId);
    }

    if (count === 0) {
      gesture = null;
      tap = null;
      drag = null;
      pinch = null;
      orbitLast = null;
      panLast = null;
    } else if (count === 1) {
      var remaining = pointers[Object.keys(pointers)[0]];
      gesture = 'orbit';
      orbitLast = { x: remaining.x, y: remaining.y };
      pinch = null;
      tap = null;
    }
  }

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    cam.radius = clamp(cam.radius * (1 + Math.sign(e.deltaY) * 0.12), 2.2, 90);
    updateCamera();
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    var k = e.key.toLowerCase();
    if (k === 'v') setMode('select');
    else if (k === 'g') setMode('move');
    else if (k === 'r') setMode('rotate');
    else if (k === 's') setMode('scale');
    else if (k === 'delete' || k === 'backspace') { deleteSelected(); }
    else if (k === 'd' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); duplicateSelected(); }
    else if (k === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); undo(); }
    else if (k === 'f') focusSelection();
    else if (k === 'escape') selectPart(null);
  });

  // ------------------------------------------------------------------ small UI helpers
  var saveTimer = null;
  function markDirty(skipSave) {
    if (skipSave) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = null;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(serialize())); } catch (err) {}
    }, 500);
  }

  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }

  function hideHint() {
    var h = $('#hint');
    if (h && !h.classList.contains('gone')) h.classList.add('gone');
  }

  function showDialog(html) {
    var old = $('#dialog');
    if (old) old.remove();
    var d = document.createElement('div');
    d.id = 'dialog';
    d.innerHTML = '<div class="card">' + html + '</div>';
    d.addEventListener('click', function (e) { if (e.target === d) d.remove(); });
    $('#app').appendChild(d);
    var btn = d.querySelector('button');
    if (btn) btn.addEventListener('click', function () { d.remove(); });
  }

  function pushUndo() {
    if (undoLock) return;
    try {
      var snap = JSON.stringify(serialize());
      if (undoStack.length && undoStack[undoStack.length - 1] === snap) return;
      undoStack.push(snap);
      if (undoStack.length > 40) undoStack.shift();
    } catch (err) {}
  }

  function undo() {
    if (!undoStack.length) { toast('Nothing to undo'); return; }
    var snap = undoStack.pop();
    try {
      loadData(JSON.parse(snap), { silent: true });
      toast('Undone');
    } catch (err) { toast('Could not undo that'); }
  }

  function setMode(mode) {
    state.mode = mode;
    $$('.mode-btn').forEach(function (b) { b.classList.toggle('on', b.dataset.mode === mode); });
    buildGizmo();
    updateGizmo();
  }

  function selectPart(id) {
    state.selectedId = id || null;
    $$('#tree li').forEach(function (li) { li.classList.toggle('sel', li.dataset.id === state.selectedId); });
    refreshProps();
    updateGizmo();
  }

  function refreshProps() {
    var rec = selected();
    $('#props-body').classList.toggle('hidden', !rec);
    $('#props-empty').classList.toggle('hidden', !!rec);
    $('#btn-duplicate').disabled = !rec;
    $('#btn-delete').disabled = !rec;
    if (!rec) return;
    $('#p-type').textContent = rec.type;
    if (document.activeElement !== $('#p-name')) $('#p-name').value = rec.name;
    $('#p-material').value = rec.material;
    $('#p-visible').checked = rec.mesh.visible;
    $('#p-color').value = rec.color;
    if (document.activeElement !== $('#p-color-hex')) $('#p-color-hex').value = rec.color;
    refreshPropsValues();
  }

  function setVal(sel, v) {
    var el = $(sel);
    if (!el || document.activeElement === el) return;
    el.value = Math.round(v * 1000) / 1000;
  }

  function refreshPropsValues() {
    var rec = selected();
    if (!rec) return;
    var m = rec.mesh;
    setVal('#p-px', m.position.x); setVal('#p-py', m.position.y); setVal('#p-pz', m.position.z);
    setVal('#p-rx', deg(m.rotation.x)); setVal('#p-ry', deg(m.rotation.y)); setVal('#p-rz', deg(m.rotation.z));
    setVal('#p-sx', m.scale.x); setVal('#p-sy', m.scale.y); setVal('#p-sz', m.scale.z);
    $('#p-visible').checked = m.visible;
  }

  function refreshSceneUI() {
    var tree = $('#tree');
    tree.innerHTML = '';
    state.parts.forEach(function (rec) {
      var li = document.createElement('li');
      li.dataset.id = rec.id;
      if (rec.id === state.selectedId) li.classList.add('sel');
      if (!rec.mesh.visible) li.classList.add('hid');

      var sw = document.createElement('span');
      sw.className = 'sw';
      sw.style.background = rec.color;

      var nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = rec.name;

      var tp = document.createElement('span');
      tp.className = 'tp';
      tp.textContent = rec.type;

      var eye = document.createElement('button');
      eye.className = 'eye';
      eye.textContent = rec.mesh.visible ? '◉' : '○';
      eye.title = 'Show or hide';
      eye.addEventListener('click', function (e) {
        e.stopPropagation();
        pushUndo();
        rec.mesh.visible = !rec.mesh.visible;
        markDirty();
        refreshSceneUI();
        refreshProps();
      });

      li.appendChild(sw);
      li.appendChild(nm);
      li.appendChild(tp);
      li.appendChild(eye);
      li.addEventListener('click', function () { selectPart(rec.id); });
      li.addEventListener('dblclick', function () { renamePart(rec); });
      tree.appendChild(li);
    });
    $('#scene-count').textContent = state.parts.length + (state.parts.length === 1 ? ' part' : ' parts');
  }

  function renamePart(rec) {
    var next = window.prompt('Part name', rec.name);
    if (next === null) return;
    next = String(next).trim();
    if (!next || next === rec.name) return;
    if (byName(next)) { toast('A part is already called ' + next); return; }
    pushUndo();
    rec.name = next;
    rec.mesh.name = next;
    markDirty();
    refreshSceneUI();
    refreshProps();
  }

  function addPart(type, opts) {
    pushUndo();
    var rec;
    if (opts) {
      rec = createPart(type, opts);
    } else {
      var spot = freeSpot(snapTo(cam.target.x, 0.5), snapTo(cam.target.z, 0.5));
      rec = createPart(type, { position: [spot.x, 0.5, spot.z] });
    }
    selectPart(rec.id);
    refreshSceneUI();
    markDirty();
    return rec;
  }

  function freeSpot(x, z) {
    for (var i = 0; i < 60; i++) {
      var cx = snapTo(x + i * 0.5, 0.5);
      var busy = state.parts.some(function (r) {
        return Math.abs(r.mesh.position.x - cx) < 0.3 && Math.abs(r.mesh.position.z - z) < 0.3;
      });
      if (!busy) return { x: cx, z: z };
    }
    return { x: x, z: z };
  }

  function deleteSelected() {
    var rec = selected();
    if (!rec) { toast('Nothing selected'); return; }
    pushUndo();
    removePart(rec);
    refreshSceneUI();
    refreshProps();
    markDirty();
    toast('Deleted ' + rec.name);
  }

  function duplicateSelected() {
    var rec = selected();
    if (!rec) { toast('Nothing selected'); return; }
    pushUndo();
    var copy = duplicatePart(rec);
    selectPart(copy.id);
    refreshSceneUI();
    markDirty();
  }

  function clearScene() {
    if (!state.parts.length) return;
    pushUndo();
    state.parts.slice().forEach(function (r) { removePart(r); });
    selectPart(null);
    refreshSceneUI();
    markDirty();
  }

  // ------------------------------------------------------------------ bindings
  $('#btn-menu').addEventListener('click', function () { $('#menu').classList.toggle('hidden'); });
  document.addEventListener('click', function (e) {
    var menu = $('#menu');
    if (!menu.classList.contains('hidden') && !menu.contains(e.target) && e.target.id !== 'btn-menu') {
      menu.classList.add('hidden');
    }
  });

  $$('.mode-btn').forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.dataset.mode); });
  });

  $('#btn-snap').addEventListener('click', function () {
    state.snap = !state.snap;
    $('#btn-snap').classList.toggle('on', state.snap);
    toast(state.snap ? 'Snap on (' + state.snapStep + ')' : 'Snap off');
  });

  $$('#addbar button').forEach(function (b) {
    b.addEventListener('click', function () { addPart(b.dataset.add); });
  });

  $('#btn-collapse').addEventListener('click', function () { $('#sheet').classList.toggle('collapsed'); });

  $$('.tab').forEach(function (t) {
    t.addEventListener('click', function () {
      var name = t.dataset.tab;
      var sheet = $('#sheet');
      var isOn = t.classList.contains('on') && !sheet.classList.contains('collapsed');
      $$('.tab').forEach(function (x) { x.classList.toggle('on', x === t); });
      $$('.pane').forEach(function (p) { p.classList.toggle('on', p.dataset.pane === name); });
      sheet.classList.toggle('collapsed', isOn);
      if (name === 'anim') refreshAnimUI();
    });
  });

  $('#btn-duplicate').addEventListener('click', duplicateSelected);
  $('#btn-delete').addEventListener('click', deleteSelected);
  $('#btn-clear').addEventListener('click', function () {
    if (!state.parts.length) return;
    if (window.confirm('Remove every part from the scene?')) clearScene();
  });

  // props fields
  $('#p-name').addEventListener('focus', pushUndo);
  $('#p-name').addEventListener('input', function () {
    var rec = selected();
    if (!rec) return;
    var v = this.value.trim();
    if (!v) return;
    rec.name = v;
    rec.mesh.name = v;
    markDirty();
    refreshSceneUI();
  });

  function bindAxis(id, apply) {
    var el = $(id);
    el.addEventListener('focus', pushUndo);
    el.addEventListener('input', function () {
      var rec = selected();
      if (!rec) return;
      var v = parseFloat(el.value);
      if (isNaN(v)) return;
      apply(rec, v);
      updateGizmo();
      markDirty();
    });
  }
  bindAxis('#p-px', function (r, v) { r.mesh.position.x = v; });
  bindAxis('#p-py', function (r, v) { r.mesh.position.y = v; });
  bindAxis('#p-pz', function (r, v) { r.mesh.position.z = v; });
  bindAxis('#p-rx', function (r, v) { r.mesh.rotation.x = rad(v); });
  bindAxis('#p-ry', function (r, v) { r.mesh.rotation.y = rad(v); });
  bindAxis('#p-rz', function (r, v) { r.mesh.rotation.z = rad(v); });
  bindAxis('#p-sx', function (r, v) { r.mesh.scale.x = Math.max(0.05, v); });
  bindAxis('#p-sy', function (r, v) { r.mesh.scale.y = Math.max(0.05, v); });
  bindAxis('#p-sz', function (r, v) { r.mesh.scale.z = Math.max(0.05, v); });

  $('#p-color').addEventListener('focus', pushUndo);
  $('#p-color').addEventListener('input', function () {
    var rec = selected();
    if (!rec) return;
    applyColor(rec, this.value);
    $('#p-color-hex').value = this.value;
    markDirty();
    refreshSceneUI();
  });
  $('#p-color-hex').addEventListener('focus', pushUndo);
  $('#p-color-hex').addEventListener('change', function () {
    var rec = selected();
    if (!rec) return;
    var v = this.value.trim();
    if (!/^#?[0-9a-fA-F]{6}$/.test(v)) { toast('Use a hex colour like #22ffaa'); return; }
    if (v.charAt(0) !== '#') v = '#' + v;
    applyColor(rec, v.toLowerCase());
    $('#p-color').value = v.toLowerCase();
    markDirty();
    refreshSceneUI();
  });

  (function buildSwatches() {
    var wrap = $('#swatches');
    DEFAULT_COLORS.forEach(function (hex) {
      var b = document.createElement('button');
      b.style.background = hex;
      b.title = hex;
      b.addEventListener('click', function () {
        var rec = selected();
        if (!rec) { toast('Select a part first'); return; }
        pushUndo();
        applyColor(rec, hex);
        $('#p-color').value = hex;
        $('#p-color-hex').value = hex;
        markDirty();
        refreshSceneUI();
      });
      wrap.appendChild(b);
    });
  })();

  $('#p-material').addEventListener('change', function () {
    var rec = selected();
    if (!rec) return;
    pushUndo();
    applyMaterial(rec, this.value);
    markDirty();
    refreshSceneUI();
  });

  $('#p-visible').addEventListener('change', function () {
    var rec = selected();
    if (!rec) return;
    pushUndo();
    rec.mesh.visible = this.checked;
    markDirty();
    refreshSceneUI();
    updateGizmo();
  });

  // ------------------------------------------------------------------ exporters
  function download(name, data, mime) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 2000);
    toast('Saved ' + name);
  }

  function num(x) { return Math.round(x * 10000) / 10000; }

  function buildOBJ() {
    var out = ['# Stonebrook Studio export', '# vertex colours use the "v x y z r g b" extension'];
    var vOffset = 1;
    state.parts.forEach(function (rec) {
      if (!rec.mesh.visible) return;
      var geo = geometryFor(rec.type);
      var g = geo.index ? geo.toNonIndexed() : geo;
      var pos = g.getAttribute('position');
      var nrm = g.getAttribute('normal');
      var m = new T.Matrix4().compose(rec.mesh.position, rec.mesh.quaternion, rec.mesh.scale);
      var nm = new T.Matrix3().getNormalMatrix(m);
      var col = new T.Color(rec.color);
      var v = new T.Vector3();
      var n = new T.Vector3();
      out.push('o ' + String(rec.name).replace(/\s+/g, '_'));
      var i;
      for (i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m);
        out.push('v ' + num(v.x) + ' ' + num(v.y) + ' ' + num(v.z) + ' ' + num(col.r) + ' ' + num(col.g) + ' ' + num(col.b));
      }
      for (i = 0; i < nrm.count; i++) {
        n.fromBufferAttribute(nrm, i).applyMatrix3(nm).normalize();
        out.push('vn ' + num(n.x) + ' ' + num(n.y) + ' ' + num(n.z));
      }
      for (i = 0; i < pos.count; i += 3) {
        var a = vOffset + i, b = vOffset + i + 1, c = vOffset + i + 2;
        out.push('f ' + a + '//' + a + ' ' + b + '//' + b + ' ' + c + '//' + c);
      }
      vOffset += pos.count;
      if (g !== geo) g.dispose();
    });
    return out.join('\n') + '\n';
  }

  function buildGLB() {
    var binParts = [];
    var offset = 0;
    var bufferViews = [];
    var accessors = [];
    var materials = [];
    var meshes = [];
    var nodes = [];
    var matIndex = {};

    function pushBytes(u8) {
      var pad = (4 - (offset % 4)) % 4;
      if (pad) { binParts.push(new Uint8Array(pad)); offset += pad; }
      var start = offset;
      binParts.push(u8);
      offset += u8.length;
      return start;
    }

    state.parts.forEach(function (rec) {
      if (!rec.mesh.visible) return;
      var geo = geometryFor(rec.type);
      var g = geo.index ? geo.toNonIndexed() : geo;
      var pos = g.getAttribute('position');
      var nrm = g.getAttribute('normal');
      var pArr = new Float32Array(pos.array.length);
      pArr.set(pos.array);
      var nArr = new Float32Array(nrm.array.length);
      nArr.set(nrm.array);

      var min = [Infinity, Infinity, Infinity];
      var max = [-Infinity, -Infinity, -Infinity];
      for (var v = 0; v < pArr.length; v += 3) {
        for (var c = 0; c < 3; c++) {
          if (pArr[v + c] < min[c]) min[c] = pArr[v + c];
          if (pArr[v + c] > max[c]) max[c] = pArr[v + c];
        }
      }

      var posStart = pushBytes(new Uint8Array(pArr.buffer.slice(0)));
      bufferViews.push({ buffer: 0, byteOffset: posStart, byteLength: pArr.byteLength, target: 34962 });
      var posView = bufferViews.length - 1;
      var nrmStart = pushBytes(new Uint8Array(nArr.buffer.slice(0)));
      bufferViews.push({ buffer: 0, byteOffset: nrmStart, byteLength: nArr.byteLength, target: 34962 });
      var nrmView = bufferViews.length - 1;

      accessors.push({ bufferView: posView, componentType: 5126, count: pos.count, type: 'VEC3', min: min, max: max });
      var posAcc = accessors.length - 1;
      accessors.push({ bufferView: nrmView, componentType: 5126, count: nrm.count, type: 'VEC3' });
      var nrmAcc = accessors.length - 1;

      var mkey = rec.color + '|' + rec.material;
      if (matIndex[mkey] === undefined) {
        var col = new T.Color(rec.color);
        var spec = MATERIALS[rec.material] || MATERIALS.plastic;
        var mat = {
          name: rec.material,
          pbrMetallicRoughness: {
            baseColorFactor: [num(col.r), num(col.g), num(col.b), spec.opacity || 1],
            metallicFactor: spec.metalness || 0,
            roughnessFactor: spec.roughness === undefined ? 0.5 : spec.roughness
          },
          doubleSided: !!spec.opacity
        };
        if (spec.emissive) mat.emissiveFactor = [num(col.r), num(col.g), num(col.b)];
        if (spec.opacity) mat.alphaMode = 'BLEND';
        matIndex[mkey] = materials.length;
        materials.push(mat);
      }

      meshes.push({ name: rec.name, primitives: [{ attributes: { POSITION: posAcc, NORMAL: nrmAcc }, material: matIndex[mkey], mode: 4 }] });
      nodes.push({
        name: rec.name,
        mesh: meshes.length - 1,
        translation: [num(rec.mesh.position.x), num(rec.mesh.position.y), num(rec.mesh.position.z)],
        rotation: [num(rec.mesh.quaternion.x), num(rec.mesh.quaternion.y), num(rec.mesh.quaternion.z), num(rec.mesh.quaternion.w)],
        scale: [num(rec.mesh.scale.x), num(rec.mesh.scale.y), num(rec.mesh.scale.z)]
      });
      if (g !== geo) g.dispose();
    });

    var bin = new Uint8Array(offset);
    var at = 0;
    binParts.forEach(function (part) { bin.set(part, at); at += part.length; });

    var gltf = {
      asset: { version: '2.0', generator: 'Stonebrook Studio' },
      scene: 0,
      scenes: [{ nodes: nodes.map(function (_, i) { return i; }) }],
      nodes: nodes,
      meshes: meshes,
      materials: materials,
      accessors: accessors,
      bufferViews: bufferViews,
      buffers: [{ byteLength: bin.length }]
    };

    var jsonBytes = new TextEncoder().encode(JSON.stringify(gltf));
    var jsonPad = (4 - (jsonBytes.length % 4)) % 4;
    var jsonLen = jsonBytes.length + jsonPad;
    var binPad = (4 - (bin.length % 4)) % 4;
    var binLen = bin.length + binPad;
    var total = 12 + 8 + jsonLen + 8 + binLen;

    var out = new Uint8Array(total);
    var dv = new DataView(out.buffer);
    dv.setUint32(0, 0x46546C67, true);
    dv.setUint32(4, 2, true);
    dv.setUint32(8, total, true);
    dv.setUint32(12, jsonLen, true);
    dv.setUint32(16, 0x4E4F534A, true);
    out.set(jsonBytes, 20);
    for (var i = 0; i < jsonPad; i++) out[20 + jsonBytes.length + i] = 0x20;
    var binStart = 20 + jsonLen;
    dv.setUint32(binStart, binLen, true);
    dv.setUint32(binStart + 4, 0x004E4942, true);
    out.set(bin, binStart + 8);
    return out;
  }

  var RBX_MATERIAL = { plastic: 256, smooth: 272, neon: 288, metal: 1088, glass: 1568, concrete: 816 };

  function escapeXML(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function colorUint(hex) {
    var c = new T.Color(hex);
    var r = Math.round(c.r * 255), g = Math.round(c.g * 255), b = Math.round(c.b * 255);
    return (0xFF000000 | (r << 16) | (g << 8) | b) >>> 0;
  }

  function buildRBXMX() {
    var xml = [];
    xml.push('<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">');
    state.parts.forEach(function (rec, i) {
      var cls = rec.type === 'wedge' ? 'WedgePart' : 'Part';
      var e = new T.Matrix4().makeRotationFromQuaternion(rec.mesh.quaternion).elements;
      var p = rec.mesh.position;
      var s = rec.mesh.scale;
      var shape = rec.type === 'ball' ? 0 : (rec.type === 'cylinder' ? 2 : 1);
      xml.push('  <Item class="' + cls + '" referent="RBX' + i + '">');
      xml.push('    <Properties>');
      xml.push('      <string name="Name">' + escapeXML(rec.name) + '</string>');
      xml.push('      <CoordinateFrame name="CFrame">');
      xml.push('        <X>' + p.x.toFixed(4) + '</X><Y>' + p.y.toFixed(4) + '</Y><Z>' + p.z.toFixed(4) + '</Z>');
      xml.push('        <R00>' + e[0].toFixed(6) + '</R00><R01>' + e[4].toFixed(6) + '</R01><R02>' + e[8].toFixed(6) + '</R02>');
      xml.push('        <R10>' + e[1].toFixed(6) + '</R10><R11>' + e[5].toFixed(6) + '</R11><R12>' + e[9].toFixed(6) + '</R12>');
      xml.push('        <R20>' + e[2].toFixed(6) + '</R20><R21>' + e[6].toFixed(6) + '</R21><R22>' + e[10].toFixed(6) + '</R22>');
      xml.push('      </CoordinateFrame>');
      xml.push('      <Vector3 name="size"><X>' + num(s.x) + '</X><Y>' + num(s.y) + '</Y><Z>' + num(s.z) + '</Z></Vector3>');
      xml.push('      <Color3uint8 name="Color3uint8">' + colorUint(rec.color) + '</Color3uint8>');
      xml.push('      <token name="Material">' + (RBX_MATERIAL[rec.material] || 256) + '</token>');
      xml.push('      <bool name="Anchored">true</bool>');
      if (cls === 'Part') xml.push('      <token name="shape">' + shape + '</token>');
      xml.push('    </Properties>');
      xml.push('  </Item>');
    });
    xml.push('</roblox>');
    return xml.join('\n') + '\n';
  }

  function exportScene(kind) {
    if (!state.parts.length) { toast('The scene is empty'); return; }
    var stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    if (kind === 'json') {
      download('scene-' + stamp + '.json', JSON.stringify(serialize(), null, 2), 'application/json');
    } else if (kind === 'glb') {
      download('model-' + stamp + '.glb', new Blob([buildGLB()], { type: 'model/gltf-binary' }), 'model/gltf-binary');
    } else if (kind === 'obj') {
      download('model-' + stamp + '.obj', buildOBJ(), 'text/plain');
    } else if (kind === 'rbxmx') {
      download('model-' + stamp + '.rbxmx', buildRBXMX(), 'application/xml');
    }
  }

  // ------------------------------------------------------------------ menu
  function saveLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serialize()));
      toast('Saved on this device');
    } catch (err) {
      toast('Could not save on this device');
    }
  }

  function loadLocal() {
    var raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (err) {}
    if (!raw) { toast('Nothing saved on this device yet'); return; }
    try {
      pushUndo();
      loadData(JSON.parse(raw));
      toast('Loaded your saved scene');
    } catch (err) {
      toast('That saved scene could not be read');
    }
  }

  function newScene() {
    if (state.parts.length && !window.confirm('Start a new empty scene? Save or export first if you want to keep this one.')) return;
    pushUndo();
    clearScene();
    toast('New scene');
  }

  var HELP_HTML = [
    '<h3>What this does</h3>',
    '<ul>',
    '<li>Add blocks, balls, cylinders and wedges; tap one to select it.</li>',
    '<li>Move, rotate and scale with the coloured handles, or type exact numbers in Props. Handles work with a finger and a mouse.</li>',
    '<li>Grid snapping, duplicate, delete, colour, six materials, a part list, undo.</li>',
    '<li>Write JavaScript against the scene in the Code tab. Errors show in the panel.</li>',
    '<li>Keyframe animation: select a part, move the time slider, tap Key, then Play.</li>',
    '<li>Autosave on this device, plus .json, .glb, .obj and .rbxmx downloads.</li>',
    '</ul>',
    '<h3>What it does not do</h3>',
    '<ul>',
    '<li>No mesh editing: you cannot move single vertices, extrude, cut or sculpt.</li>',
    '<li>No rigging or bones, no character joints, no physics, no lighting editor.</li>',
    '<li>No Lua; the code panel runs JavaScript.</li>',
    '<li>No multiplayer or cloud accounts. Everything stays on this device.</li>',
    '<li>Export is geometry plus colour and material. Glass and neon come back as plain surfaces in some tools.</li>',
    '</ul>',
    '<button class="ghost">Close</button>'
  ].join('');

  function handleMenu(act) {
    if (act === 'new') newScene();
    else if (act === 'save') saveLocal();
    else if (act === 'load') loadLocal();
    else if (act === 'import') $('#import-file').click();
    else if (act === 'export-json') exportScene('json');
    else if (act === 'export-glb') exportScene('glb');
    else if (act === 'export-obj') exportScene('obj');
    else if (act === 'export-rbxmx') exportScene('rbxmx');
    else if (act === 'undo') undo();
    else if (act === 'help') showDialog(HELP_HTML);
  }

  $('#menu').addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('button[data-act]') : null;
    if (!btn) return;
    $('#menu').classList.add('hidden');
    handleMenu(btn.getAttribute('data-act'));
  });

  $('#import-file').addEventListener('change', function () {
    var input = this;
    var f = input.files && input.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(String(reader.result));
        pushUndo();
        loadData(data);
        toast('Imported ' + state.parts.length + ' parts');
      } catch (err) {
        toast('That file is not a Studio scene');
      }
    };
    reader.readAsText(f);
    input.value = '';
  });

  // ------------------------------------------------------------------ code panel
  var codeSink = null;

  var SAMPLE_CODE = [
    '// Press Run. This script talks to the scene through the studio API.',
    '// Full list: open "Scripting API" under this box.',
    '',
    'studio.clear();',
    '',
    'var base = studio.add("block", {',
    '  name: "Base", position: [0, 0.25, 0], size: [8, 0.5, 8],',
    '  color: "#1f3b33", material: "concrete"',
    '});',
    '',
    'var tower = studio.add("block", {',
    '  name: "Tower", position: [0, 2, 0], size: [2, 4, 2], color: "#5fe0b8"',
    '});',
    '',
    'var lamp = studio.add("ball", {',
    '  name: "Lamp", position: [3, 1.5, 0], color: "#ffcf5c", material: "neon"',
    '});',
    '',
    'var ramp = studio.add("wedge", {',
    '  name: "Ramp", position: [-3, 0.5, 0], size: [2, 1, 3], color: "#7cb8ff"',
    '});',
    '',
    '// Runs every frame until you press Run again.',
    'studio.onFrame(function (time, dt) {',
    '  lamp.position.y = 1.5 + Math.sin(time * 2) * 0.6;',
    '  tower.rotation.y += dt * 0.6;',
    '});',
    '',
    'studio.log("Built " + studio.count() + " parts");'
  ].join('\n');

  function runCode() {
    frameFns = [];
    var out = $('#code-out');
    var status = $('#code-status');
    var lines = [];

    function flush() {
      out.innerHTML = '';
      lines.forEach(function (l) {
        var d = document.createElement('div');
        if (l.kind) d.className = l.kind;
        d.textContent = l.text;
        out.appendChild(d);
      });
      out.scrollTop = out.scrollHeight;
    }
    function push(kind, text) { lines.push({ kind: kind, text: text }); }
    function fmt(a) {
      if (typeof a === 'string') return a;
      if (a === undefined) return 'undefined';
      if (a === null) return 'null';
      try { return JSON.stringify(a); } catch (err) { return String(a); }
    }
    function errText(err) {
      var msg = (err && err.name ? err.name + ': ' : '') + (err && err.message ? err.message : String(err));
      var where = '';
      if (err && err.stack) {
        var m = /<anonymous>:(\d+):(\d+)/.exec(err.stack);
        if (m) where = ' (line ' + Math.max(1, parseInt(m[1], 10) - 2) + ')';
      }
      return msg + where;
    }

    codeSink = function (kind, text) { push(kind, text); flush(); };

    var consoleProxy = {
      log: function () { push('', Array.prototype.map.call(arguments, fmt).join(' ')); },
      info: function () { push('', Array.prototype.map.call(arguments, fmt).join(' ')); },
      warn: function () { push('warn', Array.prototype.map.call(arguments, fmt).join(' ')); },
      error: function () { push('err', Array.prototype.map.call(arguments, fmt).join(' ')); }
    };

    var code = $('#code').value;
    try { localStorage.setItem(CODE_KEY, code); } catch (err) {}

    pushUndo();
    undoLock = true;
    var started = performance.now();
    try {
      var fn = new Function('studio', 'console', 'print', code);
      var res = fn(studioApi, consoleProxy, function () {
        push('', Array.prototype.map.call(arguments, fmt).join(' '));
      });
      if (res && typeof res.then === 'function') {
        res.catch(function (err) { push('err', errText(err)); }).then(flush);
      }
      flush();
      var ms = Math.round(performance.now() - started);
      status.textContent = 'Ran in ' + ms + ' ms';
    } catch (err) {
      push('err', errText(err));
      flush();
      status.textContent = 'Error';
    } finally {
      undoLock = false;
      refreshSceneUI();
      refreshProps();
      refreshAnimUI();
      markDirty();
    }
  }

  function reportFrameError(err) {
    var msg = 'onFrame stopped: ' + (err && err.message ? err.message : String(err));
    if (codeSink) codeSink('err', msg);
    var st = $('#code-status');
    if (st) st.textContent = 'Error in onFrame';
  }

  $('#btn-run').addEventListener('click', runCode);
  $('#btn-code-reset').addEventListener('click', function () {
    $('#code').value = SAMPLE_CODE;
    try { localStorage.setItem(CODE_KEY, SAMPLE_CODE); } catch (err) {}
    toast('Sample loaded');
  });
  $('#code').addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runCode();
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      var el = this;
      var s = el.selectionStart;
      el.value = el.value.slice(0, s) + '  ' + el.value.slice(el.selectionEnd);
      el.selectionStart = el.selectionEnd = s + 2;
    }
  });

  // ------------------------------------------------------------------ animation
  function animKeyFor(recId) {
    if (!state.anim.keys[recId]) state.anim.keys[recId] = [];
    return state.anim.keys[recId];
  }

  function addKeyAt() {
    var rec = selected();
    if (!rec) { toast('Select a part first'); return; }
    pushUndo();
    var list = animKeyFor(rec.id);
    var t = Math.round(state.anim.time * 100) / 100;
    var key = {
      t: t,
      p: [rec.mesh.position.x, rec.mesh.position.y, rec.mesh.position.z],
      r: [rec.mesh.rotation.x, rec.mesh.rotation.y, rec.mesh.rotation.z],
      s: [rec.mesh.scale.x, rec.mesh.scale.y, rec.mesh.scale.z]
    };
    var found = -1;
    for (var i = 0; i < list.length; i++) if (Math.abs(list[i].t - t) < 0.02) found = i;
    if (found >= 0) list[found] = key;
    else { list.push(key); list.sort(function (a, b) { return a.t - b.t; }); }
    markDirty();
    refreshAnimUI();
    toast('Key at ' + t.toFixed(2) + 's');
  }

  function lerp3(a, b, u) {
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }

  function sampleAnim(t) {
    Object.keys(state.anim.keys).forEach(function (id) {
      var list = state.anim.keys[id];
      var rec = byId(id);
      if (!rec || !list || !list.length) return;
      var a = list[0], b = list[list.length - 1];
      if (list.length > 1) {
        if (t <= a.t) { b = a; }
        else if (t >= b.t) { a = b; }
        else {
          for (var i = 0; i < list.length - 1; i++) {
            if (t >= list[i].t && t <= list[i + 1].t) { a = list[i]; b = list[i + 1]; break; }
          }
        }
      } else { a = b = list[0]; }
      var span = b.t - a.t;
      var u = span > 1e-6 ? (t - a.t) / span : 0;
      var p = lerp3(a.p, b.p, u);
      var r = lerp3(a.r, b.r, u);
      var s = lerp3(a.s, b.s, u);
      rec.mesh.position.set(p[0], p[1], p[2]);
      rec.mesh.rotation.set(r[0], r[1], r[2]);
      rec.mesh.scale.set(s[0], s[1], s[2]);
    });
  }

  function refreshAnimUI() {
    var dur = state.anim.duration;
    var slider = $('#anim-time');
    slider.max = String(dur);
    slider.value = String(Math.min(state.anim.time, dur));
    $('#anim-time-label').textContent = state.anim.time.toFixed(2) + 's';
    $('#anim-dur').value = dur;
    $('#btn-play').textContent = state.anim.playing ? '⏸ Pause' : '▶ Play';

    var rec = selected();
    var list = rec ? (state.anim.keys[rec.id] || []) : [];
    var ul = $('#key-list');
    ul.innerHTML = '';
    list.forEach(function (k) {
      var li = document.createElement('li');
      li.textContent = k.t.toFixed(2) + 's  ·  y ' + (Math.round(k.p[1] * 100) / 100) + '  ·  rot ' + Math.round(deg(k.r[1])) + '°';
      ul.appendChild(li);
    });
    var info = $('#anim-info');
    if (!rec) info.textContent = 'Select a part, move the time slider, then tap Key to record its position, rotation and size at that moment.';
    else if (!list.length) info.textContent = rec.name + ' has no keys yet. Move the time slider and tap Key.';
    else info.textContent = rec.name + ' has ' + list.length + ' key' + (list.length === 1 ? '' : 's') + '. Press Play to loop the animation.';
  }

  $('#anim-time').addEventListener('input', function () {
    state.anim.playing = false;
    state.anim.time = parseFloat(this.value) || 0;
    sampleAnim(state.anim.time);
    refreshAnimUI();
    refreshPropsValues();
    updateGizmo();
  });
  $('#anim-dur').addEventListener('change', function () {
    var v = parseFloat(this.value);
    if (isNaN(v)) v = 4;
    state.anim.duration = clamp(v, 0.5, 20);
    state.anim.time = Math.min(state.anim.time, state.anim.duration);
    markDirty();
    refreshAnimUI();
  });
  $('#btn-key').addEventListener('click', addKeyAt);
  $('#btn-play').addEventListener('click', function () {
    if (!Object.keys(state.anim.keys).length) { toast('Add a key first'); return; }
    state.anim.playing = !state.anim.playing;
    refreshAnimUI();
  });
  $('#btn-anim-clear').addEventListener('click', function () {
    var rec = selected();
    pushUndo();
    if (rec && state.anim.keys[rec.id]) delete state.anim.keys[rec.id];
    else state.anim.keys = {};
    state.anim.playing = false;
    markDirty();
    refreshAnimUI();
    toast('Animation cleared');
  });

  // ------------------------------------------------------------------ script API
  function resolvePart(target) {
    if (!target) return null;
    if (typeof target === 'string') return byName(target);
    if (target._rec) return target._rec;
    if (typeof target.id === 'string') return byId(target.id);
    return null;
  }

  function apiPart(rec) {
    if (!rec) return null;
    return {
      _rec: rec,
      get id() { return rec.id; },
      get type() { return rec.type; },
      get name() { return rec.name; },
      set name(v) {
        var next = String(v);
        rec.name = next;
        rec.mesh.name = next;
        refreshSceneUI();
        refreshProps();
        markDirty();
      },
      get position() { return rec.mesh.position; },
      get rotation() { return rec.mesh.rotation; },
      get scale() { return rec.mesh.scale; },
      setColor: function (hex) {
        applyColor(rec, String(hex));
        refreshSceneUI();
        if (selected() === rec) refreshProps();
        markDirty();
        return this;
      },
      setMaterial: function (m) {
        applyMaterial(rec, String(m));
        if (selected() === rec) refreshProps();
        markDirty();
        return this;
      },
      setRotationDeg: function (a) {
        rec.mesh.rotation.set(rad(a[0] || 0), rad(a[1] || 0), rad(a[2] || 0));
        markDirty();
        return this;
      },
      setSize: function (a) {
        rec.mesh.scale.set(Math.max(0.05, a[0]), Math.max(0.05, a[1]), Math.max(0.05, a[2]));
        markDirty();
        return this;
      },
      remove: function () {
        removePart(rec);
        refreshSceneUI();
        refreshProps();
        markDirty();
      }
    };
  }

  var studioApi = {
    version: '1.0',
    add: function (type, opts) {
      var rec = addPart(String(type || 'block'), opts || {});
      return apiPart(rec);
    },
    get: function (name) { return apiPart(byName(String(name))); },
    all: function () { return state.parts.map(apiPart); },
    count: function () { return state.parts.length; },
    remove: function (target) {
      var rec = resolvePart(target);
      if (!rec) return false;
      removePart(rec);
      refreshSceneUI();
      refreshProps();
      markDirty();
      return true;
    },
    clear: function () { clearScene(); },
    select: function (target) {
      var rec = resolvePart(target);
      if (rec) selectPart(rec.id);
    },
    onFrame: function (fn) {
      if (typeof fn === 'function') frameFns.push(fn);
    },
    snap: function (on, step) {
      state.snap = on !== false;
      if (step) state.snapStep = step;
      $('#btn-snap').classList.toggle('on', state.snap);
    },
    log: function () {
      if (!codeSink) return;
      var text = Array.prototype.map.call(arguments, function (a) {
        if (typeof a === 'string') return a;
        try { return JSON.stringify(a); } catch (err) { return String(a); }
      }).join(' ');
      codeSink('', text);
    }
  };

  // ------------------------------------------------------------------ frame loop
  var lastT = 0;
  var clockSync = 0;

  function frame(tMs) {
    var t = tMs / 1000;
    var dt = lastT ? Math.min(0.05, t - lastT) : 0.016;
    lastT = t;

    updateGizmo();

    for (var i = frameFns.length - 1; i >= 0; i--) {
      try {
        frameFns[i](t, dt);
      } catch (err) {
        frameFns.splice(i, 1);
        reportFrameError(err);
      }
    }

    if (state.anim.playing) {
      state.anim.time += dt;
      if (state.anim.time > state.anim.duration) state.anim.time = 0;
      sampleAnim(state.anim.time);
      clockSync += dt;
      if (clockSync > 0.15) {
        clockSync = 0;
        $('#anim-time').value = String(state.anim.time);
        $('#anim-time-label').textContent = state.anim.time.toFixed(2) + 's';
        refreshPropsValues();
      }
    }

    renderer.render(scene, camera);
  }

  // ------------------------------------------------------------------ boot
  function welcomeScene() {
    createPart('block', { name: 'Base', position: [0, 0.25, 0], size: [6, 0.5, 6], color: '#1d3a32', material: 'concrete' });
    createPart('block', { name: 'Tower', position: [-1.4, 1.5, 0], size: [1, 2, 1], color: '#5fe0b8' });
    createPart('ball', { name: 'Lamp', position: [1.4, 1.5, 0], color: '#ffcf5c', material: 'neon' });
  }

  function boot() {
    resize();
    updateCamera();
    buildGizmo();

    var restored = false;
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        loadData(JSON.parse(raw), { silent: true, noSave: true });
        restored = true;
      }
    } catch (err) {
      restored = false;
    }
    if (!restored || !state.parts.length) welcomeScene();

    var savedCode = null;
    try { savedCode = localStorage.getItem(CODE_KEY); } catch (err) {}
    $('#code').value = savedCode || SAMPLE_CODE;

    selectPart(null);
    refreshSceneUI();
    refreshProps();
    refreshAnimUI();
    setMode('select');
    markDirty();
    renderer.setAnimationLoop(frame);

    // console access: window.STUDIO is the same API the Code tab uses
    window.STUDIO = studioApi;
    window.__studio = {
      state: state, camera: camera, scene: scene, gizmo: gizmo, canvas: canvas,
      project: function (v) {
        var p = new T.Vector3(v.x, v.y, v.z).project(camera);
        var r = canvas.getBoundingClientRect();
        return { x: r.left + (p.x * 0.5 + 0.5) * r.width, y: r.top + (-p.y * 0.5 + 0.5) * r.height };
      }
    };

    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () {});
    }
  }

  boot();
})();
