/* Steel Duel — renderer: top-down 2D, pre-baked arena, hand-drawn tanks */
(function (root) {
  'use strict';
  var SD = root.SD = root.SD || {};
  var M = SD.math;
  var clamp = M.clamp, lerp = M.lerp, rand = M.rand;

  function R(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(2, root.devicePixelRatio || 1);
    this.w = 0; this.h = 0;
    this.floor = null; this.decalCv = null; this.decalCtx = null;
    this.floorLayout = -1;
    this.cam = { x: SD.WORLD / 2, y: SD.WORLD / 2, scale: 1 };
    this.shake = 0;
    this.resize();
  }

  R.prototype.resize = function () {
    var w = this.cv.clientWidth || root.innerWidth;
    var h = this.cv.clientHeight || root.innerHeight;
    this.w = w; this.h = h;
    this.cv.width = Math.floor(w * this.dpr);
    this.cv.height = Math.floor(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };

  /* ---------- arena art ---------- */
  R.prototype.buildFloor = function (battle) {
    var S = 2; // supersample for the baked arena
    var W = SD.WORLD;
    var cv = root.document.createElement('canvas');
    cv.width = W * S; cv.height = W * S;
    var g = cv.getContext('2d');
    g.scale(S, S);

    // base concrete
    var grad = g.createLinearGradient(0, 0, W, W);
    grad.addColorStop(0, '#3a3d42');
    grad.addColorStop(0.45, '#33363b');
    grad.addColorStop(1, '#2b2e33');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, W);

    // grain
    for (var i = 0; i < 5200; i++) {
      var x = Math.random() * W, y = Math.random() * W;
      var a = Math.random() * 0.055;
      g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,' + a + ')' : 'rgba(0,0,0,' + a * 1.6 + ')';
      g.fillRect(x, y, rand(1, 3.4), rand(1, 3.4));
    }

    // slab joints
    g.strokeStyle = 'rgba(0,0,0,0.22)';
    g.lineWidth = 2;
    for (var k = 1; k < 8; k++) {
      var p = (W / 8) * k;
      g.beginPath(); g.moveTo(p, 0); g.lineTo(p, W); g.stroke();
      g.beginPath(); g.moveTo(0, p); g.lineTo(W, p); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,0.035)';
    g.lineWidth = 1;
    for (var k2 = 1; k2 < 8; k2++) {
      var p2 = (W / 8) * k2 + 1.5;
      g.beginPath(); g.moveTo(p2, 0); g.lineTo(p2, W); g.stroke();
      g.beginPath(); g.moveTo(0, p2); g.lineTo(W, p2); g.stroke();
    }

    // stains, sand drifts, tyre scuffs
    for (var s = 0; s < 34; s++) {
      var sx = rand(80, W - 80), sy = rand(80, W - 80), r = rand(24, 92);
      var rg = g.createRadialGradient(sx, sy, 0, sx, sy, r);
      var dark = Math.random() < 0.55;
      rg.addColorStop(0, dark ? 'rgba(18,18,20,0.30)' : 'rgba(150,138,112,0.16)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.beginPath(); g.arc(sx, sy, r, 0, Math.PI * 2); g.fill();
    }

    // cracks
    g.strokeStyle = 'rgba(0,0,0,0.34)';
    for (var c = 0; c < 26; c++) {
      var cx = rand(0, W), cy = rand(0, W), a0 = rand(0, Math.PI * 2);
      g.lineWidth = rand(0.7, 1.8);
      g.beginPath(); g.moveTo(cx, cy);
      for (var seg = 0; seg < 5; seg++) {
        a0 += rand(-0.7, 0.7);
        cx += Math.cos(a0) * rand(10, 34); cy += Math.sin(a0) * rand(10, 34);
        g.lineTo(cx, cy);
      }
      g.stroke();
    }

    // centre marking
    g.save();
    g.translate(W / 2, W / 2);
    g.strokeStyle = 'rgba(220,196,120,0.10)';
    g.lineWidth = 6;
    g.beginPath(); g.arc(0, 0, 210, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2;
    g.beginPath(); g.arc(0, 0, 190, 0, Math.PI * 2); g.stroke();
    g.restore();

    // hazard border
    var band = 26;
    g.save();
    g.beginPath(); g.rect(0, 0, W, W); g.rect(band, band, W - band * 2, W - band * 2);
    g.clip('evenodd');
    g.fillStyle = '#1c1f23'; g.fillRect(0, 0, W, W);
    for (var hx = -W; hx < W * 2; hx += 44) {
      g.fillStyle = 'rgba(214,168,64,0.30)';
      g.beginPath();
      g.moveTo(hx, 0); g.lineTo(hx + 22, 0); g.lineTo(hx + 22 - W, W); g.lineTo(hx - W, W);
      g.closePath(); g.fill();
    }
    g.restore();
    g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 3;
    g.strokeRect(band, band, W - band * 2, W - band * 2);

    // arena lighting: warm pools from the floods, cool shade between them
    var lamps = [[0.22, 0.2], [0.78, 0.24], [0.5, 0.62], [0.16, 0.82], [0.84, 0.78]];
    for (var li = 0; li < lamps.length; li++) {
      var lx = lamps[li][0] * W, ly = lamps[li][1] * W;
      var lg = g.createRadialGradient(lx, ly, 0, lx, ly, 430);
      lg.addColorStop(0, 'rgba(255,214,150,0.085)');
      lg.addColorStop(0.45, 'rgba(255,200,130,0.032)');
      lg.addColorStop(1, 'rgba(255,190,120,0)');
      g.fillStyle = lg;
      g.beginPath(); g.arc(lx, ly, 430, 0, Math.PI * 2); g.fill();
    }
    var shade = g.createRadialGradient(W / 2, W / 2, W * 0.25, W / 2, W / 2, W * 0.78);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.30)');
    g.fillStyle = shade;
    g.fillRect(0, 0, W, W);

    // wall drop shadows baked into the floor
    for (var wi = 0; wi < battle.walls.length; wi++) {
      var w = battle.walls[wi];
      g.fillStyle = 'rgba(0,0,0,0.38)';
      g.fillRect(w.x + 7, w.y + 9, w.w, w.h);
      g.fillStyle = 'rgba(0,0,0,0.20)';
      g.fillRect(w.x + 14, w.y + 18, w.w, w.h);
    }

    // scattered props so the arena reads as a used place, not a diagram
    var seed = battle.layout * 7919 + 13;
    function rng() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
    function freeSpot(pad) {
      for (var tries = 0; tries < 70; tries++) {
        var x = 80 + rng() * (W - 160), y = 80 + rng() * (W - 160), ok = true;
        for (var i = 0; i < battle.walls.length; i++) {
          var wl = battle.walls[i];
          if (x > wl.x - pad && x < wl.x + wl.w + pad && y > wl.y - pad && y < wl.y + wl.h + pad) { ok = false; break; }
        }
        if (ok) return { x: x, y: y };
      }
      return null;
    }
    var sp;
    for (var bi = 0; bi < 15; bi++) { sp = freeSpot(30); if (sp) drawBarrel(g, sp.x, sp.y, 8 + rng() * 3.5, rng()); }
    for (var si = 0; si < 11; si++) { sp = freeSpot(34); if (sp) drawSandbags(g, sp.x, sp.y, rng); }
    for (var pi = 0; pi < 7; pi++) { sp = freeSpot(30); if (sp) drawPallet(g, sp.x, sp.y, rng() * Math.PI); }
    for (var ri = 0; ri < 16; ri++) { sp = freeSpot(20); if (sp) drawRubble(g, sp.x, sp.y, rng); }
    for (var ci = 0; ci < 40; ci++) {
      var cx2 = 60 + rng() * (W - 120), cy2 = 60 + rng() * (W - 120);
      drawCasing(g, cx2, cy2, rng() * Math.PI, rng);
    }

    this.floor = cv;
    this.floorLayout = battle.layout;

    var dc = root.document.createElement('canvas');
    dc.width = W * S; dc.height = W * S;
    var dg = dc.getContext('2d');
    dg.scale(S, S);
    this.decalCv = dc; this.decalCtx = dg;
    this.decalDrawn = 0;
  };

  /* ---------- decals (treads, scorch) ---------- */
  R.prototype.syncDecals = function (battle) {
    if (!this.decalCtx) return;
    var g = this.decalCtx;
    while (this.decalDrawn < battle.decals.length) {
      var d = battle.decals[this.decalDrawn++];
      if (d.kind === 'tread') {
        g.save();
        g.translate(d.x, d.y); g.rotate(d.a);
        g.fillStyle = 'rgba(10,10,12,0.10)';
        g.fillRect(-5, -18, 10, 6);
        g.fillRect(-5, 12, 10, 6);
        g.restore();
      } else if (d.kind === 'scorch') {
        var rg = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
        rg.addColorStop(0, 'rgba(8,7,6,0.72)');
        rg.addColorStop(0.6, 'rgba(14,12,10,0.42)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg;
        g.beginPath(); g.arc(d.x, d.y, d.r, 0, Math.PI * 2); g.fill();
      }
    }
  };


  /* ---------- arena props (baked into the floor) ---------- */
  function drawBarrel(g, x, y, r, tone) {
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,0.34)';
    g.beginPath(); g.ellipse(3, 4, r * 1.1, r * 0.95, 0, 0, Math.PI * 2); g.fill();
    var base = tone < 0.33 ? ['#5c6a4a', '#43503a'] : tone < 0.66 ? ['#6a4a3a', '#4c3226'] : ['#4a5560', '#333b44'];
    var gr = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.15, 0, 0, r);
    gr.addColorStop(0, base[0]); gr.addColorStop(1, base[1]);
    g.fillStyle = gr;
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1.2; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.16)';
    g.beginPath(); g.arc(0, 0, r * 0.62, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.10)';
    g.beginPath(); g.arc(0, 0, r * 0.3, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(150,80,40,0.22)';
    g.fillRect(-r * 0.3, -r * 0.9, r * 0.5, r * 0.7);
    g.restore();
  }

  function drawSandbags(g, x, y, rng) {
    g.save(); g.translate(x, y);
    var n = 4 + Math.floor(rng() * 3);
    for (var i = 0; i < n; i++) {
      var bx = (rng() - 0.5) * 40, by = (rng() - 0.5) * 26;
      g.fillStyle = 'rgba(0,0,0,0.26)';
      g.beginPath(); g.ellipse(bx + 2, by + 3, 10, 6, rng() * 0.6, 0, Math.PI * 2); g.fill();
      var gr = g.createLinearGradient(bx, by - 7, bx, by + 7);
      gr.addColorStop(0, '#6e644d'); gr.addColorStop(1, '#494334');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(bx, by, 10, 6, rng() * 0.6, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.stroke();
    }
    g.restore();
  }

  function drawPallet(g, x, y, a) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(-17, -11, 36, 24);
    g.fillStyle = '#6a5334';
    g.fillRect(-18, -13, 36, 26);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    for (var i = 0; i < 4; i++) g.fillRect(-18, -13 + i * 7, 36, 1.6);
    g.fillStyle = 'rgba(255,225,180,0.10)';
    g.fillRect(-18, -13, 36, 1.6);
    g.restore();
  }

  function drawRubble(g, x, y, rng) {
    for (var i = 0; i < 9; i++) {
      var rx = x + (rng() - 0.5) * 34, ry = y + (rng() - 0.5) * 26;
      var sz = 1.6 + rng() * 4;
      g.fillStyle = rng() < 0.5 ? 'rgba(118,122,128,0.26)' : 'rgba(66,68,74,0.42)';
      g.beginPath();
      g.moveTo(rx - sz, ry);
      g.lineTo(rx - sz * 0.2, ry - sz * 0.8);
      g.lineTo(rx + sz, ry - sz * 0.1);
      g.lineTo(rx + sz * 0.3, ry + sz * 0.7);
      g.closePath(); g.fill();
    }
  }

  function drawCasing(g, x, y, a, rng) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = 'rgba(190,150,70,0.55)';
    g.fillRect(-3, -1, 6, 2);
    g.restore();
  }

  /* ---------- walls ---------- */
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  R.prototype.drawWall = function (g, w) {
    var bevel = 7;
    if (w.t === 'crate') {
      var wg = g.createLinearGradient(w.x, w.y, w.x + w.w, w.y + w.h);
      wg.addColorStop(0, '#7a5a35');
      wg.addColorStop(0.5, '#6a4d2c');
      wg.addColorStop(1, '#573f24');
      g.fillStyle = wg;
      roundRect(g, w.x, w.y, w.w, w.h, 3); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = 'rgba(255,220,160,0.10)'; g.lineWidth = 1.4;
      for (var p = 1; p < 4; p++) {
        var py = w.y + (w.h / 4) * p;
        g.beginPath(); g.moveTo(w.x + 3, py); g.lineTo(w.x + w.w - 3, py); g.stroke();
      }
      g.fillStyle = 'rgba(40,42,46,0.85)';
      g.fillRect(w.x, w.y + w.h * 0.3, w.w, 4);
      g.fillRect(w.x, w.y + w.h * 0.66, w.w, 4);
      return;
    }
    var base = w.t === 'pillar' ? '#4a4e55' : '#565b62';
    var gd = g.createLinearGradient(w.x, w.y, w.x + w.w * 0.4, w.y + w.h);
    gd.addColorStop(0, '#6b7079');
    gd.addColorStop(0.35, base);
    gd.addColorStop(1, '#3c4046');
    g.fillStyle = gd;
    roundRect(g, w.x, w.y, w.w, w.h, 4); g.fill();

    // top bevel
    g.fillStyle = 'rgba(255,255,255,0.13)';
    g.fillRect(w.x + 2, w.y + 2, w.w - 4, 3);
    g.fillStyle = 'rgba(0,0,0,0.30)';
    g.fillRect(w.x + 2, w.y + w.h - 4, w.w - 4, 3);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(w.x + w.w - 4, w.y + 2, 3, w.h - 4);

    // concrete texture
    g.save();
    roundRect(g, w.x, w.y, w.w, w.h, 4); g.clip();
    var n = Math.min(46, Math.floor((w.w * w.h) / 900));
    for (var i = 0; i < n; i++) {
      g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.10)';
      g.fillRect(w.x + Math.random() * w.w, w.y + Math.random() * w.h, rand(2, 6), rand(2, 6));
    }
    // chips on the edges
    g.fillStyle = 'rgba(30,32,36,0.55)';
    for (var c = 0; c < 5; c++) {
      var cxp = w.x + Math.random() * w.w, cyp = Math.random() < 0.5 ? w.y + 1 : w.y + w.h - 3;
      g.beginPath(); g.arc(cxp, cyp, rand(1.6, 4.2), 0, Math.PI * 2); g.fill();
    }
    g.restore();

    // rust streaks
    g.fillStyle = 'rgba(120,72,40,0.18)';
    for (var r = 0; r < 3; r++) {
      g.fillRect(w.x + rand(4, w.w - 8), w.y + rand(0, w.h * 0.5), rand(2, 5), rand(6, w.h * 0.5));
    }
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1.6;
    roundRect(g, w.x, w.y, w.w, w.h, 4); g.stroke();
  };

  /* ---------- tank ---------- */
  R.prototype.drawTank = function (g, t, time) {
    var col = t.color === 'a'
      ? { body: '#5a4d42', body2: '#73655a', patch: '#7d6a4e', trim: '#c9552f', accent: '#ff8a5d' }
      : { body: '#3d4f5a', body2: '#4e6473', patch: '#4d6a80', trim: '#2f9fc9', accent: '#6fd6ff' };

    g.save();
    g.translate(t.x, t.y);
    g.rotate(t.angle);

    // shadow
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.beginPath(); g.ellipse(3, 5, 29, 26, 0, 0, Math.PI * 2); g.fill();
    // contact glow so the tank separates from the floor
    var cg = g.createRadialGradient(0, 0, 12, 0, 0, 34);
    cg.addColorStop(0, t.color === 'a' ? 'rgba(255,90,60,0.20)' : 'rgba(67,200,255,0.20)');
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = cg;
    g.beginPath(); g.arc(0, 0, 34, 0, Math.PI * 2); g.fill();

    // treads
    for (var side = -1; side <= 1; side += 2) {
      var ty = side * 15;
      g.fillStyle = '#1d2024';
      roundRect(g, -22, ty - 8, 44, 16, 4); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.8)'; g.lineWidth = 1.2; g.stroke();
      // links
      g.fillStyle = 'rgba(150,155,160,0.22)';
      var phase = ((t.tread % 8) + 8) % 8;
      for (var lx = -20 + phase; lx < 22; lx += 8) {
        g.fillRect(lx, ty - 6.5, 3.4, 13);
      }
      g.fillStyle = 'rgba(255,255,255,0.05)';
      g.fillRect(-22, ty - 7.5, 44, 2);
    }

    // hull
    var hg = g.createLinearGradient(0, -16, 0, 16);
    hg.addColorStop(0, col.body2);
    hg.addColorStop(0.5, col.body);
    hg.addColorStop(1, '#26221e');
    g.fillStyle = hg;
    roundRect(g, -20, -13, 40, 26, 5); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.65)'; g.lineWidth = 1.6; g.stroke();

    // camo patches
    g.save();
    roundRect(g, -20, -13, 40, 26, 5); g.clip();
    g.fillStyle = 'rgba(0,0,0,0.16)';
    g.beginPath(); g.ellipse(-6, -6, 9, 5, 0.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(9, 7, 7, 4, -0.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = col.patch + '55';
    g.beginPath(); g.ellipse(2, -8, 11, 4, 0.1, 0, Math.PI * 2); g.fill();
    // front plate highlight
    g.fillStyle = 'rgba(255,255,255,0.07)';
    g.fillRect(-20, -13, 6, 26);
    g.restore();

    // front wedge
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.beginPath(); g.moveTo(20, -10); g.lineTo(26, 0); g.lineTo(20, 10); g.closePath(); g.fill();

    // rivets
    g.fillStyle = 'rgba(220,220,220,0.20)';
    for (var rv = 0; rv < 5; rv++) {
      g.beginPath(); g.arc(-16 + rv * 8, -11, 1.1, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(-16 + rv * 8, 11, 1.1, 0, Math.PI * 2); g.fill();
    }

    // damage scorch
    if (t.hp < SD.HP_MAX) {
      var dmg = 1 - t.hp / SD.HP_MAX;
      g.fillStyle = 'rgba(10,8,6,' + (0.25 + dmg * 0.5) + ')';
      g.beginPath(); g.ellipse(-8, 4, 6 + dmg * 6, 4 + dmg * 4, 0.6, 0, Math.PI * 2); g.fill();
      if (dmg > 0.55) { g.beginPath(); g.ellipse(6, -6, 5, 3, -0.4, 0, Math.PI * 2); g.fill(); }
    }

    // turret
    var rec = t.recoil * 4;
    g.save();
    g.rotate(M.angWrap(t.turret - t.angle));
    // barrel
    g.fillStyle = '#2a2d31';
    g.fillRect(10 - rec, -3.4, 30, 6.8);
    g.fillStyle = 'rgba(255,255,255,0.10)';
    g.fillRect(10 - rec, -3.4, 30, 1.6);
    g.fillStyle = '#3a3e44';
    g.fillRect(34 - rec, -4.6, 8, 9.2);       // muzzle brake
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(41 - rec, -3.2, 2, 6.4);

    // turret body
    var tg = g.createRadialGradient(-3, -4, 2, 0, 0, 17);
    tg.addColorStop(0, col.body2);
    tg.addColorStop(1, col.body);
    g.fillStyle = tg;
    g.beginPath(); g.arc(0, 0, 13.5, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.beginPath(); g.arc(3, 2, 9, 0, Math.PI * 2); g.fill();
    // hatch
    g.fillStyle = '#22252a';
    g.beginPath(); g.arc(-3, 0, 5.2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.stroke();
    // commander colour stripe
    g.strokeStyle = col.accent;
    g.globalAlpha = 0.75; g.lineWidth = 1.8;
    g.beginPath(); g.arc(0, 0, 11, -0.9, 0.9); g.stroke();
    g.globalAlpha = 1;

    // muzzle flash
    if (t.muzzle > 0) {
      var mf = t.muzzle / 0.09;
      g.save();
      g.translate(42 - rec, 0);
      var fg = g.createRadialGradient(0, 0, 0, 0, 0, 26 * mf);
      fg.addColorStop(0, 'rgba(255,246,210,' + (0.95 * mf) + ')');
      fg.addColorStop(0.4, 'rgba(255,180,80,' + (0.55 * mf) + ')');
      fg.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = fg;
      g.beginPath(); g.arc(0, 0, 26 * mf, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,250,225,' + (0.9 * mf) + ')';
      g.beginPath(); g.moveTo(0, -4 * mf); g.lineTo(18 * mf, 0); g.lineTo(0, 4 * mf); g.closePath(); g.fill();
      g.restore();
    }
    g.restore();

    // antenna with wobble
    g.strokeStyle = 'rgba(30,30,32,0.9)'; g.lineWidth = 1.3;
    var wob = Math.sin(time * 6 + t.x * 0.02) * 2.4;
    g.beginPath(); g.moveTo(-9, -11); g.quadraticCurveTo(-14, -18 + wob * 0.3, -19, -24 + wob); g.stroke();

    // hit flash
    if (t.flash > 0) {
      g.globalAlpha = (t.flash / 0.22) * 0.75;
      g.fillStyle = '#fff';
      roundRect(g, -22, -18, 46, 36, 8); g.fill();
      g.globalAlpha = 1;
    }
    g.restore();

    // world-space name tag + armour bar
    var accent = t.color === 'a' ? '#ff7a4d' : '#5cd0ff';
    g.save();
    g.font = 'bold 15px ui-monospace, "DejaVu Sans Mono", monospace';
    g.textAlign = 'center';
    g.fillStyle = accent;
    g.globalAlpha = 0.62;
    g.fillText(t.name, t.x, t.y + 44);
    g.globalAlpha = 1;
    // armour bar
    var bw = 40, bh = 4.5, bx = t.x - bw / 2, by = t.y - 40;
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(bx, by, bw, bh);
    var frac = Math.max(0, t.hp / SD.HP_MAX);
    g.fillStyle = accent;
    g.fillRect(bx, by, bw * frac, bh);
    g.restore();
  };

  /* ---------- bullets ---------- */
  R.prototype.drawBullet = function (g, b) {
    var sp = M.len(b.vx, b.vy) || 1;
    var ux = b.vx / sp, uy = b.vy / sp;
    // trail
    if (b.trail.length > 3) {
      g.strokeStyle = 'rgba(255,214,140,0.10)';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(b.trail[0], b.trail[1]);
      for (var i = 2; i < b.trail.length; i += 2) g.lineTo(b.trail[i], b.trail[i + 1]);
      g.stroke();
      g.strokeStyle = 'rgba(255,240,200,0.42)';
      g.lineWidth = 2;
      g.stroke();
    }
    // tracer
    g.strokeStyle = 'rgba(255,225,150,0.85)';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(b.x - ux * 18, b.y - uy * 18); g.lineTo(b.x, b.y); g.stroke();
    var rg = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, 9);
    rg.addColorStop(0, 'rgba(255,255,235,0.95)');
    rg.addColorStop(0.35, 'rgba(255,200,90,0.65)');
    rg.addColorStop(1, 'rgba(255,150,40,0)');
    g.fillStyle = rg;
    g.beginPath(); g.arc(b.x, b.y, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fffdf2';
    g.beginPath(); g.arc(b.x, b.y, 2.6, 0, Math.PI * 2); g.fill();
  };

  /* ---------- particles ---------- */
  R.prototype.drawParticles = function (g, ps) {
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      var k = 1 - p.age / p.life;
      if (p.kind === 'spark') {
        g.globalAlpha = Math.max(0, k);
        g.fillStyle = p.color;
        g.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        g.globalAlpha = 1;
      } else if (p.kind === 'smoke') {
        g.globalAlpha = Math.max(0, k * 0.7);
        g.fillStyle = p.color;
        g.beginPath(); g.arc(p.x, p.y, p.size * (1.4 - k * 0.4), 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1;
      } else if (p.kind === 'ring') {
        g.globalAlpha = Math.max(0, k * 0.8);
        g.strokeStyle = p.color;
        g.lineWidth = 3 * k + 1;
        g.beginPath(); g.arc(p.x, p.y, p.size * (1 - k) + 6, 0, Math.PI * 2); g.stroke();
        g.globalAlpha = 1;
      }
    }
  };

  /* ---------- camera ---------- */
  R.prototype.updateCam = function (battle, view, availW, availH) {
    var pts = [];
    for (var i = 0; i < battle.tanks.length; i++) {
      var t = battle.tanks[i];
      if (t.alive) pts.push(t);
    }
    if (!pts.length) pts = battle.tanks;
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (var k = 0; k < pts.length; k++) {
      minX = Math.min(minX, pts[k].x); maxX = Math.max(maxX, pts[k].x);
      minY = Math.min(minY, pts[k].y); maxY = Math.max(maxY, pts[k].y);
    }
    var margin = 150;
    var minSpan = 500;
    var needW = Math.max((maxX - minX) + margin * 2, minSpan);
    var needH = Math.max((maxY - minY) + margin * 2, minSpan * (availH / availW));
    var scale = Math.min(availW / needW, availH / needH);
    scale = Math.max(scale, Math.max(availW, availH) / SD.WORLD);
    var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    var fm = view.focusMix || 0;
    if (view.focus && fm > 0) {
      cx = M.lerp(cx, view.focus.x, fm * 0.85);
      cy = M.lerp(cy, view.focus.y, fm * 0.85);
    }
    var halfW = availW / (2 * scale), halfH = availH / (2 * scale);
    cx = halfW * 2 < SD.WORLD ? M.clamp(cx, halfW, SD.WORLD - halfW) : SD.WORLD / 2;
    cy = halfH * 2 < SD.WORLD ? M.clamp(cy, halfH, SD.WORLD - halfH) : SD.WORLD / 2;
    if (!isFinite(scale) || scale <= 0) scale = this.cam.scale > 0 ? this.cam.scale : 0.4;
    if (!isFinite(cx)) cx = SD.WORLD / 2;
    if (!isFinite(cy)) cy = SD.WORLD / 2;
    var kk = view.snap ? 1 : (1 - Math.pow(0.035, 1 / 60));
    this.cam.x = M.lerp(this.cam.x, cx, kk);
    this.cam.y = M.lerp(this.cam.y, cy, kk);
    this.cam.scale = M.lerp(this.cam.scale, scale, kk * 0.7);
    return this.cam;
  };

  /* ---------- main draw ---------- */
  R.prototype.draw = function (battle, view) {
    var g = this.ctx, W = this.w, H = this.h;
    var t = view.time;
    if (!this.floor || this.floorLayout !== battle.layout) this.buildFloor(battle);
    this.syncDecals(battle);

    g.clearRect(0, 0, W, H);
    g.fillStyle = '#07090c';
    g.fillRect(0, 0, W, H);

    // camera: frame both tanks, zoom in for close duels, follow the kill
    var padTop = 96, padBottom = 108, padSide = 6;
    var availW = Math.max(80, W - padSide * 2), availH = Math.max(80, H - padTop - padBottom);
    var cam = this.updateCam(battle, view, availW, availH);
    var sh = view.shake || 0;
    var ox = (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh;

    g.save();
    g.beginPath(); g.rect(0, padTop - 2, W, availH + 4); g.clip();
    g.translate(W / 2 + ox, padTop + availH / 2 + oy);
    g.scale(cam.scale, cam.scale);
    g.translate(-cam.x, -cam.y);

    // arena
    g.drawImage(this.floor, 0, 0, SD.WORLD, SD.WORLD);
    if (this.decalCv) g.drawImage(this.decalCv, 0, 0, SD.WORLD, SD.WORLD);

    // walls
    for (var i = 0; i < battle.walls.length; i++) this.drawWall(g, battle.walls[i]);

    // tanks
    for (var k = 0; k < battle.tanks.length; k++) {
      var tk = battle.tanks[k];
      if (!tk.alive) continue;
      this.drawTank(g, tk, t);
    }

    // bullets above tanks
    for (var b = 0; b < battle.bullets.length; b++) this.drawBullet(g, battle.bullets[b]);

    this.drawParticles(g, battle.particles);
    g.restore();

    // vignette
    var vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.62)');
    g.fillStyle = vg;
    g.fillRect(0, 0, W, H);
  };

  SD.Renderer = R;
})(typeof window !== 'undefined' ? window : globalThis);
