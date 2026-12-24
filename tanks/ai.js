/* Steel Duel — tank AI: aim with lead, bank shots off walls, dodge incoming fire,
   never stop shooting, never get wedged on geometry. */
(function (root) {
  'use strict';
  var SD = root.SD = root.SD || {};
  var M = SD.math;
  var clamp = M.clamp, rand = M.rand, angTo = M.angTo, angWrap = M.angWrap;
  var dist = M.dist, dist2 = M.dist2, len = M.len;

  function AI(battle, tank) {
    this.b = battle;
    this.t = tank;
    this.id = tank.id;
    this.traits = tank.id === 0
      ? { aggression: 1.08, dodge: 1.0, lead: 0.92, jitter: 0.050 }
      : { aggression: 0.94, dodge: 1.06, lead: 0.94, jitter: 0.052 };
    this.strafeDir = Math.random() < 0.5 ? 1 : -1;
    this.strafeTimer = rand(1.2, 3.0);
    this.thinkTimer = 0;
    this.dest = { x: tank.x, y: tank.y };
    this.mode = 'hunt';
    this.aimPoint = { x: tank.x + 100, y: tank.y };
    this.hasSolution = false;
    this.solutionKind = 'none';
    this.threatTimer = 0;
    this.dodgeUntil = 0;
    this.evade = null;
    this.lastMoveCheck = { x: tank.x, y: tank.y, timer: 0 };
    this.unstick = 0;
    this.unstickTurn = 0;
    this.lastFireAt = 0;
    this.noShotTimer = 0;
    this.aimJitter = this.traits.jitter;
    this.lastThreatAge = 99;
    this.dodged = 0;
    this.aimErrorAngle = rand(-0.05, 0.05);
    this.reaction = rand(0.06, 0.12);
    this.seen = false;
  }

  AI.prototype.noteHit = function () { this.t.hits++; };
  AI.prototype.hearShot = function (b) { /* could react to muzzle report */ };

  /* ---- threat analysis: earliest bullet that will pass close ---- */
  AI.prototype.findThreat = function () {
    var t = this.t, best = null;
    for (var i = 0; i < this.b.bullets.length; i++) {
      var b = this.b.bullets[i];
      if (b.owner === t.id && b.age < 0.3) continue;
      var rx = t.x - b.x, ry = t.y - b.y;
      var sp = len(b.vx, b.vy) || 1;
      var ux = b.vx / sp, uy = b.vy / sp;
      var along = rx * ux + ry * uy;
      if (along < 0) continue;                 // travelling away
      var perp = Math.abs(-rx * uy + ry * ux);
      var tt = along / sp;                     // seconds until closest approach
      if (tt > 1.35) continue;
      var danger = (perp < 52 + 26) ? 1 : 0;
      if (!danger) continue;
      if (!best || tt < best.tt) {
        best = { tt: tt, perp: perp, ux: ux, uy: uy, b: b, x: b.x, y: b.y };
      }
    }
    return best;
  };

  /* ---- aiming: direct lead, else a bank shot off a wall face ---- */
  AI.prototype.solveDirect = function () {
    var t = this.t, e = this.b.tanks[1 - this.id];
    var speed = SD.BULLET_SPEED;
    var px = e.x, py = e.y;
    var vx = e.vx, vy = e.vy;
    var time = dist(t.x, t.y, px, py) / speed;
    for (var i = 0; i < 4; i++) {
      var qx = px + vx * time * this.traits.lead;
      var qy = py + vy * time * this.traits.lead;
      time = dist(t.x, t.y, qx, qy) / speed;
    }
    var ax = px + vx * time * this.traits.lead;
    var ay = py + vy * time * this.traits.lead;
    if (SD.losClear(this.b.walls, t.x, t.y, ax, ay, 1)) {
      return { x: ax, y: ay, kind: 'direct', time: time };
    }
    return null;
  };

  AI.prototype.solveBank = function () {
    var t = this.t, e = this.b.tanks[1 - this.id];
    var best = null;
    for (var i = 0; i < this.b.walls.length; i++) {
      var w = this.b.walls[i];
      var faces = [
        { n: 'l', x0: w.x, y0: w.y, x1: w.x, y1: w.y + w.h, mx: 2 * w.x - e.x, my: e.y, ax: w.x },
        { n: 'r', x0: w.x + w.w, y0: w.y, x1: w.x + w.w, y1: w.y + w.h, mx: 2 * (w.x + w.w) - e.x, my: e.y, ax: w.x + w.w },
        { n: 't', x0: w.x, y0: w.y, x1: w.x + w.w, y1: w.y, mx: e.x, my: 2 * w.y - e.y, ay: w.y },
        { n: 'b', x0: w.x, y0: w.y + w.h, x1: w.x + w.w, y1: w.y + w.h, mx: e.x, my: 2 * (w.y + w.h) - e.y, ay: w.y + w.h }
      ];
      for (var f = 0; f < 4; f++) {
        var face = faces[f];
        // where does my line to the mirrored target cross this face?
        var ix, iy;
        if (face.n === 'l' || face.n === 'r') {
          if (Math.abs(face.ax - t.x) < 1) continue;
          var u = (face.ax - t.x) / (face.mx - t.x);
          if (u <= 0.08 || u >= 0.97) continue;
          iy = t.y + (face.my - t.y) * u; ix = face.ax;
          if (iy < face.y0 - 4 || iy > face.y1 + 4) continue;
        } else {
          if (Math.abs(face.ay - t.y) < 1) continue;
          var v = (face.ay - t.y) / (face.my - t.y);
          if (v <= 0.08 || v >= 0.97) continue;
          ix = t.x + (face.mx - t.x) * v; iy = face.ay;
          if (ix < face.x0 - 4 || ix > face.x1 + 4) continue;
        }
        // the mirror point must be reachable and see the enemy
        if (!SD.losClear(this.b.walls, t.x, t.y, face.mx, face.my, 2)) continue;
        if (!SD.losClear(this.b.walls, face.mx, face.my, e.x, e.y, 2)) continue;
        // keep the bank shot reasonably shallow
        var total = dist(t.x, t.y, face.mx, face.my) + dist(face.mx, face.my, e.x, e.y);
        var direct = dist(t.x, t.y, e.x, e.y);
        if (total > direct * 2.35) continue;
        if (!best || total < best.cost) {
          best = { x: face.mx, y: face.my, kind: 'bank', cost: total, wall: i };
        }
      }
    }
    return best;
  };

  /* ---- obstacle-aware steering ---- */
  AI.prototype.clearance = function (ang, reach) {
    var t = this.t;
    var x = t.x + Math.cos(ang) * reach, y = t.y + Math.sin(ang) * reach;
    for (var i = 0; i < this.b.walls.length; i++) {
      if (SD.segRect(t.x, t.y, x, y, this.b.walls[i], SD.TANK_R * 0.9)) return 0;
    }
    if (x < 30 || y < 30 || x > this.b.W - 30 || y > this.b.W - 30) return 0;
    return 1;
  };

  AI.prototype.steer = function (wantX, wantY, dt) {
    var t = this.t;
    var base = Math.atan2(wantY - t.y, wantX - t.x);
    var reach = 60 + len(t.vx, t.vy) * 0.35;
    var bestAng = base, bestScore = -1e9;
    for (var k = -6; k <= 6; k++) {
      var a = base + k * 0.28;
      var free = this.clearance(a, reach);
      var mid = this.clearance(a, reach * 1.9);
      var score = (free ? 60 : 0) + (mid ? 26 : 0) - Math.abs(k) * 7.5;
      // prefer not to drive straight at the enemy's barrel line
      score += Math.cos(angTo(a, base)) * 12;
      if (score > bestScore) { bestScore = score; bestAng = a; }
    }
    return bestAng;
  };

  AI.prototype.think = function (dt) {
    var t = this.t, b = this.b;
    var e = b.tanks[1 - this.id];
    var input = { throttle: 0, turn: 0, aim: t.turret, maxSpeed: 148, turretRate: 3.6 };
    this.noShotTimer += dt;
    this.aimJitter = this.traits.jitter;

    if (!e || !e.alive) { input.throttle = 0; return input; }

    var d = dist(t.x, t.y, e.x, e.y);
    var clear = SD.losClear(b.walls, t.x, t.y, e.x, e.y, 1);

    /* ---------- aiming ---------- */
    var sol = this.solveDirect();
    if (!sol) sol = this.solveBank();
    this.hasSolution = !!sol;
    this.solutionKind = sol ? sol.kind : 'none';
    if (sol) {
      this.aimPoint.x = sol.x; this.aimPoint.y = sol.y;
      this.aimErrorAngle = clamp(this.aimErrorAngle + rand(-0.30, 0.30) * dt, -0.06, 0.06);
      var aimAng = Math.atan2(sol.y - t.y, sol.x - t.x) + this.aimErrorAngle * (1 + dist(t.x, t.y, sol.x, sol.y) / 900);
      input.aim = aimAng;
    } else {
      // no firing solution: keep the turret tracking the enemy while we reposition
      input.aim = Math.atan2(e.y - t.y, e.x - t.x);
      input.turretRate = 2.4;
    }

    /* ---------- dodge ---------- */
    var threat = this.findThreat();
    if (threat) {
      this.threatTimer += dt;
      var fresh = !threat.b._dodgedBy[this.id];
      if (fresh && this.threatTimer > this.reaction) {
        // pick the side of the shell's path that is actually open
        var rx = t.x - threat.x, ry = t.y - threat.y;
        var cross = threat.ux * ry - threat.uy * rx;
        var side = cross > 0 ? 1 : -1;
        var px = -threat.uy * side, py = threat.ux * side;
        var freeA = this.clearance(Math.atan2(py, px), 150);
        if (!freeA) {
          var px2 = -px, py2 = -py;
          if (this.clearance(Math.atan2(py2, px2), 150)) { side *= -1; px = px2; py = py2; }
        }
        // commit: mostly sideways, slightly out of the shell's travel line
        var ex = px * 1.0 - threat.ux * 0.45;
        var ey = py * 1.0 - threat.uy * 0.45;
        this.evade = { ang: Math.atan2(ey, ex), until: b.time + 0.62 };
        this.dodgeUntil = b.time + 0.62;
        this.dodged++;
        threat.b._dodgedBy[this.id] = true;
        this.threatTimer = 0;
      }
    } else {
      this.threatTimer = Math.max(0, this.threatTimer - dt * 2);
    }

    var dodging = this.evade && b.time < this.evade.until;

    /* ---------- positioning ---------- */
    var wantX, wantY, throttle = 1, maxSpeed = 148;
    var aimAt = Math.atan2(e.y - t.y, e.x - t.x);

    if (dodging) {
      wantX = t.x + Math.cos(this.evade.ang) * 240;
      wantY = t.y + Math.sin(this.evade.ang) * 240;
      maxSpeed = 200;
      input.pivot = 2.1;
    } else {
      this.strafeTimer -= dt;
      if (this.strafeTimer <= 0) {
        this.strafeTimer = rand(1.4, 3.2);
        if (Math.random() < 0.55) this.strafeDir *= -1;
      }
      if (!clear) {
        // hunt: close the distance on an angle, not head-on
        this.mode = 'hunt';
        var orbit = aimAt + this.strafeDir * rand(0.35, 0.85);
        wantX = e.x + Math.cos(orbit) * 430;
        wantY = e.y + Math.sin(orbit) * 430;
        maxSpeed = 158;
      } else if (d > 760) {
        this.mode = 'close';
        wantX = e.x + Math.cos(aimAt + this.strafeDir * 0.55) * 380;
        wantY = e.y + Math.sin(aimAt + this.strafeDir * 0.55) * 380;
        maxSpeed = 152;
      } else if (d < 300) {
        this.mode = 'space';
        wantX = t.x - Math.cos(aimAt) * 200 + Math.cos(aimAt + Math.PI / 2) * 120 * this.strafeDir;
        wantY = t.y - Math.sin(aimAt) * 200 + Math.sin(aimAt + Math.PI / 2) * 120 * this.strafeDir;
        maxSpeed = 150;
      } else {
        this.mode = 'duel';
        // orbit at a duelling radius, keep moving so it is a hard target
        var rad = 430;
        var tang = aimAt + Math.PI / 2 * this.strafeDir;
        wantX = e.x + Math.cos(aimAt) * rad + Math.cos(tang) * 150;
        wantY = e.y + Math.sin(aimAt) * rad + Math.sin(tang) * 150;
        maxSpeed = 168;
      }
    }

    wantX = clamp(wantX, 40, b.W - 40);
    wantY = clamp(wantY, 40, b.W - 40);

    // hold a duelling distance instead of grinding into a knife fight
    if (d < 400 && !dodging) {
      var awayX = (t.x - e.x) / (d || 1), awayY = (t.y - e.y) / (d || 1);
      var push = (400 - d) * 1.9;
      wantX += awayX * push; wantY += awayY * push;
    }

    // keep some distance from the walls we are hugging
    for (var i = 0; i < b.walls.length; i++) {
      var w = b.walls[i];
      var cx = clamp(t.x, w.x, w.x + w.w), cy = clamp(t.y, w.y, w.y + w.h);
      var dd = dist(t.x, t.y, cx, cy);
      if (dd < 70 && dd > 0.01) {
        var away = Math.atan2(t.y - cy, t.x - cx);
        wantX += Math.cos(away) * (70 - dd) * 1.8;
        wantY += Math.sin(away) * (70 - dd) * 1.8;
      }
    }

    var desired = this.steer(wantX, wantY, dt);

    /* ---------- unstick ---------- */
    this.lastMoveCheck.timer += dt;
    if (this.lastMoveCheck.timer > 0.45) {
      var moved = dist(t.x, t.y, this.lastMoveCheck.x, this.lastMoveCheck.y);
      if (moved < 9 && !dodging) {
        this.unstick = 0.7;
        this.unstickTurn = Math.random() < 0.5 ? 1 : -1;
        this.strafeDir *= -1;
      }
      this.lastMoveCheck = { x: t.x, y: t.y, timer: 0 };
    }
    if (this.unstick > 0) {
      this.unstick -= dt;
      desired = t.angle + this.unstickTurn * 1.4;
      throttle = -0.85;
      maxSpeed = 90;
    }

    var delta = angTo(t.angle, desired);
    input.turn = clamp(delta * 2.6, -1, 1);
    input.throttle = throttle * clamp(1 - Math.abs(delta) / 2.4, 0.25, 1);
    if (Math.abs(delta) > 1.5) input.throttle *= 0.55;
    input.maxSpeed = maxSpeed;

    /* ---------- keep firing ---------- */
    // speculative shots when there has been no clean solution for a while
    if (!sol && this.noShotTimer > 1.1) {
      input.aim = Math.atan2(e.y - t.y, e.x - t.x) + rand(-0.09, 0.09);
      this.aimJitter = 0.05;
      this.speculative = true;
    } else {
      this.speculative = false;
    }
    return input;
  };

  AI.prototype.wantsFire = function (input) {
    var t = this.t;
    var off = Math.abs(angTo(t.turret, input.aim));
    var allowed = this.hasSolution ? 0.048 : 0.10;
    if (off > allowed) return false;
    if (this.speculative && this.noShotTimer < 1.05) return false;
    this.noShotTimer = 0;
    return true;
  };

  SD.AI = AI;
})(typeof window !== 'undefined' ? window : globalThis);
