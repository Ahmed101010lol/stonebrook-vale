/* Steel Duel — simulation core (no DOM: runs in browser and in node for testing) */
(function (root) {
  'use strict';

  var SD = root.SD = root.SD || {};

  /* ---------------- math ---------------- */
  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randi(a, b) { return Math.floor(rand(a, b + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function angWrap(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
  function angTo(a, b) { return angWrap(b - a); }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function dist2(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return dx * dx + dy * dy; }
  function len(x, y) { return Math.sqrt(x * x + y * y); }

  SD.math = { TAU: TAU, clamp: clamp, lerp: lerp, rand: rand, randi: randi, pick: pick,
    angWrap: angWrap, angTo: angTo, dist: dist, dist2: dist2, len: len };

  /* ---------------- world ---------------- */
  SD.WORLD = 1600;          // arena size in world units (square)
  SD.TANK_R = 24;           // tank hull collision radius
  SD.BULLET_R = 4.6;
  SD.BULLET_SPEED = 520;
  SD.MAX_BOUNCES = 5;
  SD.BULLET_LIFE = 9;      // seconds before a wandering round fizzles out
  SD.HP_MAX = 100;
  SD.DMG = 10;
  SD.CD_BASE = 1.6;        // starting reload (seconds)
  SD.CD_FLOOR = 0.33;       // fastest reload, ~2.4 shots/sec
  SD.CD_STEP = 3;           // seconds between reload upgrades
  SD.CD_FACTOR = 0.83;

  SD.reloadFor = function (t) {
    var steps = Math.floor(t / SD.CD_STEP);
    return Math.max(SD.CD_FLOOR, SD.CD_BASE * Math.pow(SD.CD_FACTOR, steps));
  };

  /* Wall layouts. Coordinates are in world units. Each map is deliberately
     composed: a central hard cover, flanking corridors, crate clusters. */
  var LAYOUTS = [
    { name: 'THE FOUNDRY', walls: [
      // central bunker
      { x: 700, y: 700, w: 200, h: 60, t: 'concrete' },
      { x: 700, y: 840, w: 200, h: 60, t: 'concrete' },
      { x: 700, y: 760, w: 46, h: 80, t: 'concrete' },
      { x: 854, y: 760, w: 46, h: 80, t: 'concrete' },
      // long dividers
      { x: 250, y: 380, w: 60, h: 300, t: 'concrete' },
      { x: 1290, y: 380, w: 60, h: 300, t: 'concrete' },
      { x: 250, y: 920, w: 60, h: 300, t: 'concrete' },
      { x: 1290, y: 920, w: 60, h: 300, t: 'concrete' },
      // pillars
      { x: 560, y: 250, w: 70, h: 70, t: 'pillar' },
      { x: 970, y: 250, w: 70, h: 70, t: 'pillar' },
      { x: 560, y: 1280, w: 70, h: 70, t: 'pillar' },
      { x: 970, y: 1280, w: 70, h: 70, t: 'pillar' },
      // crates
      { x: 420, y: 760, w: 54, h: 54, t: 'crate' },
      { x: 1126, y: 760, w: 54, h: 54, t: 'crate' },
      { x: 420, y: 814, w: 54, h: 54, t: 'crate' },
      { x: 1126, y: 814, w: 54, h: 54, t: 'crate' },
      { x: 760, y: 430, w: 54, h: 54, t: 'crate' },
      { x: 786, y: 484, w: 54, h: 54, t: 'crate' },
      { x: 760, y: 1100, w: 54, h: 54, t: 'crate' },
      { x: 786, y: 1154, w: 54, h: 54, t: 'crate' }
    ]},
    { name: 'CROSSFIRE', walls: [
      { x: 660, y: 180, w: 80, h: 240, t: 'concrete' },
      { x: 860, y: 180, w: 80, h: 240, t: 'concrete' },
      { x: 660, y: 1180, w: 80, h: 240, t: 'concrete' },
      { x: 860, y: 1180, w: 80, h: 240, t: 'concrete' },
      { x: 180, y: 660, w: 240, h: 80, t: 'concrete' },
      { x: 1180, y: 660, w: 240, h: 80, t: 'concrete' },
      { x: 180, y: 860, w: 240, h: 80, t: 'concrete' },
      { x: 1180, y: 860, w: 240, h: 80, t: 'concrete' },
      { x: 740, y: 740, w: 120, h: 120, t: 'pillar' },
      { x: 300, y: 300, w: 60, h: 60, t: 'pillar' },
      { x: 1240, y: 300, w: 60, h: 60, t: 'pillar' },
      { x: 300, y: 1240, w: 60, h: 60, t: 'pillar' },
      { x: 1240, y: 1240, w: 60, h: 60, t: 'pillar' },
      { x: 500, y: 520, w: 54, h: 54, t: 'crate' },
      { x: 554, y: 520, w: 54, h: 54, t: 'crate' },
      { x: 992, y: 1026, w: 54, h: 54, t: 'crate' },
      { x: 1046, y: 1026, w: 54, h: 54, t: 'crate' },
      { x: 500, y: 1026, w: 54, h: 54, t: 'crate' },
      { x: 992, y: 520, w: 54, h: 54, t: 'crate' }
    ]},
    { name: 'THE GAUNTLET', walls: [
      { x: 300, y: 240, w: 1000, h: 56, t: 'concrete' },
      { x: 300, y: 1304, w: 1000, h: 56, t: 'concrete' },
      { x: 420, y: 480, w: 56, h: 200, t: 'concrete' },
      { x: 1124, y: 480, w: 56, h: 200, t: 'concrete' },
      { x: 420, y: 920, w: 56, h: 200, t: 'concrete' },
      { x: 1124, y: 920, w: 56, h: 200, t: 'concrete' },
      { x: 740, y: 640, w: 120, h: 56, t: 'concrete' },
      { x: 740, y: 904, w: 120, h: 56, t: 'concrete' },
      { x: 740, y: 696, w: 56, h: 60, t: 'concrete' },
      { x: 804, y: 844, w: 56, h: 60, t: 'concrete' },
      { x: 660, y: 760, w: 70, h: 70, t: 'pillar' },
      { x: 870, y: 760, w: 70, h: 70, t: 'pillar' },
      { x: 200, y: 760, w: 54, h: 54, t: 'crate' },
      { x: 1346, y: 786, w: 54, h: 54, t: 'crate' },
      { x: 620, y: 360, w: 54, h: 54, t: 'crate' },
      { x: 926, y: 1186, w: 54, h: 54, t: 'crate' }
    ]},
    { name: 'SCRAPYARD', walls: [
      { x: 240, y: 240, w: 300, h: 56, t: 'concrete' },
      { x: 1060, y: 240, w: 300, h: 56, t: 'concrete' },
      { x: 240, y: 1304, w: 300, h: 56, t: 'concrete' },
      { x: 1060, y: 1304, w: 300, h: 56, t: 'concrete' },
      { x: 700, y: 300, w: 56, h: 200, t: 'concrete' },
      { x: 844, y: 300, w: 56, h: 200, t: 'concrete' },
      { x: 700, y: 1100, w: 56, h: 200, t: 'concrete' },
      { x: 844, y: 1100, w: 56, h: 200, t: 'concrete' },
      { x: 700, y: 700, w: 200, h: 56, t: 'concrete' },
      { x: 700, y: 844, w: 200, h: 56, t: 'concrete' },
      { x: 420, y: 640, w: 60, h: 60, t: 'pillar' },
      { x: 1120, y: 900, w: 60, h: 60, t: 'pillar' },
      { x: 1120, y: 640, w: 60, h: 60, t: 'pillar' },
      { x: 420, y: 900, w: 60, h: 60, t: 'pillar' },
      { x: 300, y: 500, w: 54, h: 54, t: 'crate' },
      { x: 354, y: 500, w: 54, h: 54, t: 'crate' },
      { x: 300, y: 554, w: 54, h: 54, t: 'crate' },
      { x: 1192, y: 1046, w: 54, h: 54, t: 'crate' },
      { x: 1246, y: 1046, w: 54, h: 54, t: 'crate' },
      { x: 1192, y: 992, w: 54, h: 54, t: 'crate' },
      { x: 1000, y: 700, w: 54, h: 54, t: 'crate' },
      { x: 546, y: 846, w: 54, h: 54, t: 'crate' }
    ]}
  ];

  SD.layoutCount = LAYOUTS.length;

  /* geometry queries */
  function circleRect(cx, cy, r, w) {
    var nx = clamp(cx, w.x, w.x + w.w), ny = clamp(cy, w.y, w.y + w.h);
    var dx = cx - nx, dy = cy - ny, d2 = dx * dx + dy * dy;
    if (d2 > r * r) return null;
    var d = Math.sqrt(d2);
    if (d < 1e-6) {
      // center inside: push out on the shallowest axis
      var left = cx - w.x, right = w.x + w.w - cx, top = cy - w.y, bottom = w.y + w.h - cy;
      var m = Math.min(left, right, top, bottom);
      if (m === left) return { nx: -1, ny: 0, pen: left + r };
      if (m === right) return { nx: 1, ny: 0, pen: right + r };
      if (m === top) return { nx: 0, ny: -1, pen: top + r };
      return { nx: 0, ny: 1, pen: bottom + r };
    }
    return { nx: dx / d, ny: dy / d, pen: r - d };
  }

  // segment (x0,y0)->(x1,y1) against rect; returns {t, nx, ny} for earliest hit
  function segRect(x0, y0, x1, y1, w, pad) {
    pad = pad || 0;
    var minx = w.x - pad, maxx = w.x + w.w + pad, miny = w.y - pad, maxy = w.y + w.h + pad;
    var dx = x1 - x0, dy = y1 - y0;
    var tmin = 0, tmax = 1, nx = 0, ny = 0;
    if (Math.abs(dx) < 1e-9) {
      if (x0 < minx || x0 > maxx) return null;
    } else {
      var t1 = (minx - x0) / dx, t2 = (maxx - x0) / dx;
      var sign = -1;
      if (t1 > t2) { var tt = t1; t1 = t2; t2 = tt; sign = 1; }
      if (t1 > tmin) { tmin = t1; nx = sign; ny = 0; }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }
    if (Math.abs(dy) < 1e-9) {
      if (y0 < miny || y0 > maxy) return null;
    } else {
      var u1 = (miny - y0) / dy, u2 = (maxy - y0) / dy;
      var sign2 = -1;
      if (u1 > u2) { var uu = u1; u1 = u2; u2 = uu; sign2 = 1; }
      if (u1 > tmin) { tmin = u1; nx = 0; ny = sign2; }
      if (u2 < tmax) tmax = u2;
      if (tmin > tmax) return null;
    }
    if (tmin < 0 || tmin > 1) return null;
    return { t: tmin, nx: nx, ny: ny, x: x0 + dx * tmin, y: y0 + dy * tmin };
  }

  SD.circleRect = circleRect;
  SD.segRect = segRect;

  function losClear(walls, x0, y0, x1, y1, pad) {
    for (var i = 0; i < walls.length; i++) {
      if (segRect(x0, y0, x1, y1, walls[i], pad === undefined ? 2 : pad)) return false;
    }
    return true;
  }
  SD.losClear = losClear;

  /* ---------------- entities ---------------- */
  function Tank(id, cfg) {
    this.id = id;
    this.name = cfg.name;
    this.color = cfg.color;
    this.x = cfg.x; this.y = cfg.y;
    this.angle = cfg.angle;          // hull facing
    this.turret = cfg.angle;         // turret facing
    this.vx = 0; this.vy = 0;
    this.hp = SD.HP_MAX;
    this.alive = true;
    this.cool = 0.9;                 // seconds until next shot
    this.recoil = 0;
    this.tread = 0;                  // tread animation offset
    this.flash = 0;                  // hit flash timer
    this.muzzle = 0;                 // muzzle flash timer
    this.shots = 0; this.hits = 0; this.bounces = 0; this.dodges = 0; this.travelled = 0;
    this.lastShotAt = -99;
    this.stuckTimer = 0;
    this.dead = false;
    this.smoke = 0;
  }

  function Bullet(owner, x, y, a, speed) {
    this.owner = owner;
    this.x = x; this.y = y;
    this.vx = Math.cos(a) * speed;
    this.vy = Math.sin(a) * speed;
    this.life = 0;
    this.bounces = 0;
    this.r = SD.BULLET_R;
    this.trail = [];
    this.dead = false;
    this.age = 0;
    this._dodgedBy = {};
  }

  /* ---------------- battle ---------------- */
  function Battle(opts) {
    opts = opts || {};
    this.layout = (opts.layout === undefined) ? randi(0, LAYOUTS.length - 1) : opts.layout;
    var L = LAYOUTS[this.layout];
    this.layoutName = L.name;
    this.walls = L.walls.map(function (w) { return { x: w.x, y: w.y, w: w.w, h: w.h, t: w.t }; });
    this.W = SD.WORLD;
    this.time = 0;
    this.bullets = [];
    this.particles = [];
    this.decals = [];
    this.events = [];
    this.over = false;
    this.winner = null;
    this.killInfo = null;
    this.roundSerial = 0;
    var pad = 170;
    this.tanks = [
      new Tank(0, { name: 'VIPER', color: 'a', x: pad, y: this.W - pad, angle: -Math.PI / 4 }),
      new Tank(1, { name: 'HAVOC', color: 'b', x: this.W - pad, y: pad, angle: Math.PI * 0.75 })
    ];
    this.ai = [new SD.AI(this, this.tanks[0]), new SD.AI(this, this.tanks[1])];
    this.spawnClear();
  }

  Battle.prototype.spawnClear = function () {
    for (var i = 0; i < this.tanks.length; i++) {
      var t = this.tanks[i];
      var guard = 0;
      while (guard++ < 60) {
        var hit = false;
        for (var j = 0; j < this.walls.length; j++) {
          if (circleRect(t.x, t.y, SD.TANK_R + 12, this.walls[j])) { hit = true; break; }
        }
        if (!hit) break;
        t.x += (i === 0 ? 1 : -1) * 34;
        t.y += (i === 0 ? -1 : 1) * 34;
        t.x = clamp(t.x, 60, this.W - 60); t.y = clamp(t.y, 60, this.W - 60);
      }
    }
  };

  Battle.prototype.emit = function (type, data) {
    this.events.push(Object.assign({ type: type, t: this.time }, data || {}));
  };

  Battle.prototype.spark = function (x, y, n, opt) {
    opt = opt || {};
    for (var i = 0; i < n; i++) {
      var a = opt.dir !== undefined ? opt.dir + rand(-0.9, 0.9) : rand(0, TAU);
      var sp = rand(opt.min || 40, opt.max || 240);
      this.particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: rand(0.16, opt.life || 0.5), age: 0,
        size: rand(1.2, opt.size || 2.8),
        color: opt.color || '#ffd27a', kind: opt.kind || 'spark', grav: opt.grav || 0
      });
    }
  };

  Battle.prototype.smokePuff = function (x, y, n, color, spread) {
    for (var i = 0; i < n; i++) {
      var a = rand(0, TAU), sp = rand(6, spread || 40);
      this.particles.push({
        x: x + rand(-6, 6), y: y + rand(-6, 6),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: rand(0.6, 1.6), age: 0, size: rand(5, 13),
        color: color || 'rgba(90,95,105,0.5)', kind: 'smoke', grav: -6
      });
    }
  };

  Battle.prototype.explode = function (x, y, big) {
    var n = big ? 46 : 20;
    this.spark(x, y, n, { min: 90, max: big ? 620 : 340, color: '#ffb24a', life: 0.75, size: 3.4 });
    this.spark(x, y, big ? 26 : 10, { min: 40, max: 260, color: '#fff3c4', life: 0.4, size: 2.2 });
    this.smokePuff(x, y, big ? 26 : 10, 'rgba(60,58,58,0.62)', big ? 130 : 70);
    this.particles.push({ x: x, y: y, vx: 0, vy: 0, life: big ? 0.6 : 0.35, age: 0,
      size: big ? 90 : 42, color: '#ffd08a', kind: 'ring', grav: 0 });
    this.decals.push({ x: x, y: y, r: big ? 58 : 26, kind: 'scorch' });
    if (this.decals.length > 90) this.decals.shift();
    this.emit(big ? 'boom' : 'hit', { x: x, y: y, big: !!big });
  };

  Battle.prototype.fire = function (t) {
    var other = this.tanks[1 - t.id];
    var bx = t.x + Math.cos(t.turret) * 34;
    var by = t.y + Math.sin(t.turret) * 34;
    // don't let a barrel inside a wall spawn a shell through it
    for (var i = 0; i < this.walls.length; i++) {
      if (circleRect(bx, by, 3, this.walls[i])) { bx = t.x + Math.cos(t.turret) * 22; by = t.y + Math.sin(t.turret) * 22; break; }
    }
    var spread = (this.ai[t.id].aimJitter || 0) * rand(-1, 1);
    var b = new Bullet(t.id, bx, by, t.turret + spread, SD.BULLET_SPEED * (1 + Math.min(0.35, this.time * 0.0026)));
    this.bullets.push(b);
    t.shots++;
    t.muzzle = 0.09;
    t.recoil = 1;
    t.lastShotAt = this.time;
    // recoil nudge
    t.vx -= Math.cos(t.turret) * 26;
    t.vy -= Math.sin(t.turret) * 26;
    this.spark(bx, by, 7, { dir: t.turret, min: 60, max: 220, color: '#ffe2a8', life: 0.22, size: 2 });
    this.smokePuff(bx, by, 3, 'rgba(150,150,150,0.35)', 34);
    this.emit('fire', { x: bx, y: by, tank: t.id });
    if (other) this.ai[1 - t.id].hearShot(b);
  };

  Battle.prototype.moveTank = function (t, dt, input) {
    // input: { throttle: -1..1, turn: -1..1 (rad/s fraction), aim: angle }
    var maxSpeed = input.maxSpeed || 148;
    var accel = 620;
    var turnRate = 2.7 * (input.pivot || 1);

    if (input.turn) {
      t.angle = angWrap(t.angle + clamp(input.turn, -1, 1) * turnRate * dt);
    }
    var target = clamp(input.throttle, -1, 1) * maxSpeed;
    var fwdX = Math.cos(t.angle), fwdY = Math.sin(t.angle);
    var cur = t.vx * fwdX + t.vy * fwdY;
    var diff = target - cur;
    var dv = clamp(diff, -accel * dt * (target < cur ? 2.2 : 1), accel * dt);
    t.vx += fwdX * dv; t.vy += fwdY * dv;

    // lateral friction so the hull tracks its facing
    var lat = -t.vx * fwdY + t.vy * fwdX;
    t.vx += fwdY * lat * Math.min(1, 9 * dt);
    t.vy -= fwdX * lat * Math.min(1, 9 * dt);

    var drag = Math.pow(0.16, dt);
    if (Math.abs(target) < 1) { t.vx *= drag; t.vy *= drag; }

    var nx = t.x + t.vx * dt, ny = t.y + t.vy * dt;

    // walls
    for (var i = 0; i < this.walls.length; i++) {
      var c = circleRect(nx, ny, SD.TANK_R, this.walls[i]);
      if (c) {
        nx += c.nx * (c.pen + 0.2); ny += c.ny * (c.pen + 0.2);
        var dot = t.vx * c.nx + t.vy * c.ny;
        if (dot < 0) { t.vx -= c.nx * dot * 1.15; t.vy -= c.ny * dot * 1.15; }
      }
    }
    // arena bounds
    var m = SD.TANK_R + 6;
    if (nx < m) { nx = m; if (t.vx < 0) t.vx *= -0.25; }
    if (nx > this.W - m) { nx = this.W - m; if (t.vx > 0) t.vx *= -0.25; }
    if (ny < m) { ny = m; if (t.vy < 0) t.vy *= -0.25; }
    if (ny > this.W - m) { ny = this.W - m; if (t.vy > 0) t.vy *= -0.25; }

    var moved = dist(t.x, t.y, nx, ny);
    t.travelled += moved;
    t.tread += moved * 0.42;
    t.x = nx; t.y = ny;

    // tank vs tank
    var o = this.tanks[1 - t.id];
    if (o && o.alive) {
      var d = dist(t.x, t.y, o.x, o.y), min = SD.TANK_R * 1.8;
      if (d < min && d > 0.001) {
        var px = (t.x - o.x) / d, py = (t.y - o.y) / d, push = (min - d) * 0.5;
        t.x += px * push; t.y += py * push; o.x -= px * push; o.y -= py * push;
        t.vx += px * 40; t.vy += py * 40; o.vx -= px * 40; o.vy -= py * 40;
      }
    }

    // turret tracking
    var da = angTo(t.turret, input.aim);
    var tRate = input.turretRate || 3.4;
    t.turret = angWrap(t.turret + clamp(da, -tRate * dt, tRate * dt));

    // dust while driving
    if (moved > 0.7 && Math.random() < moved * 0.06) {
      this.particles.push({
        x: t.x - fwdX * 16 + rand(-6, 6), y: t.y - fwdY * 16 + rand(-6, 6),
        vx: rand(-14, 14), vy: rand(-14, 14), life: rand(0.4, 0.9), age: 0,
        size: rand(4, 9), color: 'rgba(120,112,98,0.30)', kind: 'smoke', grav: -4
      });
    }
    if (moved > 1.2 && Math.random() < 0.22) {
      this.decals.push({ x: t.x - fwdX * 18, y: t.y - fwdY * 18, a: t.angle, kind: 'tread' });
      if (this.decals.length > 420) this.decals.shift();
    }
    // damage smoke
    if (t.hp <= SD.HP_MAX - SD.DMG * 2 && Math.random() < dt * 14) {
      this.smokePuff(t.x, t.y, 1, t.hp <= SD.DMG ? 'rgba(35,32,32,0.7)' : 'rgba(70,68,66,0.45)', 22);
    }
    return moved;
  };

  Battle.prototype.hitTank = function (b, t) {
    if (!t.alive) return;
    t.hp -= SD.DMG;
    t.flash = 0.22;
    b.dead = true;
    this.ai[b.owner].noteHit();
    this.spark(b.x, b.y, 14, { dir: Math.atan2(b.vy, b.vx), min: 60, max: 320, color: '#ffe9b0', life: 0.4, size: 2.6 });
    this.emit('hitmark', { x: b.x, y: b.y });
    if (t.hp <= 0) {
      t.hp = 0; t.alive = false; t.dead = true;
      this.explode(t.x, t.y, true);
      this.over = true;
      this.winner = 1 - t.id;
      var w = this.tanks[this.winner];
      w.hits++;
      var how = b.bounces > 0 ? 'ricochet' : 'direct hit';
      if (b.owner === t.id) how = 'own ricochet';
      this.killInfo = { how: how, bounces: b.bounces, x: t.x, y: t.y };
      this.emit('kill', { x: t.x, y: t.y, winner: this.winner, how: how });
    }
  };

  Battle.prototype.updateBullets = function (dt) {
    for (var i = this.bullets.length - 1; i >= 0; i--) {
      var b = this.bullets[i];
      b.age += dt;
      b.life += dt;
      if (b.dead || b.life > SD.BULLET_LIFE) { this.bullets.splice(i, 1); continue; }

      b.trail.push(b.x, b.y);
      if (b.trail.length > 26) b.trail.splice(0, 2);

      // substep for accurate wall hits at high speed
      var speed = len(b.vx, b.vy);
      var steps = Math.max(1, Math.ceil(speed * dt / 7));
      var sdt = dt / steps;
      for (var s = 0; s < steps && !b.dead; s++) {
        var nx = b.x + b.vx * sdt, ny = b.y + b.vy * sdt;

        // tanks
        for (var k = 0; k < this.tanks.length; k++) {
          var t = this.tanks[k];
          if (!t.alive) continue;
          if (t.id === b.owner && b.age < 0.32) continue;
          if (dist2(nx, ny, t.x, t.y) < Math.pow(SD.TANK_R + b.r, 2)) {
            b.x = nx; b.y = ny;
            this.hitTank(b, t);
            break;
          }
        }
        if (b.dead) break;

        // walls
        var best = null;
        for (var w = 0; w < this.walls.length; w++) {
          var h = segRect(b.x, b.y, nx, ny, this.walls[w], b.r * 0.5);
          if (h && (!best || h.t < best.t)) best = h;
        }
        // arena bounds as four walls
        if (nx < b.r) best = best || { t: (b.r - b.x) / (nx - b.x || 1e-6), nx: 1, ny: 0 };
        if (nx > this.W - b.r) best = best || { t: 1, nx: -1, ny: 0 };
        if (ny < b.r) best = best || { t: 1, nx: 0, ny: 1 };
        if (ny > this.W - b.r) best = best || { t: 1, nx: 0, ny: -1 };

        if (best) {
          b.x = lerp(b.x, nx, best.t);
          b.y = lerp(b.y, ny, best.t);
          var dot = b.vx * best.nx + b.vy * best.ny;
          b.vx -= 2 * dot * best.nx;
          b.vy -= 2 * dot * best.ny;
          // slight scatter so long bank shots stay unpredictable
          var ang = Math.atan2(b.vy, b.vx) + rand(-0.035, 0.035);
          var sp = len(b.vx, b.vy) * 0.93;
          b.vx = Math.cos(ang) * sp; b.vy = Math.sin(ang) * sp;
          b.x += best.nx * 1.4; b.y += best.ny * 1.4;
          b.bounces++;
          if (this.tanks[b.owner]) this.tanks[b.owner].bounces++;
          this.spark(b.x, b.y, 6, { dir: Math.atan2(-best.ny, -best.nx), min: 40, max: 190,
            color: '#ffd27a', life: 0.32, size: 1.9 });
          this.emit('ricochet', { x: b.x, y: b.y, bounces: b.bounces });
          if (b.bounces > SD.MAX_BOUNCES) { b.dead = true; }
          break;
        }
        b.x = nx; b.y = ny;
      }
      if (b.dead) {
        if (b.life > SD.BULLET_LIFE) this.spark(b.x, b.y, 5, { color: '#9fd8ff', min: 20, max: 90, life: 0.3, size: 1.6 });
        this.bullets.splice(i, 1);
      }
    }
  };

  Battle.prototype.updateParticles = function (dt) {
    for (var i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += (p.grav || 0) * dt;
      var damp = Math.pow(p.kind === 'smoke' ? 0.22 : 0.06, dt);
      p.vx *= damp; p.vy *= damp;
    }
  };

  Battle.prototype.update = function (dt) {
    if (this.over) { this.updateParticles(dt); return; }
    this.time += dt;
    for (var i = 0; i < this.tanks.length; i++) {
      var t = this.tanks[i];
      if (!t.alive) continue;
      t.cool -= dt;
      t.recoil = Math.max(0, t.recoil - dt * 5.5);
      t.flash = Math.max(0, t.flash - dt);
      t.muzzle = Math.max(0, t.muzzle - dt);
      var input = this.ai[i].think(dt);
      this.moveTank(t, dt, input);
      if (t.cool <= 0 && this.ai[i].wantsFire(input)) {
        this.fire(t);
        t.cool = SD.reloadFor(this.time) * (0.92 + Math.random() * 0.16);
      }
    }
    this.updateBullets(dt);
    this.updateParticles(dt);
  };

  SD.Tank = Tank;
  SD.Bullet = Bullet;
  SD.Battle = Battle;
  SD.LAYOUTS = LAYOUTS;
})(typeof window !== 'undefined' ? window : globalThis);
