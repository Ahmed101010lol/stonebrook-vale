/* حكاية كورة - audio.js
   كل الأصوات بتتولد في المتصفح بالـWebAudio، مفيش ملفات صوت. */
(function (root) {
  'use strict';
  var ctx = null, master = null, sfxGain = null, crowdGain = null, crowdSrc = null, crowdFilter = null;
  var settings = { muted: false, sfx: 0.7, crowd: 0.5 };

  function Snd() {}
  Snd.isOn = function () { return !settings.muted; };

  Snd.applySettings = function (st) {
    if (!st) return;
    st.settings = st.settings || {};
    if (typeof st.settings.sfx === 'number') settings.sfx = st.settings.sfx;
    if (typeof st.settings.crowd === 'number') settings.crowd = st.settings.crowd;
    settings.muted = !!st.settings.muted;
    if (sfxGain) sfxGain.gain.value = settings.muted ? 0 : settings.sfx;
    if (crowdGain) crowdGain.gain.value = settings.muted ? 0 : settings.crowd * 0.5;
  };

  Snd.init = function () {
    if (ctx) {
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      return ctx;
    }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = settings.muted ? 0 : settings.sfx; sfxGain.connect(master);
    crowdGain = ctx.createGain(); crowdGain.gain.value = 0; crowdGain.connect(master);
    return ctx;
  };

  function now() { return ctx ? ctx.currentTime : 0; }

  function tone(freq, dur, type, gain, delay, slideTo) {
    if (!ctx || settings.muted) return;
    var t = now() + (delay || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain || 0.15), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noiseBurst(dur, gain, filterFreq, delay) {
    if (!ctx || settings.muted) return;
    var t = now() + (delay || 0);
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq || 1200; f.Q.value = 0.8;
    var g = ctx.createGain(); g.gain.value = gain || 0.12;
    src.connect(f); f.connect(g); g.connect(sfxGain);
    src.start(t);
  }

  Snd.tap = function () { if (!ctx) return; tone(420, 0.06, 'triangle', 0.08); };
  Snd.confirm = function () { if (!ctx) return; tone(520, 0.09, 'sine', 0.10); tone(780, 0.12, 'sine', 0.09, 0.07); };
  Snd.goal = function () {
    if (!ctx) return;
    tone(392, 0.16, 'sawtooth', 0.10); tone(523, 0.18, 'sawtooth', 0.10, 0.12); tone(659, 0.26, 'sawtooth', 0.11, 0.26);
    noiseBurst(0.5, 0.10, 900, 0.05);
    Snd.crowdSwell(1.1, 0.9);
  };
  Snd.whistle = function () {
    if (!ctx) return;
    tone(2100, 0.22, 'square', 0.06); tone(2400, 0.16, 'square', 0.05, 0.05);
  };
  Snd.sting = function () {
    if (!ctx) return;
    [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.09, i * 0.11); });
    Snd.crowdSwell(1.4, 0.8);
  };
  Snd.card = function () { if (!ctx) return; noiseBurst(0.12, 0.08, 2400); };

  Snd.crowdStart = function () {
    if (!ctx || crowdSrc) return;
    var len = Math.floor(ctx.sampleRate * 2);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    crowdSrc = ctx.createBufferSource(); crowdSrc.buffer = buf; crowdSrc.loop = true;
    crowdFilter = ctx.createBiquadFilter(); crowdFilter.type = 'lowpass'; crowdFilter.frequency.value = 900;
    crowdSrc.connect(crowdFilter); crowdFilter.connect(crowdGain);
    crowdGain.gain.value = settings.muted ? 0 : settings.crowd * 0.22;
    crowdSrc.start();
  };
  Snd.crowdStop = function () {
    if (!crowdSrc) return;
    try { crowdSrc.stop(); } catch (e) {}
    crowdSrc = null;
    if (crowdGain) crowdGain.gain.value = 0;
  };
  Snd.crowdSwell = function (secs, amount) {
    if (!ctx || !crowdGain || !crowdSrc || settings.muted) return;
    var t = now();
    var base = settings.crowd * 0.22;
    var peak = Math.min(0.9, base + (amount || 0.6) * settings.crowd * 0.9);
    crowdGain.gain.cancelScheduledValues(t);
    crowdGain.gain.setValueAtTime(Math.max(0.001, base), t);
    crowdGain.gain.linearRampToValueAtTime(peak, t + 0.25);
    crowdGain.gain.linearRampToValueAtTime(Math.max(0.001, base), t + (secs || 1));
  };
  Snd.crowdChance = function () { Snd.crowdSwell(0.7, 0.35); };

  root.Sound = Snd;
})(typeof window !== 'undefined' ? window : globalThis);
/* حكاية كورة - pitch.js
   2D animated match view: figures running on a pitch, ball, goals, cards. */
(function (root) {
  'use strict';
  var D = root.DATA, E = root.Engine, M = root.Match;

  var PITCH_L = 105, PITCH_W = 68;

  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    if (s === 0) { var v = Math.round(l * 255); return [v, v, v]; }
    function hue2rgb(p, q, t) {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    return [Math.round(hue2rgb(p, q, h + 1 / 3) * 255), Math.round(hue2rgb(p, q, h) * 255), Math.round(hue2rgb(p, q, h - 1 / 3) * 255)];
  }
  function lighten(hex, amt) {
    var hx = (hex || '#2f8f5f').replace('#', '');
    if (hx.length === 3) hx = hx[0] + hx[0] + hx[1] + hx[1] + hx[2] + hx[2];
    var r = parseInt(hx.slice(0, 2), 16), g = parseInt(hx.slice(2, 4), 16), b = parseInt(hx.slice(4, 6), 16);
    var hsl = rgb2hsl(r, g, b);
    var h = hsl[0], sat = Math.max(0.5, hsl[1]), lum = Math.max(0.44, Math.min(0.62, hsl[2] + amt));
    var out = hsl2rgb(h, sat, lum);
    return 'rgb(' + out[0] + ',' + out[1] + ',' + out[2] + ')';
  }

  var SKINS = ['#f1c9a5', '#e0ac7e', '#c98d5b', '#a9714b', '#8a5636', '#6b3f27'];
  var HAIRS = ['#14100c', '#241a12', '#3a2a18', '#5a4630', '#0f0f12', '#6b5b45'];
  function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h); }
  function makeLook(seed) {
    var h = hashStr(seed || 'x');
    return {
      skin: SKINS[h % SKINS.length],
      hair: HAIRS[(h >> 3) % HAIRS.length],
      build: 0.9 + ((h >> 6) % 5) * 0.06,
      height: 0.94 + ((h >> 9) % 5) * 0.025,
      hairStyle: (h >> 5) % 3
    };
  }

  function PitchView(canvas, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = opts || {};
    this.mode3d = !!this.opts.mode3d;
    this.sim = null;
    this.minute = 0;
    this.speed = 1;
    this.playing = false;
    this.raf = null;
    this.last = 0;
    this.events = [];
    this.fired = {};
    this.action = null;
    this.ticker = '';
    this.tickerT = 0;
    this.celebration = 0;
    this.score = [0, 0];
    this.onTick = null;
    this.onFinish = null;
    this.onEvent = null;
    this.players = [];
    this.ball = { x: PITCH_L / 2, y: PITCH_W / 2, inFlight: false, tx: 0, ty: 0, t: 0, owner: null, z: 0 };
    this.poss = 'home';
    this.carrier = null;
    this.passTimer = 1.5;
    this.shake = 0;
    this.camX = PITCH_L / 2;
    this.camY = PITCH_W / 2;
    this.s3 = null;
    this._spin = 0;
    this._lb = null;
    this.intro = null;
    this.crowdFill = 0;
    this.minPerSec = 90 / 78;
    this.pace = 'normal';
    this.moments = [];
    this.resize();
  }

  PitchView.prototype.setManual = function (on) {
    this.manual = !!on;
    if (on) { this.minPerSec = 0; this.intro = null; this.introWide = 0; this.crowdFill = 1; }
  };

  PitchView.prototype.setPace = function (mode) {
    this.pace = mode || 'normal';
    if (mode === 'full') this.minPerSec = 60 / 300; // 5 ثواني لكل دقيقة
    else this.minPerSec = 90 / 78;
  };

  PitchView.prototype.resize = function () {
    var c = this.canvas, dpr = Math.min(2.5, window.devicePixelRatio || 1);
    var r = c.getBoundingClientRect();
    this.W = Math.max(280, r.width || 360);
    this.H = Math.max(160, r.height || 240);
    c.width = Math.round(this.W * dpr); c.height = Math.round(this.H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.mode3d && root.Scene3D && !this.s3) {
      try { this.s3 = new root.Scene3D(this.canvas); } catch (e) { this.s3 = null; }
    }
    if (this.s3 && this.s3.ok) this.s3.resize(this);
  };

  PitchView.prototype.load = function (sim) {
    var self = this;
    this.sim = sim;
    this.minute = 0;
    this.score = [0, 0];
    this.events = (sim.events || []).slice().sort(function (a, b) { return a.min - b.min; });
    this.fired = {};
    this.action = null;
    this.celebration = 0;
    this.players = [];
    this.ticker = 'بداية الماتش';
    this.tickerT = 2.5;

    var homeClub = E.club(sim.home), awayClub = E.club(sim.away);
    var st = this.opts.state;
    var slots = D.FORMATIONS[(this.opts.formation || '4-3-3')] || D.FORMATIONS['4-3-3'];
    var hxi = E.lineupPlayers(st, sim.home), axi = E.lineupPlayers(st, sim.away);

    function addTeam(xi, side, club) {
      var dir = side === 'home' ? 1 : -1;
      for (var i = 0; i < 11; i++) {
        var slot = slots[i] || ['CM', 0, 0];
        var p = xi[i];
        var bx = side === 'home' ? 52.5 - 30 - slot[2] * 0.9 : 52.5 + 30 + slot[2] * 0.9;
        var by = PITCH_W / 2 + slot[1] * 1.15;
        self.players.push({
          side: side, dir: dir, idx: i, pos: p ? p.pos : slot[0], name: p ? p.name : '',
          x: bx, y: by, bx: bx, by: by, vx: 0, vy: 0, phase: Math.random() * 6.28,
          speedMag: 0, color: lighten(club.c1, 0), color2: lighten(club.c2, 0.18), number: p ? p.shirt : i + 1,
          isGK: (p ? p.pos : slot[0]) === 'GK', celebrating: 0, down: 0, flash: 0,
          look: makeLook(p ? (p.id + p.name) : (side + i))
        });
      }
    }
    // avoid two kits that read the same on a green pitch
    var hc = homeClub.c1.replace('#', ''), ac = awayClub.c1.replace('#', '');
    var hh = rgb2hsl(parseInt(hc.slice(0, 2), 16), parseInt(hc.slice(2, 4), 16), parseInt(hc.slice(4, 6), 16));
    var ah = rgb2hsl(parseInt(ac.slice(0, 2), 16), parseInt(ac.slice(2, 4), 16), parseInt(ac.slice(4, 6), 16));
    var hueGap = Math.abs(hh[0] - ah[0]);
    hueGap = Math.min(hueGap, 1 - hueGap);
    var awayColor = awayClub.c1;
    if (hueGap < 0.11 || (ah[1] < 0.12 && hh[1] < 0.12)) awayColor = hh[2] > 0.55 ? '#1f47c8' : '#f2f5f8';
    var awayClubFixed = { c1: awayColor, c2: awayClub.c2 };

    addTeam(hxi, 'home', homeClub);
    addTeam(axi, 'away', awayClubFixed);

    this.poss = 'home';
    this.carrier = this.players.filter(function (p) { return p.side === 'home' && p.pos === 'ST'; })[0] || this.players[9];
    this.ball.owner = this.carrier;
    this.ball.x = this.carrier.x; this.ball.y = this.carrier.y;
    this.passTimer = 1.2;
    this.camX = this.ball.x;
    this.camY = this.ball.y;
    this.ref = { x: PITCH_L / 2 - 8, y: PITCH_W / 2 + 8, phase: 1.7, speedMag: 0 };

    // ---- دخول الملعب والعملة ----
    this.moments = [];
    this.crowdFill = 0;
    this.ball.z = 0; this.ball.inFlight = false; this.ball.mode = null;
    this.players.forEach(function (p, i) {
      p.x = PITCH_L / 2 + (p.side === 'home' ? -4.5 : 4.5) + (Math.random() - 0.5) * 5;
      p.y = PITCH_W / 2 + (Math.random() - 0.5) * 9;
      p.rx = p.x; p.ry = p.y;
      p.dive = null; p.jump = 0; p.celebrating = 0; p.down = 0;
    });
    if (this.ref) { this.ref.x = PITCH_L / 2; this.ref.y = PITCH_W / 2 + 6; }
    this.carrier = null;
    this.ball.owner = null;
    this.ball.x = PITCH_L / 2; this.ball.y = PITCH_W / 2;
    this.intro = { stage: 'entrance', t: 0, dur: 3.6, coinDur: 2.4, coin: Math.random() < 0.5 ? 'home' : 'away', flip: 0 };
    this.ticker = 'اللاعبين داخلين الملعب'; this.tickerT = 3;
    if (this.s3 && this.s3.ok && this.s3.resetCrowd) { try { this.s3.resetCrowd(); } catch (e) {} }
  };

  PitchView.prototype.setSpeed = function (s) { this.speed = s; };

  PitchView.prototype.start = function () {
    if (this.playing) return;
    this.playing = true;
    this.last = performance.now();
    var self = this;
    function frame(now) {
      if (!self.playing) return;
      var dt = Math.max(0, Math.min(0.1, (now - self.last) / 1000));
      self.last = now;
      self.update(dt);
      self.draw();
      self.raf = requestAnimationFrame(frame);
    }
    this.raf = requestAnimationFrame(frame);
  };

  PitchView.prototype.stop = function () {
    this.playing = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
  };

  PitchView.prototype.skip = function () {
    this.intro = null;
    this.crowdFill = 1;
    this.minute = 90;
    this.score = this.sim.score.slice();
    this.stop();
    this.draw();
    if (this.onTick) this.onTick(90, this.score);
    if (this.onFinish) this.onFinish(this.sim);
  };

  PitchView.prototype.skipIntro = function () {
    if (!this.intro) return;
    this.intro = null;
    this.crowdFill = 1;
    this.poss = this.introCoin || 'home';
    var team = this.players.filter(function (p) { return p.side === this.poss; }, this);
    this.carrier = team[0] || this.players[0];
    this.ball.owner = this.carrier;
    this.ball.x = PITCH_L / 2; this.ball.y = PITCH_W / 2;
    this.tickerT = 0;
  };

  PitchView.prototype.setTicker = function (t) { this.ticker = t; this.tickerT = 3; };

  /* ---------------- update ---------------- */
  PitchView.prototype.update = function (dt) {
    if (!this.sim) return;
    if (this.intro) { this.updateIntro(dt); return; }
    var minPerSec = this.minPerSec || (90 / 78);
    var step = dt * this.speed * minPerSec;

    if (this.tickerT > 0) this.tickerT -= dt;
    if (this.celebration > 0) this.celebration -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.5);

    this.minute = Math.min(90, this.minute + (this.action ? step * 0.2 : step));

    for (var i = 0; i < this.events.length; i++) {
      var e = this.events[i], key = e.min + ':' + i;
      if (!this.fired[key] && this.minute >= e.min) {
        this.fired[key] = true;
        this.playEvent(e);
        if (this.onEvent) this.onEvent(e);
      }
    }

    this.movePlayers(dt);
    this.moveBall(dt);
    this.moveRef(dt);
    this.camera(dt);

    if (this.onTick) this.onTick(this.minute, this.score);
    if (this.onTickExtra) this.onTickExtra(this.minute);

    if (this.minute >= 90 && !this.action) {
      this.stop();
      if (this.onFinish) this.onFinish(this.sim);
    }
  };

  PitchView.prototype.camera = function (dt) {
    var k = Math.min(1, dt * 3.2);
    this.camX += (this.ball.x - this.camX) * k;
    this.camY += ((PITCH_W / 2 + (this.ball.y - PITCH_W / 2) * 0.35) - this.camY) * k;
  };

  /* ---------------- intro: entrance, crowd, coin toss ---------------- */
  PitchView.prototype.updateIntro = function (dt) {
    var it = this.intro;
    var self = this;
    it.t += dt;
    this.movePlayers(dt);
    this.moveRef(dt);
    // الكاميرا بتبدأ واسعة وترجع تدريجياً
    var wide = it.stage === 'entrance' ? Math.max(0, 1 - it.t / it.dur) : 0;
    this.introWide = wide;
    this.camX += (PITCH_L / 2 - this.camX) * Math.min(1, dt * 2);
    this.camY += (PITCH_W / 2 - this.camY) * Math.min(1, dt * 2);
    this.ball.x = PITCH_L / 2; this.ball.y = PITCH_W / 2; this.ball.z = 0;
    if (it.stage === 'entrance') {
      this.crowdFill = Math.min(1, it.t / (it.dur * 0.8));
      this.ticker = it.t < 1.5 ? 'اللاعبين داخلين الملعب' : 'الجمهور بيملا المدرجات';
      this.tickerT = 0.6;
      if (it.t >= it.dur) {
        it.stage = 'coin'; it.t = 0;
        this.ticker = 'الحكم بيرمي العملة — مين هيبدأ؟';
        this.tickerT = 2.2;
        try { if (root.Sound && root.Sound.whistle) root.Sound.whistle(); } catch (e) {}
      }
    } else if (it.stage === 'coin') {
      it.flip += dt * 9;
      this.crowdFill = 1;
      if (it.t >= it.coinDur) {
        this.introCoin = it.coin;
        this.poss = it.coin;
        var team = this.players.filter(function (p) { return p.side === it.coin && !p.isGK; });
        this.carrier = team[0] || this.players[0];
        this.ball.owner = this.carrier;
        this.ball.x = PITCH_L / 2; this.ball.y = PITCH_W / 2;
        this.intro = null;
        this.introWide = 0;
        this.setTicker('البداية لـ ' + (it.coin === 'home' ? this.sim.homeName : this.sim.awayName));
        if (this.onIntroEnd) this.onIntroEnd(it.coin);
      }
    }
  };

  PitchView.prototype.kick = function (tx, ty, tz, speed) {
    var b = this.ball;
    b.owner = null;
    b.inFlight = true; b.mode = 'ballistic'; b.t = 0;
    var dx = tx - b.x, dy = ty - b.y;
    var dist = Math.max(1, Math.hypot(dx, dy));
    var T = Math.max(0.38, Math.min(1.5, dist / (speed || 32)));
    var g = 9.8 * 0.35;
    b.vx = dx / T; b.vy = dy / T;
    b.vz = ((tz || 0) + 0.5 * g * T * T) / T;
    b.tx = tx; b.ty = ty; b.tz = tz || 0; b.T = T;
    return b;
  };

  PitchView.prototype.playEvent = function (e) {
    var side = e.side;
    var team = this.players.filter(function (p) { return p.side === side; });
    var opp = this.players.filter(function (p) { return p.side !== side; });
    var scorer = team.filter(function (p) { return p.name === e.player; })[0] || team[8];
    var gk = opp.filter(function (p) { return p.isGK; })[0] || opp[0];
    this.setTicker(M.line(e, this.opts.state));
    var spot = e.spot || e.goalSpot || { x: 0, y: 0.4 };
    var goalX = side === 'home' ? PITCH_L : 0;
    var into = side === 'home' ? 1 : -1;
    var tz = PITCH_W / 2 + (spot.x || 0) * 3.4;
    var th = 0.15 + (spot.y || 0) * 2.1;
    var shooter = scorer && !scorer.isGK ? scorer : (team.filter(function (p) { return !p.isGK; })[7] || team[0]);

    if (e.type === 'goal') {
      this.action = { type: 'goal', t: 0, dur: 4.4, side: side, scorer: scorer, spot: spot, how: e.how };
      this.score = e.score.slice();
      this.shake = 1;
      this.poss = side;
      if (shooter) { shooter.celebrating = 2.2; this.ball.x = shooter.x; this.ball.y = shooter.y; }
      this.kick(goalX + into * 1.1, tz, th, 44);
      if (gk) gk.dive = { dir: (spot.x || 0) > 0 ? -1 : 1, t: 0.001 };
    } else if (e.type === 'save') {
      this.action = { type: 'save', t: 0, dur: 1.9, side: side, scorer: shooter, gk: gk, spot: spot, how: e.how, big: !!e.big };
      this.poss = side;
      if (gk) { gk.dive = { dir: e.dive || ((spot.x || 0) > 0 ? 1 : -1), t: 0.001 }; gk.x = gk.side === 'home' ? 4.5 : PITCH_L - 4.5; gk.y = tz; }
      if (shooter) { this.ball.x = goalX - into * 12; this.ball.y = PITCH_W / 2 + (spot.x || 0) * 4; }
      this.kick(goalX + into * 1.4, tz, th, 40);
    } else if (e.type === 'header') {
      this.action = { type: 'header', t: 0, dur: 1.7, side: side, scorer: shooter, spot: spot };
      this.poss = side;
      if (shooter) { shooter.jump = 0.001; this.ball.x = shooter.x; this.ball.y = shooter.y; }
      this.kick(goalX + into * 1.2, tz, th, 36);
    } else if (e.type === 'miss') {
      this.action = { type: 'miss', t: 0, dur: 1.6, side: side, scorer: shooter, spot: spot };
      this.poss = side;
      if (shooter) { this.ball.x = goalX - into * 12; this.ball.y = PITCH_W / 2 + (spot.x || 0) * 4; }
      this.kick(goalX + into * 1.6, PITCH_W / 2 + (spot.x || 0) * 5.2, (spot.y || 0) * 2.4 + 0.3, 40);
    } else if (e.type === 'corner') {
      this.action = { type: 'corner', t: 0, dur: 2.2, side: side };
      this.poss = side;
      var attackingHome = side === 'home';
      var cx = attackingHome ? PITCH_L - 1 : 1;
      var cy = PITCH_W - 1;
      this.ball.owner = null;
      this.ball.inFlight = false; this.ball.mode = null;
      this.ball.x = cx; this.ball.y = cy; this.ball.z = 0;
      var taker = this.players.filter(function (p) { return p.side === side && !p.isGK; })[0];
      if (taker) {
        taker.x = cx + (attackingHome ? -1.2 : 1.2); taker.y = cy - 1.2;
        this.carrier = taker;
        this.ball.owner = taker;
        this.ball.x = taker.x; this.ball.y = taker.y;
        // الكرة بتترفع على منطقة الجزاء
        this.kick(PITCH_L / 2 + (attackingHome ? 18 : -18), PITCH_W / 2 + (Math.random() - 0.5) * 8, 2.6, 34);
      }
    } else if (e.type === 'yellow' || e.type === 'red') {
      this.action = { type: 'card', t: 0, dur: 2.2, side: side, card: e.type };
      var p = team.filter(function (x) { return x.name === e.player; })[0];
      if (p) { p.flash = 2; if (e.type === 'red') p.down = 1; }
      if (p) this.action.target = p;
    } else if (e.type === 'sub') {
      this.action = { type: 'sub', t: 0, dur: 2.6, side: side, numbers: [e.player, e.outName] };
      this.poss = side;
    } else if (e.type === 'injury') {
      this.action = { type: 'injury', t: 0, dur: 2, side: side };
    } else if (e.type === 'offside') {
      this.action = { type: 'offside', t: 0, dur: 1.3, side: side };
    }
    if (this.onMoment) this.onMoment(e);
  };

  PitchView.prototype.movePlayers = function (dt) {
    var self = this, ball = this.ball, act = this.action;

    if (act) {
      act.t += dt * this.speed;
      if (act.t >= act.dur) {
        if (act.type === 'goal') {
          this.celebration = 1.4;
          this.players.forEach(function (p) { p.celebrating = 0; p.dive = null; p.jump = 0; });
          this.poss = act.side === 'home' ? 'away' : 'home';
          var ko = this.players.filter(function (p) { return p.side === self.poss; });
          this.carrier = ko[7] || ko[0];
          this.ball.owner = this.carrier;
          this.ball.x = PITCH_L / 2; this.ball.y = PITCH_W / 2; this.ball.z = 0;
          this.ball.inFlight = false; this.ball.mode = null;
          this.passTimer = 1.4;
        } else if (act.type === 'save' || act.type === 'miss' || act.type === 'header') {
          this.players.forEach(function (p) { p.dive = null; p.jump = 0; });
          // الكرة بترجع للحارس أو للمدافع بعد الصدة
          var defSide = act.side === 'home' ? 'away' : 'home';
          this.poss = defSide;
          var back = this.players.filter(function (p) { return p.side === defSide && p.isGK; })[0] ||
            this.players.filter(function (p) { return p.side === defSide; })[0];
          if (back) {
            this.carrier = back;
            this.ball.owner = back;
            this.ball.inFlight = false; this.ball.mode = null; this.ball.z = 0;
            this.ball.x = back.x; this.ball.y = back.y;
          }
          this.passTimer = 1.2;
        }
        this.action = null;
      }
    }

    // choose the carrier's run
    if (!act && this.carrier && !this.celebration) {
      var c = this.carrier;
      var goalX = c.side === 'home' ? PITCH_L - 8 : 8;
      c.tx = goalX;
      c.ty = E.clamp(c.y + Math.sin(performance.now() / 900 + c.phase) * 6, 6, PITCH_W - 6);
    }

    this.players.forEach(function (p) {
      if (p.flash > 0) p.flash -= dt;
      if (p.dive) { p.dive.t += dt * self.speed; if (p.dive.t > 1.4) p.dive = null; }
      if (p.jump > 0) { p.jump += dt * self.speed; if (p.jump > 1.1) p.jump = 0; }
      if (p.down) { p.vx *= 0.9; p.vy *= 0.9; p.x += p.vx * dt * 4; p.y += p.vy * dt * 4; p.speedMag = 0; return; }
      var tx = p.bx, ty = p.by;
      var pullX = (ball.x - PITCH_L / 2) * (p.isGK ? 0.04 : 0.30);
      var pullY = (ball.y - PITCH_W / 2) * (p.isGK ? 0.06 : 0.40);
      tx += pullX; ty += pullY;

      if (p.isGK) {
        tx = p.side === 'home' ? 4.5 : PITCH_L - 4.5;
        ty = PITCH_W / 2 + (ball.y - PITCH_W / 2) * 0.30;
      } else if (p === self.carrier && !act) {
        // carrier drives at goal (target set above)
      } else if (p.side === self.poss && !act) {
        tx += p.dir * (p.pos === 'ST' ? 14 : 9);
        ty += (ball.y - ty) * 0.25;
      } else if (p.side !== self.poss && !act) {
        var d = Math.hypot(ball.x - p.bx, ball.y - p.by);
        if (d < 30) { tx = ball.x - p.dir * 3.2; ty = ball.y + (p.by - ball.y) * 0.25; }
      }

      var t = performance.now() / 1000;
      tx += Math.sin(t * 0.8 + p.phase) * 2.4;
      ty += Math.cos(t * 0.62 + p.phase * 1.7) * 2.0;

      if (p.celebrating > 0) { p.celebrating -= dt; tx = p.x + Math.sin(t * 9 + p.phase) * 1.6; ty = p.y + Math.cos(t * 9 + p.phase) * 1.6; }

      var ax = (tx - p.x) * 9, ay = (ty - p.y) * 9;
      p.vx = (p.vx + ax * dt) * 0.84;
      p.vy = (p.vy + ay * dt) * 0.84;
      var maxV = p.isGK ? 4.5 : 9;
      var sp = Math.hypot(p.vx, p.vy);
      if (sp > maxV) { p.vx = p.vx / sp * maxV; p.vy = p.vy / sp * maxV; }
      p.x += p.vx * dt * 3.4;
      p.y += p.vy * dt * 3.4;
      p.x = E.clamp(p.x, 1.5, PITCH_L - 1.5);
      p.y = E.clamp(p.y, 1.5, PITCH_W - 1.5);
      p.speedMag = Math.hypot(p.vx, p.vy);
    });

    // تصادم بسيط بين اللاعبين: مفيش اتنين في نفس المكان
    var pls = this.players;
    for (var a = 0; a < pls.length; a++) {
      for (var b2 = a + 1; b2 < pls.length; b2++) {
        var pa = pls[a], pb = pls[b2];
        if (pa.down || pb.down) continue;
        var ddx = pb.x - pa.x, ddy = pb.y - pa.y;
        var d2 = ddx * ddx + ddy * ddy;
        if (d2 > 1.44 || d2 < 0.0001) continue;
        var dd = Math.sqrt(d2);
        var push = (1.2 - dd) * 0.5;
        var nx = ddx / dd, ny = ddy / dd;
        pa.x -= nx * push; pa.y -= ny * push;
        pb.x += nx * push; pb.y += ny * push;
      }
    }

    if (this.celebration > 0) {
      var lastGoal = null;
      for (var i = this.events.length - 1; i >= 0; i--) if (this.events[i].type === 'goal') { lastGoal = this.events[i]; break; }
      if (lastGoal) {
        var sc = this.players.filter(function (p) { return p.side === lastGoal.side && p.name === lastGoal.player; })[0];
        if (sc) this.players.forEach(function (p) {
          if (p.side === lastGoal.side && !p.isGK) {
            p.x += (sc.x - p.x) * 0.05; p.y += (sc.y - p.y) * 0.05;
            p.celebrating = 0.3;
          }
        });
      }
    }
  };

  PitchView.prototype.moveRef = function (dt) {
    var r = this.ref, b = this.ball;
    if (!r) return;
    var tx, ty;
    if (this.action && this.action.type === 'card' && this.action.target) {
      tx = this.action.target.x - 1.6; ty = this.action.target.y + 1.6;
    } else if (this.action && this.action.type === 'corner') {
      tx = b.x > PITCH_L / 2 ? PITCH_L - 14 : 14; ty = PITCH_W / 2 + 6;
    } else {
      tx = b.x - 9; ty = b.y + 9;
    }
    r.x += (tx - r.x) * Math.min(1, dt * 2.6);
    r.y += (ty - r.y) * Math.min(1, dt * 2.6);
    r.x = E.clamp(r.x, 2, PITCH_L - 2); r.y = E.clamp(r.y, 2, PITCH_W - 2);
    r.speedMag = Math.abs(tx - r.x) + Math.abs(ty - r.y);
    r.phase += dt * 6;
  };

  PitchView.prototype.drawRef = function (ctx) {
    var r = this.ref;
    if (!r) return;
    var x = r.x, y = r.y;
    var legSwing = Math.sin(r.phase) * 0.35;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(x, y + 0.2, 0.8, 0.38, 0, 0, 6.28); ctx.fill();
    ctx.strokeStyle = '#151515'; ctx.lineWidth = 0.26; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 0.16, y - 0.05); ctx.lineTo(x - 0.34 - legSwing * 0.25, y + 0.02);
    ctx.moveTo(x + 0.16, y - 0.05); ctx.lineTo(x + 0.34 + legSwing * 0.25, y + 0.02);
    ctx.stroke();
    var HGT = 2.5, top = y - HGT * 0.78;
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - 0.5, top, 1.0, HGT * 0.6, 0.3); else ctx.rect(x - 0.5, top, 1.0, HGT * 0.6);
    ctx.fill();
    ctx.fillStyle = '#ffd75e';
    ctx.fillRect(x - 0.5, top + 0.16, 1.0, 0.14);
    ctx.strokeStyle = '#111111'; ctx.lineWidth = 0.18;
    ctx.beginPath();
    ctx.moveTo(x - 0.4, top + 0.2); ctx.lineTo(x - 0.6, top + 0.8);
    ctx.moveTo(x + 0.4, top + 0.2); ctx.lineTo(x + 0.6, top + 0.8);
    ctx.stroke();
    ctx.fillStyle = '#c98d5b';
    ctx.beginPath(); ctx.arc(x, top - 0.3, 0.4, 0, 6.28); ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.beginPath(); ctx.arc(x, top - 0.34, 0.38, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  };

  PitchView.prototype.moveBall = function (dt) {
    var b = this.ball, self = this;

    if (this.action && this.action.type === 'goal') {
      var sc = this.action.scorer;
      b.x = sc.x + sc.dir * 1.3; b.y = sc.y; b.z = 0;
      return;
    }
    if (this.action) return;

    if (b.inFlight && b.mode === 'ballistic') {
      // فيزياء: جاذبية + ارتداد + احتكاك
      var sdt = dt * this.speed;
      var grav = 9.8 * 0.35;
      b.vz -= grav * sdt;
      b.x += b.vx * sdt; b.y += b.vy * sdt; b.z += b.vz * sdt;
      if (b.z <= 0) {
        b.z = 0;
        if (b.vz < -1.2) { b.vz = -b.vz * 0.42; b.vx *= 0.7; b.vy *= 0.7; }
        else { b.vz = 0; b.vx *= 0.84; b.vy *= 0.84; }
      }
      // الحارس بيلمس الكرة وقت الصدة
      if (this.action && this.action.type === 'save' && this.action.gk) {
        var kg = this.action.gk;
        if (Math.abs(b.x - kg.x) < 2.6 && Math.abs(b.y - kg.y) < 3.2 && b.z < 2.4) {
          b.vx = -b.vx * 0.55 + (Math.random() - 0.5) * 6;
          b.vy = (Math.random() - 0.5) * 9;
          b.vz = 2.4;
        }
      }
      if (Math.hypot(b.tx - b.x, b.ty - b.y) < 2.2 && b.z < 2.6) {
        b.inFlight = false; b.mode = null; b.z = 0; b.vx = 0; b.vy = 0; b.vz = 0;
      }
      b.x = E.clamp(b.x, -3, PITCH_L + 3);
      b.y = E.clamp(b.y, -3, PITCH_W + 3);
      return;
    }
    if (b.inFlight) {
      b.t += dt * this.speed;
      var k = Math.min(1, dt * 9);
      b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k;
      b.z = Math.sin(Math.min(1, b.t * 1.6) * Math.PI) * 0.9;
      if (Math.hypot(b.tx - b.x, b.ty - b.y) < 1.5) { b.inFlight = false; b.z = 0; }
      return;
    }

    // possession play
    this.passTimer -= dt * this.speed;
    if (this.passTimer <= 0) {
      this.passTimer = 1.0 + Math.random() * 1.6;
      var mates = this.players.filter(function (p) { return p.side === self.poss && !p.isGK && !p.down; });
      // prefer a teammate further up the pitch
      var carrier = this.carrier;
      if (carrier) {
        mates.sort(function (a, b2) { return (b2.dir * b2.x) - (a.dir * a.x); });
      }
      var target = mates[Math.floor(Math.random() * Math.min(5, mates.length))] || mates[0];
      var intercepted = Math.random() < 0.22;
      if (intercepted) {
        var opp = this.players.filter(function (p) { return p.side !== self.poss && !p.isGK; });
        target = opp[Math.floor(Math.random() * opp.length)];
        this.poss = this.poss === 'home' ? 'away' : 'home';
        this.setTicker(this.poss === 'home' ? 'استحواذ ' + this.sim.homeName : 'استحواذ ' + this.sim.awayName);
        this.tickerT = 1.2;
      }
      if (target) {
        this.carrier = target;
        b.owner = target;
        b.inFlight = true; b.t = 0;
        b.tx = target.x + target.dir * 1.2; b.ty = target.y;
      }
    }

    var c = this.carrier;
    if (c) {
      var kk = Math.min(1, dt * 18);
      b.x += ((c.x + c.dir * 1.0) - b.x) * kk;
      b.y += ((c.y + Math.sin(performance.now() / 320 + c.phase) * 0.9) - b.y) * kk;
      // reached the box: take a shot (visual only, engine decides real goals)
      if ((c.side === 'home' && c.x > PITCH_L - 20) || (c.side === 'away' && c.x < 20)) {
        if (Math.random() < 0.02) {
          b.owner = null;
          b.inFlight = true; b.t = 0;
          b.tx = c.side === 'home' ? PITCH_L : 0;
          b.ty = PITCH_W / 2 + (Math.random() - 0.5) * 8;
          this.poss = c.side === 'home' ? 'away' : 'home';
          var gk = this.players.filter(function (p) { return p.side === self.poss && p.isGK; })[0];
          if (gk) { this.carrier = gk; b.owner = gk; }
          this.passTimer = 1.6;
        }
      }
    }
  };

  /* ---------------- draw ---------------- */

  /* ---------- simplified 3D view ---------- */
  PitchView.prototype.proj = function (x, y) {
    var W = this.W, H = this.H;
    var camX = E.clamp(this.camX, 30, PITCH_L - 30), camY = E.clamp(this.camY, 14, PITCH_W - 14);
    var k = Math.min(W / (PITCH_L * 1.18), H / (PITCH_W * 0.72));
    var dx = x - camX, dy = y - camY;
    var f = 1 / (1 + dy / 120);
    return { x: W / 2 + dx * k * f, y: H * 0.36 + dy * k * 0.60 * f, f: f, k: k };
  };

  PitchView.prototype.draw3D = function () {
    var ctx = this.ctx, W = this.W, H = this.H, self = this;
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    // sky / stands
    var sky = ctx.createLinearGradient(0, 0, 0, H * 0.45);
    sky.addColorStop(0, '#070b10'); sky.addColorStop(1, '#101822');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H * 0.45);
    var cf = this.crowdFill == null ? 1 : this.crowdFill;
    var nCrowd = Math.round(220 * cf);
    for (var i = 0; i < nCrowd; i++) {
      var cx = (i * 97) % W, cy = 8 + ((i * 53) % Math.max(1, H * 0.35));
      ctx.fillStyle = i % 7 === 0 ? 'rgba(255,215,94,0.5)' : 'rgba(180,190,205,0.18)';
      ctx.fillRect(cx, cy, 2, 2);
    }
    // grass
    var g = ctx.createLinearGradient(0, H * 0.38, 0, H);
    g.addColorStop(0, '#256b41'); g.addColorStop(1, '#2f8a51');
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.38, W, H * 0.62);

    function line(pts, w, color) {
      ctx.beginPath();
      pts.forEach(function (p, idx) { var q = self.proj(p[0], p[1]); if (idx === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); });
      ctx.strokeStyle = color || 'rgba(255,255,255,0.55)'; ctx.lineWidth = w || 1.4; ctx.stroke();
    }
    line([[0, 0], [PITCH_L, 0], [PITCH_L, PITCH_W], [0, PITCH_W], [0, 0]], 1.6);
    line([[PITCH_L / 2, 0], [PITCH_L / 2, PITCH_W]], 1.2);
    var circ = [];
    for (var a = 0; a <= 24; a++) circ.push([PITCH_L / 2 + Math.cos(a / 24 * 6.283) * 9.15, PITCH_W / 2 + Math.sin(a / 24 * 6.283) * 9.15]);
    line(circ, 1.2);
    line([[0, 20.15], [16.5, 20.15], [16.5, 47.85], [0, 47.85]], 1.2);
    line([[PITCH_L, 20.15], [PITCH_L - 16.5, 20.15], [PITCH_L - 16.5, 47.85], [PITCH_L, 47.85]], 1.2);
    // goals
    line([[0, 30.34], [0, 37.66]], 3, 'rgba(255,255,255,0.9)');
    line([[PITCH_L, 30.34], [PITCH_L, 37.66]], 3, 'rgba(255,255,255,0.9)');

    var ents = this.players.slice();
    ents.push({ isBall: true, x: this.ball.x, y: this.ball.y, z: this.ball.z || 0 });
    ents.sort(function (a, b) { return a.y - b.y; });
    ents.forEach(function (e) {
      var q = self.proj(e.x, e.y);
      var s = q.k * q.f * 1.9;
      if (e.isBall) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath(); ctx.ellipse(q.x, q.y + 1, 2.2 * s * 0.35, 0.9 * s * 0.35, 0, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(q.x, q.y - 1.2 * s * 0.35 - (e.z || 0), 1.6 * s * 0.35, 0, 6.283); ctx.fill();
        return;
      }
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.scale(s, s);
      ctx.translate(-e.x, -e.y);
      self.drawPlayer(ctx, e);
      ctx.restore();
    });
    ctx.restore();
    this.drawHud(ctx, W, H);
  };

  PitchView.prototype.draw = function () {
    if (this.mode3d) {
      if (!this.s3 && root.Scene3D && root.THREE && !this._s3fail) {
        try { this.s3 = new root.Scene3D(this.canvas); if (!this.s3.ok) { this.s3 = null; this._s3fail = 1; } } catch (e) { this.s3 = null; this._s3fail = 1; }
      }
      if (this.s3 && this.s3.ok) {
        try {
          this.s3.frame(this);
          this.ctx.clearRect(0, 0, this.W, this.H);
          this.drawHud(this.ctx, this.W, this.H);
          return;
        } catch (e) { this.s3 = null; this._s3fail = 1; }
      }
      return this.draw3D();
    }
    var ctx = this.ctx, W = this.W, H = this.H;
    ctx.save();
    ctx.clearRect(0, 0, W, H);

    var viewH = 56 + (this.introWide || 0) * 40;
    var viewW = Math.min(PITCH_L + 6, viewH * (W / H));
    var scale = Math.min(W / viewW, H / viewH);
    var camX = viewW >= PITCH_L ? PITCH_L / 2 : E.clamp(this.camX, viewW / 2, PITCH_L - viewW / 2);
    var camY = viewH >= PITCH_W ? PITCH_W / 2 : E.clamp(this.camY, viewH / 2, PITCH_W - viewH / 2);

    ctx.fillStyle = '#0d2b1c';
    ctx.fillRect(0, 0, W, H);

    ctx.translate(W / 2, H / 2);
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * 7 * this.shake, (Math.random() - 0.5) * 7 * this.shake);
    ctx.scale(scale, scale);
    ctx.translate(-camX, -camY);

    // grass + stripes
    var g = ctx.createLinearGradient(0, -20, 0, PITCH_W + 20);
    g.addColorStop(0, '#2b7d4a'); g.addColorStop(0.5, '#2f8a51'); g.addColorStop(1, '#256b41');
    ctx.fillStyle = g;
    ctx.fillRect(-40, -30, PITCH_L + 80, PITCH_W + 60);
    for (var s = 0; s < 16; s++) {
      if (s % 2) continue;
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fillRect(-40 + s * (PITCH_L + 80) / 16, -30, (PITCH_L + 80) / 16, PITCH_W + 60);
    }

    // المدرجات والجمهور
    this.drawCrowd2D(ctx);

    // pitch markings
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 0.25;
    ctx.strokeRect(0, 0, PITCH_L, PITCH_W);
    ctx.beginPath(); ctx.moveTo(PITCH_L / 2, 0); ctx.lineTo(PITCH_L / 2, PITCH_W); ctx.stroke();
    ctx.beginPath(); ctx.arc(PITCH_L / 2, PITCH_W / 2, 9.15, 0, 6.2832); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.arc(PITCH_L / 2, PITCH_W / 2, 0.45, 0, 6.2832); ctx.fill();
    [[0, 1], [PITCH_L, -1]].forEach(function (b) {
      var x = b[0], d = b[1];
      ctx.strokeRect(x, PITCH_W / 2 - 20.16, d * 16.5, 40.32);
      ctx.strokeRect(x, PITCH_W / 2 - 9.16, d * 5.5, 18.32);
      ctx.beginPath(); ctx.arc(x + d * 11, PITCH_W / 2, 0.4, 0, 6.28); ctx.fill();
      ctx.beginPath(); ctx.arc(x + d * 11, PITCH_W / 2, 9.15, d > 0 ? -1.2 : Math.PI - 1.9, d > 0 ? 1.2 : Math.PI + 1.9); ctx.stroke();
    });

    // goals with net
    [[0, 1], [PITCH_L, -1]].forEach(function (b) {
      var x = b[0], d = b[1];
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(d > 0 ? -2.2 : x, PITCH_W / 2 - 3.66, 2.2, 7.32);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 0.16;
      for (var i = 0; i <= 6; i++) {
        var yy = PITCH_W / 2 - 3.66 + i * 7.32 / 6;
        ctx.beginPath(); ctx.moveTo(d > 0 ? -2.2 : x, yy); ctx.lineTo(d > 0 ? 0 : x + 2.2, yy); ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(d > 0 ? -2.2 : x + 2.2, PITCH_W / 2 - 3.66);
      ctx.lineTo(d > 0 ? -2.2 : x + 2.2, PITCH_W / 2 + 3.66);
      ctx.stroke();
    });

    var self = this;
    var sorted = this.players.slice().sort(function (a, b) { return a.y - b.y; });
    var refDrawn = false;
    sorted.forEach(function (p) {
      if (!refDrawn && self.ref && p.y > self.ref.y) { self.drawRef(ctx); refDrawn = true; }
      self.drawPlayer(ctx, p);
    });
    if (!refDrawn) this.drawRef(ctx);
    this.drawBall(ctx);

    ctx.restore();
    this.drawHud(ctx, W, H);
  };

  /* المدرجات + جمهور بيملا تدريجياً */
  PitchView.prototype.drawCrowd2D = function (ctx) {
    var fill = this.crowdFill == null ? 1 : this.crowdFill;
    var bands = [[-26, -6], [PITCH_W + 6, PITCH_W + 26]];
    for (var bi = 0; bi < bands.length; bi++) {
      var y0 = bands[bi][0], y1 = bands[bi][1];
      ctx.fillStyle = '#1b2a33';
      ctx.fillRect(-30, y0, PITCH_L + 60, y1 - y0);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (var row = 0; row < 3; row++) {
        ctx.fillRect(-30, y0 + (y1 - y0) * (row + 1) / 3 - 1, PITCH_L + 60, 1);
      }
      var cols = 46, rows = 3;
      var total = cols * rows;
      var shown = Math.round(total * fill);
      for (var i = 0; i < total; i++) {
        if (i >= shown) break;
        var cxi = i % cols, ryi = Math.floor(i / cols);
        var px = -26 + (PITCH_L + 52) * (cxi + 0.5) / cols;
        var py = y0 + (y1 - y0) * (ryi + 0.5) / rows;
        var hue = (i * 37) % 360;
        var bob = Math.sin((performance.now() / 700) + i) * 0.12;
        ctx.fillStyle = 'hsl(' + hue + ',55%,' + (48 + (i % 5) * 6) + '%)';
        ctx.beginPath(); ctx.arc(px, py + bob, 0.42, 0, 6.28); ctx.fill();
      }
    }
  };

  PitchView.prototype.drawPlayer = function (ctx, p) {
    var x = p.x, y = p.y;
    var run = Math.min(1, (p.speedMag || 0) / 6);
    var t = performance.now() / 1000;
    var th = t * 8.5 + p.phase;
    var look = p.look || { skin: '#c98d5b', hair: '#14100c', build: 1, height: 1, hairStyle: 0 };
    var HGT = 2.55 * look.height;
    var WID = look.build;
    var legLen = HGT * 0.44, thigh = legLen * 0.52, shin = legLen * 0.48;
    var torsoH = HGT * 0.34, headR = HGT * 0.088;
    var hipY = y - legLen * 0.94;
    var bob = Math.abs(Math.sin(th)) * 0.045 * HGT * run;
    var lean = 0.13 * run;
    var swing = Math.sin(th) * (0.25 + run * 0.95);
    var swing2 = Math.sin(th + Math.PI) * (0.25 + run * 0.95);

    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(x, y + 0.05, 0.62 * WID, 0.26, 0, 0, 6.28); ctx.fill();
    if (p.down) {
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.beginPath(); ctx.ellipse(x, y, 1.3, 0.55, 0, 0, 6.28); ctx.fill();
    }

    // ---- أوضاع الحركة: انطلاقة الحارس ورأسية اللاعب ----
    var dive = p.dive || null;
    var jumpT = p.jump > 0 ? Math.sin(Math.min(1, p.jump / 1.1) * Math.PI) : 0;
    ctx.save();
    if (dive) {
      var dk = Math.min(1, (dive.t || 0) * 3.2);
      ctx.translate(x, y - 0.55);
      ctx.rotate((dive.dir || 1) * 1.15 * dk);
      ctx.translate(-x, -(y - 0.55));
      ctx.translate(0, -0.45 * dk);
    } else if (jumpT > 0) {
      ctx.translate(0, -jumpT * 1.15);
    }

    var kit = p.flash > 0 && Math.floor(p.flash * 6) % 2 ? '#ffdd55' : p.color;
    var skin = look.skin;

    function seg(ax, ay, bx2, by2, w, col) {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx2, by2); ctx.stroke();
    }
    // one leg: hip -> knee -> ankle with a knee bend
    function leg(sign, ang, col, dark) {
      var hipX = x + sign * 0.12 * WID, hipYY = hipY + bob;
      var kx = hipX + Math.sin(ang) * thigh, ky = hipYY + Math.cos(ang) * thigh;
      var bend = Math.max(0, Math.sin(ang + 0.6)) * 0.9;
      var ax = kx + Math.sin(ang - bend * 0.55) * shin;
      var ay = ky + Math.cos(ang - bend * 0.55) * shin;
      if (ay > y) { ay = y; ax = kx + (ax - kx) * 0.85; }
      ctx.globalAlpha = dark ? 0.78 : 1;
      seg(hipX, hipYY, kx, ky, 0.2 * WID, col);
      seg(kx, ky, ax, ay, 0.16 * WID, skin);
      // boot
      ctx.fillStyle = '#15181c';
      ctx.beginPath(); ctx.ellipse(ax + Math.sin(ang) * 0.06, ay + 0.02, 0.13 * WID, 0.07, ang * 0.4, 0, 6.28); ctx.fill();
      ctx.globalAlpha = 1;
      return { x: ax, y: ay };
    }
    // one arm: shoulder -> elbow -> hand
    function arm(sign, ang, col) {
      var sx = x + sign * 0.3 * WID, sy = hipY + bob + torsoH * 0.86;
      var ex = sx + Math.sin(ang) * 0.34, ey = sy + Math.cos(ang) * 0.34;
      var hx = ex + Math.sin(ang * 0.45 + 0.5) * 0.3, hy = ey + Math.cos(ang * 0.45 + 0.5) * 0.3;
      seg(sx, sy, ex, ey, 0.15 * WID, col);
      seg(ex, ey, hx, hy, 0.13 * WID, skin);
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(hx, hy, 0.075 * WID, 0, 6.28); ctx.fill();
    }

    // far limbs first
    var armFar = dive ? -2.5 : (jumpT > 0 ? -2.2 : (p.celebrating > 0 ? -2.5 : -swing * 0.7));
    var armNear = dive ? -2.8 : (jumpT > 0 ? -2.4 : (p.celebrating > 0 ? -2.5 : swing * 0.7));
    leg(-1, swing2 * 0.85, lighten(p.color, -0.12), true);
    arm(-1, armFar, lighten(kit, -0.1));

    // torso with a slight forward lean
    var topY = hipY + bob - torsoH;
    ctx.save();
    ctx.translate(x, hipY + bob);
    ctx.rotate(lean * (p.dir || 1) * 0.25);
    ctx.fillStyle = kit;
    ctx.beginPath();
    var tw = 0.5 * WID, thh = torsoH + 0.06;
    if (ctx.roundRect) ctx.roundRect(-tw / 2, -thh, tw, thh, 0.18); else ctx.rect(-tw / 2, -thh, tw, thh);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.42)'; ctx.lineWidth = 0.06; ctx.stroke();
    ctx.fillStyle = p.color2; ctx.globalAlpha = 0.92;
    ctx.fillRect(-tw / 2, -thh + 0.1, tw, 0.14);
    ctx.globalAlpha = 1;
    // shorts
    ctx.fillStyle = p.color2 || '#101820';
    ctx.fillRect(-tw / 2 + 0.02, -0.16, tw - 0.04, 0.22);
    // number
    if (p.number) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.font = '700 ' + (0.42 * WID).toFixed(2) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(p.number), 0, -thh * 0.32);
      ctx.textAlign = 'start';
    }
    ctx.restore();

    // head
    var headY = topY - headR * 0.92;
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(x + lean * 0.6, headY, headR, 0, 6.28); ctx.fill();
    ctx.fillStyle = look.hair;
    if (look.hairStyle === 0) {
      ctx.beginPath(); ctx.arc(x + lean * 0.6, headY - headR * 0.12, headR * 0.96, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    } else if (look.hairStyle === 1) {
      ctx.beginPath(); ctx.arc(x + lean * 0.6, headY, headR * 1.02, 0, 6.28); ctx.fill();
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(x + lean * 0.6, headY + headR * 0.18, headR * 0.8, 0.2, Math.PI - 0.2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(x + lean * 0.6, headY - headR * 0.2, headR * 0.86, Math.PI, 6.28); ctx.fill();
    }

    // near limbs
    leg(1, swing * 0.85, kit, false);
    arm(1, armNear, kit);

    ctx.restore();

    // carrier ring
    if (p === this.carrier && !this.action) {
      ctx.strokeStyle = 'rgba(255,225,120,0.95)'; ctx.lineWidth = 0.09;
      ctx.beginPath(); ctx.ellipse(x, y + 0.08, 0.72, 0.32, 0, 0, 6.28); ctx.stroke();
    }
  };

  PitchView.prototype.drawBall = function (ctx) {
    var b = this.ball;
    var z = b.z || 0;
    var sp = Math.sqrt(Math.pow(b.x - (this._lb ? this._lb.x : b.x), 2) + Math.pow(b.y - (this._lb ? this._lb.y : b.y), 2));
    this._spin += sp / 0.32;
    this._lb = { x: b.x, y: b.y };
    var squash = Math.min(0.22, sp * 0.9);
    var r = 0.34;
    var cy = b.y - 0.30 - z;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0.12, 0.34 - z * 0.05) + ')';
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 0.06, r * (1 + z * 0.06), r * 0.42, 0, 0, 6.28); ctx.fill();
    ctx.save();
    ctx.translate(b.x, cy);
    ctx.rotate(this._spin);
    ctx.scale(1 + squash * 0.5, 1 - squash);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.28); ctx.fill();
    ctx.fillStyle = 'rgba(20,20,20,0.92)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, 6.28); ctx.fill();
    for (var i = 0; i < 5; i++) {
      var a = i * Math.PI * 2 / 5;
      ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.2, 0, 6.28); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.04;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.28); ctx.stroke();
    ctx.restore();
  };

  /* رسم مرمى صغير وبيبان فيه مكان دخول الكورة */
  PitchView.prototype.drawGoalMap = function (ctx, cx, cy, w, spot, label) {
    var h = w * (2.44 / 7.32);
    var x0 = cx - w / 2, y0 = cy;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
    ctx.strokeRect(x0, y0, w, h);
    // الشبكة
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1;
    for (var i = 1; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(x0 + w * i / 6, y0); ctx.lineTo(x0 + w * i / 6, y0 + h); ctx.stroke();
    }
    for (var j = 1; j < 3; j++) {
      ctx.beginPath(); ctx.moveTo(x0, y0 + h * j / 3); ctx.lineTo(x0 + w, y0 + h * j / 3); ctx.stroke();
    }
    if (spot) {
      var px = x0 + w / 2 + (spot.x || 0) * (w / 2);
      var py = y0 + h - (spot.y || 0) * h;
      ctx.fillStyle = '#ff5d5d';
      ctx.beginPath(); ctx.arc(px, py, Math.max(3.5, w * 0.035), 0, 6.28); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    if (label) {
      ctx.fillStyle = 'rgba(234,255,240,0.85)';
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, y0 + h + 13);
      ctx.textAlign = 'start';
    }
    ctx.restore();
  };

  PitchView.prototype.drawHud = function (ctx, W, H) {
    var sim = this.sim;
    if (!sim) return;
    var poss = sim.stats.home.poss;
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(0, 0, W, 4);
    ctx.fillStyle = '#ffd75e'; ctx.fillRect(0, 0, W * poss / 100, 4);

    if (this.tickerT > 0 && this.ticker) {
      ctx.fillStyle = 'rgba(8,18,13,0.82)';
      ctx.fillRect(8, H - 40, W - 16, 32);
      ctx.fillStyle = '#eafff0';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(this.ticker, W - 18, H - 19);
      ctx.textAlign = 'start';
    }

    // ---- مين هيبدأ: عملة الحكم ----
    if (this.intro && this.intro.stage === 'coin') {
      var cw = 46, cx0 = W / 2, cy0 = H * 0.42;
      var spin = Math.abs(Math.cos(this.intro.flip));
      ctx.fillStyle = 'rgba(8,18,13,0.86)';
      ctx.fillRect(W / 2 - 110, H * 0.30, 220, 108);
      ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 1.5;
      ctx.strokeRect(W / 2 - 110, H * 0.30, 220, 108);
      ctx.fillStyle = '#ffd75e';
      ctx.beginPath(); ctx.ellipse(cx0, cy0, cw / 2 * (0.35 + 0.65 * spin), cw / 2, 0, 0, 6.28); ctx.fill();
      ctx.strokeStyle = '#a67c00'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#3b2a00';
      ctx.font = '700 18px system-ui, sans-serif'; ctx.textAlign = 'center';
      if (spin > 0.55) ctx.fillText('⚽', cx0, cy0 + 6);
      ctx.fillStyle = '#eafff0';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillText('الحكم بيرمي العملة', cx0, H * 0.30 + 22);
      ctx.fillStyle = '#ffd75e';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillText('مين هيبدأ الماتش؟', cx0, H * 0.30 + 94);
      ctx.textAlign = 'start';
    }
    // ---- دخول الملعب ----
    if (this.intro && this.intro.stage === 'entrance') {
      ctx.fillStyle = 'rgba(8,18,13,0.72)';
      ctx.fillRect(W / 2 - 80, H * 0.08, 160, 26);
      ctx.fillStyle = '#9fe6bd';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('الجمهور ' + Math.round(this.crowdFill * 100) + '% في المدرجات', W / 2, H * 0.08 + 18);
      ctx.textAlign = 'start';
    }

    if (this.action && this.action.type === 'goal') {
      ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.55, this.action.t * 0.4) + ')';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffd75e';
      ctx.font = '800 42px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('جووول!', W / 2, H * 0.34);
      ctx.fillStyle = '#fff';
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText((this.action.scorer ? this.action.scorer.name : '') + (this.action.how ? ' · ' + this.action.how : ''), W / 2, H * 0.34 + 26);
      this.drawGoalMap(ctx, W / 2, H * 0.34 + 62, Math.min(180, W - 70), this.action.spot, 'الكورة دخلت فين');
      ctx.textAlign = 'start';
    }
    if (this.action && this.action.type === 'save') {
      ctx.fillStyle = 'rgba(8,18,13,0.78)';
      ctx.fillRect(W / 2 - 92, H * 0.30, 184, 34);
      ctx.fillStyle = '#9fe6bd';
      ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('صدّها ' + (this.action.gk ? this.action.gk.name.split(' ')[0] : 'الحارس') + '!', W / 2, H * 0.30 + 22);
      ctx.textAlign = 'start';
    }
    if (this.action && this.action.type === 'header') {
      ctx.fillStyle = 'rgba(8,18,13,0.78)';
      ctx.fillRect(W / 2 - 76, H * 0.30, 152, 30);
      ctx.fillStyle = '#ffd75e';
      ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('رأسية!', W / 2, H * 0.30 + 20);
      ctx.textAlign = 'start';
    }
    if (this.action && this.action.type === 'sub') {
      var bx = W * 0.5, by = H - 74;
      ctx.fillStyle = 'rgba(8,18,13,0.86)';
      ctx.fillRect(bx - 62, by - 26, 124, 52);
      ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 2;
      ctx.strokeRect(bx - 62, by - 26, 124, 52);
      ctx.fillStyle = '#ff4d4d';
      ctx.fillRect(bx - 16, by - 14, 32, 22);
      ctx.fillStyle = '#fff';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('تبديل', bx, by + 2);
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillStyle = '#cfe9db';
      var nm = this.action.numbers || [];
      ctx.fillText(String(nm[0] || '').slice(0, 14), bx, by + 18);
      ctx.textAlign = 'start';
    }
    if (this.action && this.action.type === 'card') {
      ctx.fillStyle = this.action.card === 'red' ? '#e33' : '#ffd75e';
      ctx.fillRect(W / 2 - 12, H / 2 - 28, 24, 34);
    }
    if (this.action && (this.action.type === 'offside' || this.action.type === 'injury')) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, H / 2 - 20, W, 40);
      ctx.fillStyle = this.action.type === 'injury' ? '#ff9d9d' : '#fff';
      ctx.font = '700 19px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(this.action.type === 'injury' ? 'إصابة' : 'أوفسايد', W / 2, H / 2 + 7);
      ctx.textAlign = 'start';
    }
  };

  root.PitchView = PitchView;
})(typeof window !== 'undefined' ? window : globalThis);
/* حكاية كورة - ui.js
   Screens, navigation, match flow. */
(function (root) {
  'use strict';
  var D = root.DATA, E = root.Engine, M = root.Match, S = root.Season;
  var UI = {};
  root.UI = UI;

  UI.st = null;
  UI.screen = 'boot';
  UI.params = {};
  UI.view = null;
  UI.pending = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  UI.esc = esc;
  UI.fmt = E.fmtMoney;

  UI.toast = function (msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'show';
    clearTimeout(UI._toastT);
    UI._toastT = setTimeout(function () { t.className = ''; }, 2200);
  };

  UI.go = function (screen, params) {
    if (UI.view) { UI.view.stop(); UI.view = null; }
    if (UI.hlView) { try { UI.hlView.stop(); } catch (e) {} UI.hlView = null; }
    if (UI.rpView) { try { UI.rpView.stop(); } catch (e) {} UI.rpView = null; }
    UI.screen = screen;
    UI.params = params || {};
    UI.render();
    window.scrollTo(0, 0);
  };

  UI.render = function () {
    var app = document.getElementById('app');
    var fn = UI.screens[UI.screen];
    if (!fn) fn = UI.screens.hub;
    var out;
    try {
      out = fn();
    } catch (e) {
      if (root.console) console.warn('screen error', UI.screen, e && e.message);
      out = UI.screenError(UI.screen, e);
    }
    app.innerHTML = out;
    UI.afterRender();
  };

  UI.screenError = function (name, e) {
    var msg = esc(String((e && e.message) || e || ''));
    if (!UI.st) {
      return '<div class="screen"><div class="card"><h3 class="h3">حصلت مشكلة</h3>' +
        '<div class="muted small">مش قادر أفتح الشاشة. ارجع للرئيسية وجرب تاني.</div>' +
        '<button class="btn" data-act="back">رجوع</button></div></div>';
    }
    return UI.topbar('مشكلة', true) + '<div class="screen">' +
      '<div class="card"><h3 class="h3">الشاشة دي مظهرتش</h3>' +
      '<div class="muted small">حصل خطأ في البيانات. جرّب الإصلاح، ولو لسه فيه مشكلة ارجع للرئيسية.</div>' +
      '<div class="errbox">' + msg + '</div>' +
      '<button class="btn" data-act="calfix">إصلاح التقويم</button>' +
      '<button class="btn ghost" data-act="back">رجوع</button></div>' +
      '</div>' + UI.nav('hub');
  };

  UI.afterRender = function () {
    var c = document.getElementById('pitch-canvas');
    if (c && UI.pending) UI.mountPitch(c);
    var stc = document.getElementById('stadium-canvas');
    if (stc) UI.drawStadium(stc);
    var inp = document.getElementById('name-input');
    if (inp && UI._nameDraft) inp.value = UI._nameDraft;
  };

  /* ---------------- shared bits ---------------- */
  UI.clubBadge = function (club, size) {
    var s = size || 44;
    var id = 'cr' + club.id + Math.floor(s);
    var txt = club.short.replace(/\s/g, '').slice(0, 3);
    return '<svg class="crest-svg" width="' + s + '" height="' + s + '" viewBox="0 0 64 64" aria-label="' + esc(club.short) + '">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + club.c1 + '"/><stop offset="1" stop-color="' + club.c1 + '" stop-opacity="0.72"/></linearGradient></defs>' +
      '<path d="M32 3 L58 10 V33 C58 47 46 56 32 61 C18 56 6 47 6 33 V10 Z" fill="url(#' + id + ')" stroke="' + club.c2 + '" stroke-width="2.4"/>' +
      '<path d="M32 6 V57" stroke="' + club.c2 + '" stroke-width="3" opacity="0.55"/>' +
      '<circle cx="32" cy="30" r="13" fill="none" stroke="' + club.c2 + '" stroke-width="1.6" opacity="0.5"/>' +
      '<text x="32" y="35" text-anchor="middle" font-size="14" font-weight="800" fill="' + club.c2 + '" font-family="system-ui,sans-serif">' + esc(txt) + '</text>' +
      '</svg>';
  };

  UI.topbar = function (title, back) {
    var st = UI.st;
    var club = E.club(st.clubId);
    return '<div class="topbar">' +
      (back ? '<button class="icon-btn" data-act="back">‹</button>' : '') +
      UI.clubBadge(club, 34) +
      '<div class="tb-main"><div class="tb-title">' + esc(title || club.name) + '</div>' +
      '<div class="tb-sub">موسم ' + st.season + ' · أسبوع ' + (st.week + 1) + ' · ' + esc(E.dateOfWeek(st).label) + '</div></div>' +
      '<div class="tb-right"><span class="pill">' + (st.mode === 'player' ? 'لاعب' : 'مدرب') + '</span></div>' +
      '</div>';
  };

  UI.nav = function (active) {
    var items = [
      ['hub', 'الرئيسية', '⌂'],
      ['squad', 'الفريق', '⛹'],
      ['table', 'الجدول', '▤'],
      ['social', 'السوشيال', '💬'],
      ['more', 'المزيد', '☰']
    ];
    return '<nav class="nav">' + items.map(function (it) {
      return '<button class="nav-item' + (active === it[0] ? ' on' : '') + '" data-act="go" data-screen="' + it[0] + '"><span>' + it[2] + '</span>' + it[1] + '</button>';
    }).join('') + '</nav>';
  };

  UI.statBar = function (label, a, b, suffix) {
    var total = (a + b) || 1;
    var pa = Math.round(a / total * 100);
    return '<div class="statbar">' +
      '<div class="sb-top"><b class="sb-h">' + a + (suffix || '') + '</b><span class="sb-label">' + esc(label) + '</span><b class="sb-aw">' + b + (suffix || '') + '</b></div>' +
      '<div class="sb-track"><div class="sb-fill-home" style="width:' + pa + '%"></div><div class="sb-fill-away" style="width:' + (100 - pa) + '%"></div></div>' +
      '</div>';
  };



  UI.trustCard = function (st) {
    var t = st.trust || { coach: 60, board: 60, trend: 0, reason: '' };
    var isPlayer = st.mode === 'player';
    var val = isPlayer ? t.coach : t.board;
    var label = isPlayer ? 'ثقة المدرب فيك' : 'ثقة مجلس الإدارة';
    var trend = t.trend || 0;
    var arrow = trend > 0 ? '▲ +' + trend : (trend < 0 ? '▼ ' + trend : '— 0');
    var cls = trend > 0 ? 'good' : (trend < 0 ? 'bad' : '');
    var b = (!isPlayer && st.board) ? st.board : null;
    return '<div class="card trustcard">' +
      '<div class="row between"><b>' + label + '</b><span class="trustpct">' + Math.round(val) + '%</span></div>' +
      '<div class="trustbar"><div style="width:' + Math.round(val) + '%"></div></div>' +
      '<div class="row between" style="margin-top:6px"><span class="muted small">آخر تغيير: <b class="' + cls + '">' + arrow + '</b></span>' +
      '<span class="muted small">' + esc(t.reason || 'لسه مفيش ماتشات') + '</span></div>' +
      (b ? '<div class="muted small" style="margin-top:6px">هدف الموسم: مركز <b>' + b.target + '</b> أو أحسن · انت دلوقتي <b>' + b.rank + '</b> ' + (b.ok ? '✅' : '⚠️') + '</div>' : '') +
      '</div>';
  };

  UI.drawStadium = function (canvas) {
    var st = UI.st;
    if (!st) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = canvas.clientWidth || 340, H = 200;
    canvas.width = W * dpr; canvas.height = H * dpr;
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var lv = st.stadium || {};
    var pitchLv = lv.pitch || 1, gymLv = lv.gym || 1, acaLv = lv.academy || 1, shopLv = lv.shop || 1;
    var standH = 26 + (pitchLv - 1) * 9;
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#05080c'); sky.addColorStop(1, '#0d1a14');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    if (gymLv > 1) {
      ctx.fillStyle = 'rgba(255,240,180,' + (0.05 + gymLv * 0.03) + ')';
      ctx.beginPath(); ctx.moveTo(W * 0.2, 0); ctx.lineTo(W * 0.42, H); ctx.lineTo(W * 0.02, H); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(W * 0.8, 0); ctx.lineTo(W * 0.98, H); ctx.lineTo(W * 0.58, H); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#1c2530';
    ctx.fillRect(0, H * 0.34, W, standH);
    var rows = 2 + pitchLv;
    for (var r = 0; r < rows; r++) {
      for (var i = 0; i < W / 7; i++) {
        if (Math.random() > 0.35 + pitchLv * 0.08) continue;
        ctx.fillStyle = ['#e0e6ea', '#c9d4dc', '#ffd75e', '#7fb3d5'][i % 4];
        ctx.globalAlpha = 0.5 + Math.random() * 0.4;
        ctx.fillRect(3 + i * 7, H * 0.34 + 5 + r * 7, 3, 3);
      }
    }
    ctx.globalAlpha = 1;
    if (pitchLv >= 3) { ctx.fillStyle = '#2b3a48'; ctx.fillRect(0, H * 0.30, W, 6); }
    var g = ctx.createLinearGradient(0, H * 0.34 + standH, 0, H);
    g.addColorStop(0, '#2a7d4a'); g.addColorStop(1, '#37a05f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(W * 0.06, H * 0.34 + standH); ctx.lineTo(W * 0.94, H * 0.34 + standH);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    for (var s = 0; s < 8; s++) {
      if (s % 2) continue;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      var x1 = W * (0.06 + s * 0.11), x2 = W * (0.06 + (s + 1) * 0.11);
      ctx.moveTo(x1, H * 0.34 + standH); ctx.lineTo(x2, H * 0.34 + standH);
      ctx.lineTo(x2 * 1.12, H); ctx.lineTo(x1 * 0.9, H); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(W / 2, H * 0.34 + standH); ctx.lineTo(W / 2, H); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(W / 2, H * 0.72, W * 0.16, H * 0.14, 0, 0, 6.283); ctx.stroke();
    if (shopLv > 1) { ctx.fillStyle = '#ffd75e'; ctx.fillRect(W * 0.86, H * 0.34 + standH - 12, 26, 10); }
    if (acaLv > 1) { ctx.fillStyle = '#7fb3d5'; ctx.fillRect(W * 0.04, H * 0.34 + standH - 10, 22, 8); }
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, H - 22, W, 22);
    ctx.fillStyle = '#e8edf2'; ctx.font = '12px system-ui,sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('ملعب ' + (E.club(st.clubId).stadium || '') + ' · سعة ' + E.fmtMoney(E.club(st.clubId).cap || 0), W - 8, H - 7);
  };

  /* ---------------- screens ---------------- */
  UI.screens = {};

  /* ---------------- watch mode ---------------- */
  UI.screens.watch = function () {
    var st = UI.st;
    var lg = E.clubsIn(st.country + '1');
    var d = UI._watch || (UI._watch = { home: lg[0].id, away: lg[1].id });
    function chips(list, key) {
      return list.slice(0, 20).map(function (c) {
        return '<button class="chip' + (d[key] === c.id ? ' on' : '') + '" data-act="watchpick" data-key="' + key + '" data-club="' + c.id + '">' + esc(c.short) + '</button>';
      }).join('');
    }
    return UI.topbar('وضع المشاهدة', true) + '<div class="screen">' +
      '<div class="card"><h3 class="h3">اتفرج على ماتش من برّه</h3>' +
      '<div class="muted small">تختار فريقين وتتفرج على اللعب بالتفاصيل: تدخلات، صدّات، أخطاء، كروت وأهداف. مش بتدرب ولا بتلعب — بس بتتفرج.</div>' +
      '<div class="lbl" style="margin-top:10px">الفريق الأول</div><div class="chips">' + chips(lg, 'home') + '</div>' +
      '<div class="lbl" style="margin-top:8px">الفريق التاني</div><div class="chips">' + chips(lg, 'away') + '</div></div>' +
      '<div class="card"><div class="muted small">العرض: ' + ((st.settings && st.settings.view3d) ? '3D (منظور)' : '2D') + ' — تقدر تغيّره من ملفي.</div></div>' +
      '<button class="btn big" data-act="watchstart">ابدأ المشاهدة</button>' +
      '</div>' + UI.nav('hub');
  };



  UI.screens.boot = function () {
    var st = E.load();
    return '<div class="boot">' +
      '<div class="logo">حكاية كورة</div>' +
      '<p class="tag">لعبة كورة RPG — مسيرة لاعب ومسيرة مدرب</p>' +
      (st ? '<button class="btn big" data-act="resume">متابعة المسيرة</button>' : '') +
      '<button class="btn ' + (st ? 'ghost' : 'big') + '" data-act="new">' + (st ? 'لعبة جديدة' : 'ابدأ اللعب') + '</button>' +
      '<div class="fine">بياناتك محفوظة على جهازك</div>' +
      '</div>' + UI.nav('');
  };

  UI._draft = { mode: 'player', pos: 'ST', clubId: 'ceramica', name: '' };

  UI.screens.newgame = function () {
    var d = UI._draft;
    d.country = d.country || 'EGY';
    d.nationality = d.nationality || d.country;
    var clubs = D.CLUBS.filter(function (c) { return c.country === d.country; }).sort(function (a, b) { return b.rep - a.rep; });
    var posList = ['ST', 'LW', 'RW', 'CAM', 'CM', 'DM', 'CB', 'LB', 'RB', 'GK'];
    return '<div class="screen">' +
      '<h1 class="h1">مسيرة جديدة</h1>' +
      '<div class="seg">' +
      '<button class="seg-btn' + (d.mode === 'player' ? ' on' : '') + '" data-act="mode" data-mode="player">مسيرة لاعب</button>' +
      '<button class="seg-btn' + (d.mode === 'manager' ? ' on' : '') + '" data-act="mode" data-mode="manager">مسيرة مدرب</button>' +
      '</div>' +
      (d.mode === 'player'
        ? '<label class="lbl">اسمك في الملعب</label><input id="name-input" class="input" maxlength="18" placeholder="اكتب اسمك" value="' + esc(d.name) + '">' +
          '<label class="lbl">مركزك</label><div class="chips">' + posList.map(function (p) {
            return '<button class="chip' + (d.pos === p ? ' on' : '') + '" data-act="pos" data-pos="' + p + '">' + D.POS_AR[p] + '</button>';
          }).join('') + '</div>' +
          '<label class="lbl">جنسيتك (بتحدد المنتخب اللي ينفع يستدعيك)</label><div class="chips">' + D.COUNTRIES.map(function (co) {
            return '<button class="chip' + (d.nationality === co.code ? ' on' : '') + '" data-act="nat" data-code="' + co.code + '">' + co.flag + ' ' + co.name + '</button>';
          }).join('') + '</div>'
        : '<p class="muted">هتختار نادي وتبدأ من تحت. الميزانية بتزيد مع نتايجك.</p>') +
      '<label class="lbl">الدولة</label><div class="chips">' + D.COUNTRIES.map(function (co) {
        return '<button class="chip' + (d.country === co.code ? ' on' : '') + '" data-act="country" data-code="' + co.code + '">' + co.flag + ' ' + co.name + '</button>';
      }).join('') + '</div>' +
      '<div class="club-grid">' + clubs.map(function (c) {
        return '<button class="club-opt' + (d.clubId === c.id ? ' on' : '') + '" data-act="club" data-club="' + c.id + '">' +
          UI.clubBadge(c, 30) + '<span>' + esc(c.name) + '</span><small>' + (c.tier === 1 ? 'د1' : 'د2') + ' · ' + c.rep + '</small></button>';
      }).join('') + '</div>' +
      '<button class="btn big" data-act="start">ابدأ المسيرة</button>' +
      '</div>' + UI.nav('');
  };

  UI.screens.hub = function () {
    var st = UI.st;
    var club = E.club(st.clubId);
    var next = S.myLeagueFixture(st);
    var opp = next ? E.club(next.home === st.clubId ? next.away : next.home) : null;
    var cupTie = ((S.CUP_WEEKS[club.country] || []).indexOf(st.week) >= 0) ? S.myCupTie(st, club.country) : null;
    var eurTie = (S.EUR_WEEKS.indexOf(st.week) >= 0) ? S.myCupTie(st, 'europe') : null;
    var cwcTie = (S.CWC_WEEKS.indexOf(st.week) >= 0) ? S.myCupTie(st, 'cwc') : null;
    var leagueId = E.leagueOfClub(st.clubId);
    var leagueName = E.leagueInfo(leagueId).name;
    var rank = E.rankOf(st.leagues[leagueId].table, st.clubId);
    var u = st.user;
    var html = UI.topbar() +
      '<div class="screen">' +
      (st.startNote ? '<div class="card notice">' + esc(st.startNote) + '<button class="mini" data-act="dismiss-note" style="margin-right:8px">تمام</button></div>' : '') +
      '<div class="tilegrid">' +
        [['calendar', 'التقويم', '📅'], ['squad', 'الفريق', '⛹'], ['transfers', 'انتقالات', '🔁'], ['stadium', 'الاستاد', '🏟'],
         ['table', 'الجدول', '▤'], ['social', 'السوشيال', '💬'], ['profile', 'ملفي', '🎽'],
         ['ach', 'إنجازات', '🏆']].map(function (t) {
          return '<button class="tile" data-act="go" data-screen="' + t[0] + '"><span class="tile-ic">' + t[2] + '</span><span>' + t[1] + '</span></button>';
        }).join('') + '</div>' +
      UI.trustCard(st) +
      '<div class="row" style="gap:8px;margin-bottom:8px"><button class="chip" data-act="calendar">📅 التقويم</button><button class="chip" data-act="stats">📊 الهدافين</button><button class="chip" data-act="watch">👁️ شاهد ماتش</button></div>';

    if (u) {
      html += '<div class="hero card">' +
        '<div class="hero-top"><div><div class="hero-name">' + esc(u.name) + '</div>' +
        '<div class="muted small">' + D.POS_AR[u.pos] + ' · ' + u.age + ' سنة · رقم ' + u.shirt + '</div></div>' +
        '<div class="ovr"><b>' + u.overall + '</b><small>OVR</small></div></div>' +
        '<div class="hero-stats">' +
        '<div><b>' + u.seasonGoals + '</b><small>أهداف</small></div>' +
        '<div><b>' + u.seasonAssists + '</b><small>صناعة</small></div>' +
        '<div><b>' + (u.apps ? (u.ratingSum / u.apps).toFixed(1) : '—') + '</b><small>تقييم</small></div>' +
        '<div><b>' + E.fmtMoney(u.followers) + '</b><small>متابع</small></div>' +
        '</div>' +
        (u.injury > 0 ? '<div class="injbar">🚑 مصاب — مش متاح للماتش لمدة ' + u.injury + ' أسبوع. مينفعش تتدرب ولا تتختار لحد ما تخلص الإصابة.</div>' : '') +
        '<div class="hero-foot">' + (u.injury > 0 ? '<span class="tag-red">مصاب ' + u.injury + ' أسبوع</span>' : u.ban > 0 ? '<span class="tag-red">موقوف</span>' : '<span class="tag-green">جاهز</span>') +
        '<span class="muted small">قيمة سوقية ' + E.fmtMoney(u.value) + '</span></div>' +
        (st.formLog && st.formLog.length ? '<div class="formrow">' + st.formLog.map(function (x) {
          return '<span class="fch ' + (x === 'W' ? 'fch-w' : x === 'D' ? 'fch-d' : 'fch-l') + '">' + (x === 'W' ? 'ف' : x === 'D' ? 'ت' : 'خ') + '</span>';
        }).join('') + '<span class="muted small" style="margin-right:6px">آخر ' + st.formLog.length + ' ماتش</span></div>' : '') +
        '</div>';
    } else {
      html += '<div class="hero card"><div class="hero-top"><div><div class="hero-name">' + esc(club.name) + '</div>' +
        '<div class="muted small">' + leagueName + ' · المركز ' + rank + '</div></div>' +
        '<div class="ovr"><b>' + E.teamStrength(st, st.clubId).overall + '</b><small>قوة</small></div></div>' +
        '<div class="hero-stats">' +
        '<div><b>' + E.fmtMoney(st.finances.balance) + '</b><small>ميزانية</small></div>' +
        '<div><b>' + st.seasonStats.wins + '</b><small>فوز</small></div>' +
        '<div><b>' + st.seasonStats.draws + '</b><small>تعادل</small></div>' +
        '<div><b>' + st.seasonStats.losses + '</b><small>خسارة</small></div>' +
        '</div></div>';
    }

    html += '<div class="card matchcard">' +
      '<div class="mc-head">الماتش الجاي' + (next ? ' · ' + leagueName : '') + '</div>' +
      (opp ? '<div class="mc-body">' + UI.clubBadge(club, 40) + '<div class="mc-vs">' +
        '<div class="vs">' + esc(club.short) + ' <span>×</span> ' + esc(opp.short) + '</div>' +
        '<div class="muted small">' + (next.home === st.clubId ? 'على أرضك' : 'بره الأرض') + ' · أسبوع ' + (st.week + 1) + '</div></div>' + UI.clubBadge(opp, 40) + '</div>' : '<div class="muted">مفيش ماتشات</div>') +
      '<button class="btn big" data-act="prematch" data-comp="league">العب الماتش</button>' +
      '</div>';

    if (cupTie || eurTie || cwcTie) {
      var tie = cupTie || eurTie || cwcTie;
      var compKey = cupTie ? club.country : (eurTie ? 'europe' : 'cwc');
      var compName = cupTie ? st.cups[club.country].name : (eurTie ? st.europe.name : st.cwc.name);
      var oppId = tie.home === st.clubId ? tie.away : tie.home;
      html += '<div class="card matchcard cup">' +
        '<div class="mc-head">' + compName + ' · ' + (S.cupOf(st, compKey).roundNames[S.cupOf(st, compKey).round]) + '</div>' +
        '<div class="mc-body">' + UI.clubBadge(club, 36) + '<div class="mc-vs"><div class="vs">' + esc(club.short) + ' <span>×</span> ' + esc(E.club(oppId).short) + '</div><div class="muted small">ماتش خروج المغلوب</div></div>' + UI.clubBadge(E.club(oppId), 36) + '</div>' +
        '<button class="btn" data-act="prematch" data-comp="' + compKey + '">العب ماتش الكأس</button>' +
        '</div>';
    }

    if (u && u.youth) {
      html += '<div class="card matchcard youth">' +
        '<div class="mc-head">أكاديمية ' + esc(club.name) + ' · ماتش الشباب</div>' +
        '<div class="muted small">' + u.youthApps + ' ماتش · ' + u.youthGoals + ' هدف · متوسط تقييم ' + (u.youthRating || '—') + '</div>' +
        '<div class="muted small">لما مستواك يبقى قريب من الفريق الأول هتصعد. ماتشات الأكاديمية بتتلعب تلقائي.</div>' +
        '<button class="btn big" data-act="youthweek">العب ماتش الشباب</button>' +
        '</div>';
    }

    var tiles = [
      ['squad', 'الفريق', 'التشكيلة والتطوير', '⛹'],
      ['table', 'الجدول', 'الترتيب والنتائج', '▤'],
      ['training', 'التدريب', 'طوّر لاعبينك', '🏋'],
      ['transfers', 'الانتقالات', 'بيع واشتري', '⇄'],
      ['stadium', 'الاستاد', 'تطوير المنشآت', '🏟'],
      ['social', 'السوشيال', 'متابعين وكومنتات', '💬'],
      ['inbox', 'الرسايل', (root.Msgs && root.Msgs.unread(st) ? root.Msgs.unread(st) + ' رسالة مستنياك' : 'لاعيبة بيكلموك'), '✉️'],
      ['bot', 'ضد البوت', 'ماتش ودي', '🎮'],
      ['profile', 'ملفي', 'الأرقام والجوائز', '📊']
    ];
    html += '<div class="tiles">' + tiles.map(function (t) {
      return '<button class="tile" data-act="go" data-screen="' + t[0] + '"><span class="ti">' + t[3] + '</span><b>' + t[1] + '</b><small>' + t[2] + '</small></button>';
    }).join('') + '</div>';

    if (st.scouts.length && !st.scouts[0].seen) {
      html += '<div class="card notice"><b>كشافة في المدرجات</b><div class="muted small">' + esc(st.scouts[0].text) + '</div></div>';
    }
    html += '<button class="btn ghost wide" data-act="save">حفظ اللعبة</button>';
    html += '</div>' + UI.nav('hub');
    return html;
  };

  UI.screens.squad = function () {
    var st = UI.st;
    var squad = st.squads[st.clubId].slice().sort(function (a, b) { return b.overall - a.overall; });
    var lineup = E.lineupPlayers(st, st.clubId).map(function (p) { return p.id; });
    var html = UI.topbar('الفريق', true) + '<div class="screen">' +
      '<div class="row between"><h2 class="h2">القائمة (' + squad.length + ')</h2>' +
      '<div class="muted small">التشكيل: ' + st.tactics.formation + '</div></div>' +
      '<div class="list">';
    squad.forEach(function (p) {
      var inXI = lineup.indexOf(p.id) >= 0;
      html += '<div class="prow' + (inXI ? ' xi' : '') + '" data-act="player" data-id="' + p.id + '">' +
        '<div class="pos ' + D.POS_GROUP[p.pos] + '">' + D.POS_AR[p.pos].slice(0, 4) + '</div>' +
        '<div class="pinfo"><b>' + esc(p.name) + (p.isUser ? ' <span class="you">أنت</span>' : '') + '</b>' +
        '<small>' + p.age + ' سنة · فورمة ' + Math.round(p.form) + (p.injury ? ' · مصاب ' + p.injury + 'أ' : '') + (p.ban ? ' · موقوف' : '') + '</small></div>' +
        (inXI ? '<span class="pill starter">أساسي</span>' : '<span class="pill bench">بديل</span>') +
        '<div class="povr">' + p.overall + '</div></div>';
    });
    html += '</div></div>' + UI.nav('squad');
    return html;
  };

  UI.screens.player = function () {
    var st = UI.st, p = E.findPlayer(st, UI.params.id);
    if (!p) return UI.screens.squad();
    var attrs = D.ATTRS.map(function (k) {
      return '<div class="attr"><span>' + D.ATTR_AR[k] + '</span><div class="atrack"><div style="width:' + p.attrs[k] + '%"></div></div><b>' + Math.round(p.attrs[k]) + '</b></div>';
    }).join('');
    var showPot = p.isUser || p.age <= 21 ? (p.isUser ? 'مخفي' : '؟') : p.potential;
    return UI.topbar(p.name, true) + '<div class="screen">' +
      '<div class="card">' +
      '<div class="row between"><div><b class="big-name">' + esc(p.name) + '</b><div class="muted small">' + D.POS_AR[p.pos] + ' · ' + p.age + ' سنة</div></div>' +
      '<div class="ovr big"><b>' + p.overall + '</b><small>OVR</small></div></div>' +
      '<div class="meta-grid">' +
      '<div><small>قيمة</small><b>' + E.fmtMoney(p.value) + '</b></div>' +
      '<div><small>راتب</small><b>' + E.fmtMoney(p.wage) + '</b></div>' +
      '<div><small>فورمة</small><b>' + Math.round(p.form) + '</b></div>' +
      '<div><small>إمكانية</small><b>' + showPot + '</b></div>' +
      '</div></div>' +
      '<div class="card"><h3 class="h3">المهارات</h3>' + attrs + '</div>' +
      '<div class="card"><h3 class="h3">الموسم</h3><div class="meta-grid">' +
      '<div><small>مباريات</small><b>' + p.apps + '</b></div>' +
      '<div><small>أهداف</small><b>' + p.seasonGoals + '</b></div>' +
      '<div><small>صناعة</small><b>' + p.seasonAssists + '</b></div>' +
      '<div><small>رجل الماتش</small><b>' + p.motm + '</b></div></div></div>' +
      (p.clubId === st.clubId && !p.isUser && !p.youth ? (E.lineupPlayers(st, st.clubId).map(function (x) { return x.id; }).indexOf(p.id) >= 0
        ? '<div class="muted small" style="margin:6px 0">اللاعب أساسي في التشكيل</div>'
        : '<button class="btn" data-act="swapin" data-id="' + p.id + '">دخّله التشكيل الأساسي</button>') : '') +
      '<button class="btn" data-act="train" data-id="' + p.id + '">درّب اللاعب</button>' +
      (p.clubId === st.clubId && !p.isUser ? '<button class="btn ghost" data-act="sell" data-id="' + p.id + '">بيع اللاعب</button>' : '') +
      '</div>' + UI.nav('squad');
  };

  UI.screens.ach = function () {
    var st = UI.st;
    st.ach = st.ach || {};
    var u = st.user;
    var got = Object.keys(st.ach).length;
    var html = UI.topbar('الإنجازات', true) + '<div class="screen">' +
      '<div class="card"><div class="row between"><b class="big-name">الإنجازات</b><span class="pill">فتحت ' + got + ' من ' + S.ACH.length + '</span></div>' +
      '<div class="muted small" style="margin-top:6px">كل إنجاز بيديك مكافأة مالية على طول.</div></div>' +
      '<div class="card"><div class="list">' +
      S.ACH.map(function (a) {
        var done = !!st.ach[a.id];
        return '<div class="achrow' + (done ? ' done' : '') + '"><div class="achinfo"><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small></div>' +
          '<div class="achmoney">' + (done ? '✓' : '') + ' ' + E.fmtMoney(a.money) + '</div></div>';
      }).join('') +
      '</div></div>' +
      (u ? '<div class="card"><div class="row between"><span>رصيدك</span><b>' + E.fmtMoney(u.money || 0) + '</b></div></div>' : '') +
      '</div>' + UI.nav('hub');
    return html;
  };

  UI.screens.nt = function () {
    var st = UI.st, u = st.user;
    var code = u ? (u.nationality || st.country) : st.country;
    var called = u && root.NT.isCalled(st);
    var squad = root.NT.squadList(st);
    var html = UI.topbar('المنتخب', true) + '<div class="screen">' +
      '<div class="card"><div class="row between"><div><b class="big-name">منتخب ' + esc(root.NT.NAMES[code] || code) + '</b>' +
      '<div class="muted small">قوة المنتخب ' + root.NT.strength(st, code) + '</div></div>' +
      '<span class="pill">' + (called ? 'مستدعى' : 'مش مستدعى') + '</span></div>' +
      (u ? '<div class="meta-grid"><div><small>مشاركات</small><b>' + (u.caps || 0) + '</b></div>' +
        '<div><small>أهداف دولية</small><b>' + (u.ntGoals || 0) + '</b></div>' +
        '<div><small>مستواك</small><b>' + u.overall + '</b></div>' +
        '<div><small>سمعة</small><b>' + Math.round(u.reputation) + '</b></div></div>' : '') +
      (called ? '' : '<div class="muted small" style="margin-top:8px">لما مستواك يعلى وتلعب كويس في ناديك، المدرب هينده عليك.</div>') +
      '</div>' +
      '<div class="card"><h3 class="h3">قائمة المنتخب</h3><div class="list">' +
      squad.slice(0, 18).map(function (p) {
        var cc = E.club(p.clubId);
        return '<div class="prow"><div class="pos ' + D.POS_GROUP[p.pos] + '">' + D.POS_AR[p.pos].slice(0, 4) + '</div>' +
          '<div class="pinfo"><b>' + esc(p.name) + (p.isUser ? ' <span class="you">أنت</span>' : '') + '</b><small>' + esc(cc ? cc.short : '') + '</small></div>' +
        '<div class="povr">' + p.overall + '</div></div>';
      }).join('') + '</div></div>';
    if (st.ntLog && st.ntLog.length) {
      html += '<div class="card"><h3 class="h3">آخر الماتشات الدولية</h3>' + st.ntLog.slice(0, 6).map(function (m) {
        return '<div class="res-row"><span>' + esc(root.NT.NAMES[m.code] || m.code) + '</span><b>' + m.score[0] + '-' + m.score[1] + '</b><span>' + esc(root.NT.NAMES[m.opp] || m.opp) + '</span></div>';
      }).join('') + '</div>';
    }
    if (st.ntHistory && st.ntHistory.length) {
      html += '<div class="card"><h3 class="h3">البطولات</h3>' + st.ntHistory.map(function (t) {
        return '<div class="res-row"><span>' + esc(t.name) + '</span><b>🏆</b><span>' + esc(t.championName) + '</span></div>';
      }).join('') + '</div>';
    }
    html += '</div>' + UI.nav('more');
    return html;
  };

  UI.screens.youthresult = function () {
    var st = UI.st, y = UI.params.youth || {};
    var m = y.match || {};
    var u = st.user;
    return UI.topbar('ماتش الشباب', false) + '<div class="screen">' +
      '<div class="card"><h3 class="h3">نتيجة الأكاديمية</h3>' +
      '<div class="res-row"><span>' + esc(E.club(u.clubId).name) + ' (شباب)</span><b>' + (m.goals || 0) + '</b><span>' + esc(m.opp || '') + '</span></div>' +
      '<div class="meta-grid"><div><small>أهدافك</small><b>' + (m.goals || 0) + '</b></div>' +
      '<div><small>تقييمك</small><b>' + (m.rating || '—') + '</b></div>' +
      '<div><small>ماتشات</small><b>' + u.youthApps + '</b></div>' +
      '<div><small>متوسط</small><b>' + (u.youthRating || '—') + '</b></div></div>' +
      (y.promoted ? '<div class="notice">🎉 اترقّيت للفريق الأول. من دلوقتي بتلعب ماتشات الفريق الأول.</div>' : '<div class="muted small">كمّل شغل في الأكاديمية.</div>') +
      '</div>' +
      '<button class="btn big" data-act="go" data-screen="hub">كمّل</button>' +
      '</div>' + UI.nav('hub');
  };

  UI.screens.prematch = function () {
    var st = UI.st;
    var comp = UI.params.comp || 'league';
    var home, away, neutral = false;
    if (comp === 'league') { var fx = S.myLeagueFixture(st); home = fx.home; away = fx.away; }
    else { var tie = S.myCupTie(st, comp); if (!tie) return UI.screens.hub(); home = tie.home; away = tie.away; neutral = true; }
    var xi = E.lineupPlayers(st, st.clubId);
    var oppId = home === st.clubId ? away : home;
    var myS = E.teamStrength(st, st.clubId), opS = E.teamStrength(st, oppId);
    var html = UI.topbar('قبل الماتش', true) + '<div class="screen">' +
      '<div class="card matchup">' +
      '<div class="mu-team">' + UI.clubBadge(E.club(home), 46) + '<b>' + esc(E.club(home).short) + '</b><small>' + myS.overall + '</small></div>' +
      '<div class="mu-mid">VS</div>' +
      '<div class="mu-team">' + UI.clubBadge(E.club(away), 46) + '<b>' + esc(E.club(away).short) + '</b><small>' + opS.overall + '</small></div>' +
      '</div>' +
      '<div class="card"><h3 class="h3">التشكيل</h3><div class="chips">' +
      Object.keys(D.FORMATIONS).map(function (f) { return '<button class="chip' + (st.tactics.formation === f ? ' on' : '') + '" data-act="formation" data-f="' + f + '">' + f + '</button>'; }).join('') +
      '</div><div class="chips">' +
      ['دفاعي', 'متوازن', 'هجومي'].map(function (m) { return '<button class="chip' + (st.tactics.mentality === m ? ' on' : '') + '" data-act="mentality" data-m="' + m + '">' + m + '</button>'; }).join('') +
      '</div></div>' +
      '<div class="card"><h3 class="h3">الـ11 الأساسي</h3><div class="xi-list">' +
      xi.map(function (p) { return '<div class="xi-item"><span class="num">' + p.shirt + '</span>' + esc(p.name) + '<span class="pos-tag">' + D.POS_AR[p.pos].slice(0, 4) + '</span><b>' + p.overall + '</b></div>'; }).join('') +
      '</div></div>' +
      '<div class="card"><h3 class="h3">طريقة المشاهدة</h3><div class="chips">' +
      ['highlights', 'full'].map(function (v) {
        var on = (st.settings && st.settings.viewMode ? st.settings.viewMode : 'highlights') === v;
        return '<button class="chip' + (on ? ' on' : '') + '" data-act="viewmode" data-v="' + v + '">' + (v === 'full' ? 'الماتش كامل (كل 5 ثواني = دقيقة)' : 'أهم اللقطات') + '</button>';
      }).join('') + '</div>' +
      '<div class="muted small" style="margin-top:6px">الماتش كامل بياخد حوالي 7 دقايق حقيقية. أهم اللقطات بيعرض الأهداف والصدّات والركنيات بسرعة.</div></div>' +
      '<button class="btn big" data-act="kickoff" data-comp="' + comp + '" data-home="' + home + '" data-away="' + away + '" data-neutral="' + (neutral ? 1 : 0) + '">ابدأ الماتش</button>' +
      '</div>' + UI.nav('hub');
    return html;
  };

  UI.screens.live = function () {
    var st = UI.st, m = UI.pending;
    if (!m) return UI.screens.hub();
    return '<div class="live">' +
      '<div class="live-top">' +
      '<div class="lt-team">' + UI.clubBadge(E.club(m.home), 30) + '<b>' + esc(E.club(m.home).short) + '</b></div>' +
      '<div class="lt-mid"><div class="live-score" id="live-score">0 - 0</div><div class="live-clock" id="live-clock">0\'</div></div>' +
      '<div class="lt-team">' + UI.clubBadge(E.club(m.away), 30) + '<b>' + esc(E.club(m.away).short) + '</b></div>' +
      '</div>' +
      '<div class="pitchwrap"><canvas id="pitch-canvas" class="pitch"></canvas>' +
      (m.match && m.match.weather ? '<div class="wx ' + (m.match.weather === 'مطر' ? 'wx-rain' : (m.match.weather === 'حر' ? 'wx-heat' : '')) + '"></div>' : '') +
      '</div>' +
      (m.match && m.match.weather ? '<div class="wxchip">الجو: ' + esc(m.match.weather) + (m.match.weather === 'مطر' ? ' · التحكم أصعب والمهاجمين بيضيعوا أكتر' : (m.match.weather === 'حر' ? ' · اللياقة بتنزل أسرع' : '')) + '</div>' : '') +
      (UI.match && !UI.watchMode ? '<div class="mgr" id="mgr-panel">' + UI.mgrPanel() + '</div>' : '') +
      (UI.watchMode ? '<div class="wxchip">👁️ وضع المشاهدة — مش بتدرب الفريقين</div>' : '') +
      '<div class="live-controls">' +
      '<button class="ctl" data-act="pause" id="pause-btn">إيقاف</button>' +
      '<button class="ctl" data-act="speed" data-s="1">1x</button>' +
      '<button class="ctl" data-act="speed" data-s="2">2x</button>' +
      '<button class="ctl" data-act="speed" data-s="4">4x</button>' +
      '<button class="ctl" data-act="skip">إنهاء سريع</button>' +
      '</div>' +
      '<div class="live-controls">' +
      '<button class="ctl" data-act="skipintro">تخطي المقدمة</button>' +
      '<button class="ctl" data-act="hlnow">📺 أهم اللقطات</button>' +
      '</div>' +
      '<div class="live-hint muted small">الحكم بيرمي العملة قبل البداية، وبعدها الكاميرا بتتابع الكورة. تقدر تسرّع أو تخلص الماتش فوراً.</div>' +
      '</div>';
  };

  UI.mountPitch = function (canvas) {
    var m = UI.pending;
    var st = UI.st;
    var view = new root.PitchView(canvas, { state: st, formation: st.tactics.formation, mode3d: !(st.settings && st.settings.view3d === false) });
    UI.view = view;
    view.setPace(st.settings && st.settings.viewMode === 'full' ? 'full' : 'normal');
    if (m.match) {
      var live = m.match;
      var built = { home: live.home, away: live.away, homeName: live.homeName, awayName: live.awayName, score: live.score, stats: live.stats, events: live.events.slice(), ratings: live.pstats, motm: null };
      view.load(built);
      view.liveMatch = live;
      view.onTickExtra = function (minute) {
        while (live.minute < Math.floor(minute) && !live.done) {
          var before = live.events.length;
          M.step(live);
          for (var i = before; i < live.events.length; i++) view.events.push(live.events[i]);
          view.events.sort(function (a, b) { return a.min - b.min; });
        }
        if (!UI._mgrT || Date.now() - UI._mgrT > 1200) { UI._mgrT = Date.now(); UI.refreshMgr(); }
      };
    } else {
      view.load(m.sim);
    }
    try {
      if (root.Sound) {
        root.Sound.init(); root.Sound.applySettings(st);
        root.Sound.whistle(); root.Sound.crowdStart();
      }
    } catch (e) {}
    var lastScore = (m.match ? m.match.score[0] + m.match.score[1] : (m.sim ? m.sim.score[0] + m.sim.score[1] : 0));
    view.onTick = function (minute, score) {
      var tot = score[0] + score[1];
      if (tot !== lastScore) {
        lastScore = tot;
        try { if (root.Sound) root.Sound.goal(); } catch (e) {}
      } else if (root.Sound && Math.random() < 0.02) { try { root.Sound.crowdChance(); } catch (e) {} }
      var el = document.getElementById('live-score');
      if (el) el.textContent = score[0] + ' - ' + score[1];
      var cl = document.getElementById('live-clock');
      if (cl) cl.textContent = Math.floor(minute) + "'";
    };
    view.onFinish = function () {
      try { if (root.Sound) { root.Sound.whistle(); root.Sound.crowdStop(); } } catch (e) {}
      if (UI.match) {
        while (!UI.match.done) M.step(UI.match);
        m.sim = M.finish(UI.match);
        UI.match = null;
      }
      UI.showResult();
    };
    view.start();
  };

  UI.showResult = function () {
    UI.go('result');
  };

  /* ---------- اللقطات وتحليل الأهداف ---------- */
  UI.keyMoments = function (sim) {
    var out = [];
    (sim.events || []).forEach(function (e) {
      if (e.type === 'goal') out.push({ e: e, kind: 'goal', icon: '⚽', label: 'هدف' });
      else if (e.type === 'save' && e.big) out.push({ e: e, kind: 'save', icon: '🧤', label: 'صدة' });
      else if (e.type === 'header') out.push({ e: e, kind: 'header', icon: '🙆', label: 'رأسية' });
      else if (e.type === 'corner') out.push({ e: e, kind: 'corner', icon: '🚩', label: 'ركنية' });
      else if (e.type === 'red') out.push({ e: e, kind: 'red', icon: '🟥', label: 'طرد' });
    });
    return out.slice(0, 16);
  };

  UI.spotLabel = function (spot) {
    if (!spot) return '';
    var x = spot.x || 0, y = spot.y || 0;
    var side = x < -0.33 ? 'شمال' : x > 0.33 ? 'يمين' : 'النص';
    var high = y > 0.66 ? 'عالي' : y > 0.33 ? 'متوسط' : 'منخفض';
    return side + ' · ' + high;
  };

  UI.goalMapSVG = function (spot, w) {
    var W = w || 132, H = Math.round(W * 2.44 / 7.32);
    var sx = spot ? (spot.x || 0) : 0, sy = spot ? (spot.y || 0) : 0.4;
    var x = W / 2 + sx * (W / 2 - 5);
    var y = H - 5 - sy * (H - 10);
    var g = '';
    for (var i = 1; i < 6; i++) g += '<line x1="' + (W * i / 6) + '" y1="1" x2="' + (W * i / 6) + '" y2="' + (H - 1) + '" stroke="rgba(255,255,255,.16)"/>';
    for (var j = 1; j < 3; j++) g += '<line x1="1" y1="' + (H * j / 3) + '" x2="' + (W - 1) + '" y2="' + (H * j / 3) + '" stroke="rgba(255,255,255,.16)"/>';
    return '<svg class="gmap" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
      '<rect x="1" y="1" width="' + (W - 2) + '" height="' + (H - 2) + '" rx="2" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.5)"/>' +
      g + '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.2" fill="#ff5d5d" stroke="#fff" stroke-width="1.2"/></svg>';
  };

  UI.screens.result = function () {
    var m = UI.pending;
    if (!m) return UI.screens.hub();
    var sim = m.sim, st = UI.st;
    var h = sim.stats.home, a = sim.stats.away;
    var homeClub = E.club(sim.home), awayClub = E.club(sim.away);
    var rows = [
      ['استحواذ', h.poss, a.poss, '%'],
      ['تسديدات', h.shots, a.shots, ''],
      ['على المرمى', h.on, a.on, ''],
      ['ركنيات', h.corners, a.corners, ''],
      ['أخطاء', h.fouls, a.fouls, ''],
      ['أوفسايد', h.offsides, a.offsides, ''],
      ['أصفر', h.yellow, a.yellow, ''],
      ['أحمر', h.red, a.red, '']
    ];
    var mySide = sim.home === st.clubId ? 'home' : 'away';
    var ratings = Object.keys(sim.ratings).map(function (id) { return sim.ratings[id]; })
      .filter(function (p) { return p.side === mySide; }).sort(function (x, y) { return y.rating - x.rating; }).slice(0, 6);
    var goals = sim.events.filter(function (e) { return e.type === 'goal'; });
    return UI.topbar('النتيجة', false) + '<div class="screen">' +
      '<div class="card scorecard">' +
      '<div class="sc-row"><div class="sc-team">' + UI.clubBadge(homeClub, 38) + '<span>' + esc(homeClub.short) + '</span></div>' +
      '<div class="sc-num">' + sim.score[0] + ' - ' + sim.score[1] + '</div>' +
      '<div class="sc-team">' + UI.clubBadge(awayClub, 38) + '<span>' + esc(awayClub.short) + '</span></div></div>' +
      (sim.motm ? '<div class="motm">⭐ رجل الماتش: <b>' + esc(sim.motm.name) + '</b> (' + sim.motm.rating.toFixed(1) + ')</div>' : '') +
      '</div>' +
      '<div class="card"><h3 class="h3">الإحصائيات</h3>' + rows.map(function (r) { return UI.statBar(r[0], r[1], r[2], r[3]); }).join('') + '</div>' +
      (goals.length ? '<div class="card"><h3 class="h3">الأهداف</h3>' + goals.map(function (g) {
        return '<div class="goal-row"><span class="min">' + g.min + "'</span>" + esc(g.player) + (g.assist ? ' <small class="muted">(' + esc(g.assist) + ')</small>' : '') + (g.how ? ' <small class="muted">· ' + esc(g.how) + '</small>' : '') + '</div>';
      }).join('') + '</div>' : '') +
      (goals.length ? '<div class="card"><h3 class="h3">تحليل الأهداف — الكورة دخلت فين</h3>' + goals.map(function (g) {
        var sideName = g.side === 'home' ? sim.homeName : sim.awayName;
        return '<div class="goalmap-row">' + UI.goalMapSVG(g.goalSpot || g.spot, 120) +
          '<div class="goalmap-info"><b>' + g.min + "' " + esc(g.player) + '</b>' +
          '<small class="muted">' + esc(sideName) + (g.how ? ' · ' + esc(g.how) : '') + '</small>' +
          '<small class="gmap-zone">' + esc(UI.spotLabel(g.goalSpot || g.spot)) + '</small></div></div>';
      }).join('') + '</div>' : '') +
      (UI.keyMoments(sim).length ? '<div class="card"><h3 class="h3">أهم اللقطات</h3>' +
        UI.keyMoments(sim).slice(0, 8).map(function (mo) {
          var q = String.fromCharCode(39);
          return '<div class="hl-row"><span class="hl-min">' + mo.e.min + q + '</span><span class="hl-ic">' + mo.icon + '</span>' +
            '<span class="hl-txt">' + esc(M.line(mo.e, st)) + '</span></div>';
        }).join('') +
        '<button class="btn" data-act="hlopen">📺 شاهد اللقطات</button>' +
        '<button class="btn ghost" data-act="watchfull">▶ شاهد الماتش كامل (كل 5 ثواني = دقيقة)</button></div>' : '') +
      '<div class="card"><h3 class="h3">تقييماتك</h3>' + ratings.map(function (p) {
        return '<div class="rate-row"><span>' + esc(p.name) + '</span><b class="' + (p.rating >= 7.5 ? 'good' : p.rating < 6 ? 'bad' : '') + '">' + p.rating.toFixed(1) + '</b></div>';
      }).join('') + '</div>' +
      (st.lastPay ? '<div class="card paycard"><h3 class="h3">فلوس الماتش</h3>' +
        '<div class="payrow"><span>مكافأة ' + esc(st.lastPay.result) + (st.lastPay.goals ? ' + ' + st.lastPay.goals + ' هدف' : '') + '</span><b class="good">+' + E.fmtMoney(st.lastPay.bonus) + '</b></div>' +
        '<div class="payrow"><span>راتبك الأسبوعي</span><b>' + E.fmtMoney(st.lastPay.wage) + '</b></div>' +
        '<div class="payrow total"><span>رصيدك</span><b>' + E.fmtMoney(st.lastPay.money) + '</b></div>' +
        '<div class="muted small">الراتب بينزل كل أسبوع لوحده، والمكافأة على حسب النتيجة والأهداف ورجل الماتش.</div></div>' : '') +
      '<button class="btn big" data-act="finish-match">كمّل</button>' +
      '</div>' + UI.nav('hub');
  };

  /* ---------------- أهم اللقطات ---------------- */
  UI.hl = null;
  UI.rp = null;

  UI.currentSim = function () {
    if (UI.pending && UI.pending.sim) return UI.pending.sim;
    var live = UI.pending && UI.pending.match;
    if (!live) return null;
    return {
      home: live.home, away: live.away, homeName: live.homeName, awayName: live.awayName,
      score: live.score.slice(), stats: live.stats, events: live.events.slice(), ratings: live.pstats, motm: null
    };
  };

  UI.screens.highlights = function () {
    var d = UI.hl || {};
    var sim = d.sim;
    if (!sim) return UI.screens.hub();
    var moments = UI.keyMoments(sim);
    var idx = Math.min(d.idx || 0, Math.max(0, moments.length - 1));
    var cur = moments[idx];
    return UI.topbar('أهم اللقطات', true) + '<div class="screen">' +
      '<div class="pitchwrap"><canvas id="hl-canvas" class="pitch"></canvas></div>' +
      '<div class="card"><div class="row between"><b>' + (cur ? cur.e.min + "' · " + cur.label : 'مفيش لقطات') + '</b><span class="pill">' + (moments.length ? (idx + 1) + '/' + moments.length : '0') + '</span></div>' +
      '<div class="muted small" style="margin-top:6px">' + esc(cur ? M.line(cur.e, UI.st) : '') + '</div>' +
      (cur && cur.e.goalSpot ? '<div class="hl-map">' + UI.goalMapSVG(cur.e.goalSpot, 128) + '<small class="gmap-zone">' + esc(UI.spotLabel(cur.e.goalSpot)) + '</small></div>' : '') +
      '</div>' +
      '<div class="chips">' + moments.map(function (mo, i) {
        return '<button class="chip' + (i === idx ? ' on' : '') + '" data-act="hlplay" data-i="' + i + '">' + mo.icon + ' ' + mo.e.min + "'</button>";
      }).join('') + '</div>' +
      '<div class="muted small">دوس على أي لقطة عشان تتفرج عليها تاني.</div>' +
      '</div>' + UI.nav('hub');
  };

  UI.mountHighlights = function () {
    var canvas = document.getElementById('hl-canvas');
    if (!canvas || !UI.hl || !UI.hl.sim) return;
    var st = UI.st;
    if (UI.hlView) { try { UI.hlView.stop(); } catch (e) {} UI.hlView = null; }
    var view = new root.PitchView(canvas, { state: st, formation: st.tactics.formation, mode3d: !(st.settings && st.settings.view3d === false) });
    view.load(UI.hl.sim);
    view.setManual(true);
    view.crowdFill = 1;
    UI.hlView = view;
    view.start();
    UI.playMoment(UI.hl.idx || 0);
  };

  UI.playMoment = function (i) {
    var view = UI.hlView;
    if (!view || !UI.hl) return;
    var moments = UI.keyMoments(UI.hl.sim);
    var mo = moments[i];
    if (!mo) return;
    UI.hl.idx = i;
    view.action = null;
    view.players.forEach(function (p) { p.dive = null; p.jump = 0; p.celebrating = 0; p.down = 0; });
    view.ball.inFlight = false; view.ball.mode = null; view.ball.z = 0;
    view.playEvent(mo.e);
  };

  /* ---------------- الماتش كامل ---------------- */
  UI.screens.replay = function () {
    var d = UI.rp || {};
    var sim = d.sim;
    if (!sim) return UI.screens.hub();
    return UI.topbar('الماتش كامل', true) + '<div class="screen">' +
      '<div class="live">' +
      '<div class="live-top">' +
      '<div class="lt-team"><b>' + esc(sim.homeName) + '</b></div>' +
      '<div class="lt-mid"><div class="live-score" id="rp-score">0 - 0</div><div class="live-clock" id="rp-clock">0\'</div></div>' +
      '<div class="lt-team"><b>' + esc(sim.awayName) + '</b></div>' +
      '</div>' +
      '<div class="pitchwrap"><canvas id="rp-canvas" class="pitch"></canvas></div>' +
      '<div class="live-controls">' +
      '<button class="ctl" data-act="rpspeed" data-s="1">1x</button>' +
      '<button class="ctl" data-act="rpspeed" data-s="3">3x</button>' +
      '<button class="ctl" data-act="rpspeed" data-s="6">6x</button>' +
      '<button class="ctl" data-act="rpstop">إيقاف</button>' +
      '</div>' +
      '<div class="muted small">الماتش كامل: كل 5 ثواني = دقيقة ماتش. جرّب 3x لو مستعجل.</div>' +
      '</div>' +
      '</div>' + UI.nav('hub');
  };

  UI.mountReplay = function () {
    var canvas = document.getElementById('rp-canvas');
    if (!canvas || !UI.rp || !UI.rp.sim) return;
    var st = UI.st;
    if (UI.rpView) { try { UI.rpView.stop(); } catch (e) {} UI.rpView = null; }
    var view = new root.PitchView(canvas, { state: st, formation: st.tactics.formation, mode3d: !(st.settings && st.settings.view3d === false) });
    view.setPace('full');
    view.load(UI.rp.sim);
    view.crowdFill = 1;
    view.onTick = function (minute, score) {
      var el = document.getElementById('rp-score');
      if (el) el.textContent = score[0] + ' - ' + score[1];
      var cl = document.getElementById('rp-clock');
      if (cl) cl.textContent = Math.floor(minute) + "'";
    };
    view.onFinish = function () {
      try { if (root.Sound) { root.Sound.whistle(); root.Sound.crowdStop(); } } catch (e) {}
      UI.toast('خلص الماتش');
    };
    UI.rpView = view;
    view.start();
  };

  /* ---------------- actions ---------------- */
  UI.actions = {};
  UI.actions.viewmode = function (el) {
    var st = UI.st;
    st.settings = st.settings || {};
    st.settings.viewMode = el.dataset.v === 'full' ? 'full' : 'highlights';
    E.save(st);
    UI.render();
  };
  UI.actions.skipintro = function () { if (UI.view && UI.view.skipIntro) UI.view.skipIntro(); };
  UI.actions.hlnow = function () {
    var sim = UI.currentSim();
    if (!sim) return UI.toast('لسه مفيش لقطات');
    UI.hl = { sim: sim, idx: 0 };
    UI.go('highlights');
    setTimeout(UI.mountHighlights, 60);
  };
  UI.actions.hlopen = function () {
    var sim = UI.currentSim();
    if (!sim) return;
    UI.hl = { sim: sim, idx: 0 };
    UI.go('highlights');
    setTimeout(UI.mountHighlights, 60);
  };
  UI.actions.hlplay = function (el) {
    var i = parseInt(el.dataset.i, 10) || 0;
    if (!UI.hl) return;
    UI.hl.idx = i;
    if (!UI.hlView) { UI.render(); setTimeout(UI.mountHighlights, 60); return; }
    UI.playMoment(i);
    UI.render();
    setTimeout(UI.mountHighlights, 60);
  };
  UI.actions.watchfull = function () {
    var sim = UI.currentSim();
    if (!sim) return;
    UI.rp = { sim: sim };
    UI.go('replay');
    setTimeout(UI.mountReplay, 60);
  };
  UI.actions.rpspeed = function (el) {
    var v = parseFloat(el.dataset.s) || 1;
    if (UI.rpView) UI.rpView.setSpeed(v);
  };
  UI.actions.rpstop = function () { if (UI.rpView) UI.rpView.stop(); };

  UI.actions.watch = function () { UI.go('watch'); };
  UI.actions.watchpick = function (el) {
    UI._watch = UI._watch || {};
    UI._watch[el.dataset.key] = el.dataset.club;
    UI.render();
  };
  UI.actions.watchstart = function () {
    var st = UI.st, d = UI._watch || {};
    var lg = E.clubsIn(st.country + '1');
    var home = d.home || lg[0].id, away = d.away || lg[1].id;
    if (home === away) return UI.toast('اختار فريقين مختلفين');
    var mm = M.begin(st, home, away, { neutral: true, seed: Math.floor(Math.random() * 1e6) });
    UI.match = mm;
    UI.watchMode = true;
    UI.pending = { comp: 'watch', home: home, away: away, sim: null, match: mm };
    UI.go('live');
  };


  UI.actions.go = function (el) { UI.go(el.dataset.screen); };
  UI.actions['dismiss-note'] = function () { UI.st.startNote = null; E.save(UI.st); UI.render(); };
  UI.actions.ach = function () { UI.go('ach'); };
  UI.actions.back = function () { UI.go('hub'); };
  UI.actions.new = function () { UI._draft = { mode: 'player', pos: 'ST', clubId: 'ceramica', name: '' }; UI.go('newgame'); };
  UI.actions.resume = function () {
    var st = E.load();
    if (!st) return UI.toast('مفيش حفظ');
    UI.st = st;
    UI.go('hub');
  };
  UI.actions.mode = function (el) { UI._draft.mode = el.dataset.mode; UI.render(); };
  UI.actions.nat = function (el) { UI._draft.nationality = el.dataset.code; UI.render(); };
  UI.actions.country = function (el) {
    UI._draft.country = el.dataset.code;
    var first = D.CLUBS.filter(function (c) { return c.country === el.dataset.code; }).sort(function (a, b) { return b.rep - a.rep; })[0];
    UI._draft.clubId = first ? first.id : UI._draft.clubId;
    UI.render();
  };
  UI.actions.youthweek = function () {
    var st = UI.st;
    var res = S.youthMatch(st);
    var fx = S.myLeagueFixture(st);
    if (fx) {
      var sim = M.simulate(st, fx.home, fx.away, { seed: Math.floor(Math.random() * 1e6) });
      E.applyResult(st, E.leagueOfClub(st.clubId), fx, sim);
      S.afterMatch(st, 'league', fx.home, fx.away, sim);
    }
    var status = S.endWeek(st);
    E.save(st);
    UI.params.youth = res;
    if (res && res.promoted) {
      UI.toast('اترقّيت للفريق الأول!');
      if (root.Sound) { root.Sound.init(); root.Sound.applySettings(st); root.Sound.confirm(); }
      return UI.go('cutscene', { cut: { kind: 'contract', clubId: st.clubId, player: st.user.name, wage: st.user.wage, years: st.user.contract || 4, next: 'youthresult' } });
    }
    if (status === 'season_end') {
      st.lastSeason = E.endSeason(st);
      if (root.NT && st.mode === 'player') { var due = root.NT.due(st); if (due) st.lastSeason.tournament = root.NT.runTournament(st, due); }
      E.save(st);
      return UI.go('seasonend');
    }
    UI.go('youthresult');
  };
  UI.actions.pos = function (el) { UI._draft.pos = el.dataset.pos; UI.render(); };
  UI.actions.club = function (el) { UI._draft.clubId = el.dataset.club; UI.render(); };
  UI.actions.name = function () {};
  UI.actions.start = function () {
    var d = UI._draft;
    var nameInput = document.getElementById('name-input');
    if (nameInput) d.name = nameInput.value.trim();
    if (d.mode === 'player' && !d.name) return UI.toast('اكتب اسمك الأول');
    UI.st = E.newGame({ mode: d.mode, name: d.name || 'المدرب', pos: d.pos, clubId: d.clubId, nationality: d.nationality, country: d.country });
    var st = UI.st, club = E.club(st.clubId);
    if (d.mode === 'player') {
      var xi = E.lineupPlayers(st, st.clubId).map(function (p) { return p.id; });
      st.user.onBench = xi.indexOf(st.user.id) < 0;
      if (club.rep >= 86) {
        E.pushNews(st, 'انتقال لافت: ' + st.user.name + ' ينضم إلى ' + club.name + ' — الجمهور متشكك في جاهزيته', 'transfer');
        st.startNote = st.user.onBench
          ? 'انتقلت لنادي كبير ومستواك لسه أقل من نجومه، فبتبدأ على الدكة. اقنع المدرب في التدريبات والفرص القليلة اللي هتاخدها.'
          : 'انتقلت لنادي كبير ونجحت تدخل التشكيل — بس المنافسة على مركزك هتكون شرسة.';
      } else if (st.user.onBench) {
        st.startNote = 'المدرب مش مقتنع بيك من الأول. اشتغل في التدريبات عشان تدخل التشكيل.';
      }
    } else if (club.rep >= 86) {
      st.pressure = 'عالية';
      E.pushNews(st, 'تعيين غير مضمون: ' + club.name + ' تختار مدرب مبتدئ — الصحافة مش مقتنعة', 'news');
      st.startNote = 'نادي كبير جابك وانت مدرب مبتدئ: المجلس مش صبور، ولو النتايج ماجتش بسرعة ممكن يتخد القرار.';
    }
    E.save(UI.st);
    UI.go('hub');
  };
  UI.actions.save = function () { E.save(UI.st); UI.toast('تم الحفظ على الجهاز'); };
  UI.actions.prematch = function (el) { UI.go('prematch', { comp: el.dataset.comp }); };
  UI.actions.formation = function (el) {
    UI.st.tactics.formation = el.dataset.f;
    UI.st.lineup = E.autoLineup(UI.st, UI.st.clubId);
    UI.st.lineupClub = UI.st.clubId;
    UI.render();
  };
  UI.actions.mentality = function (el) { UI.st.tactics.mentality = el.dataset.m; UI.render(); };
  UI.actions.player = function (el) { UI.go('player', { id: el.dataset.id }); };

  UI.actions.kickoff = function (el) {
    var st = UI.st;
    var home = el.dataset.home, away = el.dataset.away, neutral = el.dataset.neutral === '1';
    var seed = Math.floor(Math.random() * 1e6);
    if (st.mode === 'manager') {
      var xi = E.lineupPlayers(st, st.clubId);
      var xiIds = xi.map(function (p) { return p.id; });
      var bench = E.ensureSquad(st, st.clubId).filter(function (p) {
        return xiIds.indexOf(p.id) < 0 && !p.youth && p.injury === 0 && p.ban === 0;
      }).sort(function (a, b) { return b.overall - a.overall; }).slice(0, 9);
      var mm = M.begin(st, home, away, { neutral: neutral, seed: seed, mentalityH: st.tactics.mentality, benchH: bench });
      UI.match = mm;
      UI.pending = { comp: el.dataset.comp, home: home, away: away, sim: null, match: mm };
    } else {
      UI.match = null;
      var sim = M.simulate(st, home, away, { neutral: neutral, seed: seed, mentalityH: st.tactics.mentality });
      UI.pending = { comp: el.dataset.comp, home: home, away: away, sim: sim };
    }
    UI.go('live');
  };

  UI.mgrPanel = function () {
    var m = UI.match;
    if (!m) return '';
    var rows = m.hXI.map(function (p) {
      if (!p) return '';
      var ps = m.pstats[p.id] || { rating: 6.5 };
      var r = ps.rating || 6.5;
      var cls = r >= 7.4 ? 'good' : r < 6.2 ? 'bad' : '';
      return '<button class="mp-row ' + cls + '" data-act="subpick" data-id="' + p.id + '">' +
        '<span class="mp-pos">' + D.POS_AR[p.pos].slice(0, 4) + '</span>' +
        '<span class="mp-name">' + esc(p.name) + '</span>' +
        '<span class="mp-rate">' + r.toFixed(1) + '</span></button>';
    }).join('');
    var bench = (m.bench.home || []).map(function (p) {
      return '<button class="mp-bench" data-act="subdo" data-id="' + p.id + '">' + esc(p.name) + ' <b>' + p.overall + '</b></button>';
    }).join('');
    return '<div class="mgr-head"><b>إدارة الماتش</b><span class="pill">تبديلات ' + m.subs.home + '/5</span></div>' +
      '<div class="mgr-tactics">' + ['دفاعي', 'متوازن', 'هجومي'].map(function (t) {
        return '<button class="chip' + (m.tactics.home === t ? ' on' : '') + '" data-act="mgtactic" data-t="' + t + '">' + t + '</button>';
      }).join('') + '</div>' +
      '<div class="refrow"><button class="chip" data-act="argue">🗣️ اعترض على الحكم</button><button class="chip" data-act="var">📺 اطلب VAR</button></div>' +
      '<div class="mp-list">' + rows + '</div>' +
      (UI.pendingSub ? '<div class="mgr-sub"><div class="muted small">اختار البديل لـ' + esc(UI.pendingSubName || '') + '</div><div class="chips">' + bench + '</div><button class="mini" data-act="subcancel">إلغاء</button></div>' : '<div class="muted small">اضغط على أي لاعب عشان تبدله (لحد 5 تبديلات).</div>');
  };

  UI.refreshMgr = function () {
    var el = document.getElementById('mgr-panel');
    if (el && UI.match) el.innerHTML = UI.mgrPanel();
  };

  UI.actions.subpick = function (el) {
    var m = UI.match;
    if (!m) return;
    var p = m.hXI.filter(function (x) { return x && x.id === el.dataset.id; })[0];
    UI.pendingSub = el.dataset.id;
    UI.pendingSubName = p ? p.name : '';
    UI.refreshMgr();
  };
  UI.actions.subdo = function (el) {
    var m = UI.match;
    if (!m || !UI.pendingSub) return;
    var r = M.substitute(m, 'home', UI.pendingSub, el.dataset.id);
    UI.toast(r.msg);
    UI.pendingSub = null;
    UI.refreshMgr();
  };
  UI.actions.subcancel = function () { UI.pendingSub = null; UI.refreshMgr(); };
  UI.actions.mgtactic = function (el) {
    var m = UI.match;
    if (!m) return;
    M.setTactic(m, 'home', el.dataset.t);
    UI.st.tactics.mentality = el.dataset.t;
    UI.refreshMgr();
  };
  UI.actions.pause = function () {
    if (!UI.view) return;
    if (UI.view.playing) { UI.view.stop(); document.getElementById('pause-btn').textContent = 'تشغيل'; }
    else { UI.view.start(); document.getElementById('pause-btn').textContent = 'إيقاف'; }
  };
  UI.actions.speed = function (el) {
    if (!UI.view) return;
    UI.view.setSpeed(parseFloat(el.dataset.s));
    Array.prototype.forEach.call(document.querySelectorAll('[data-act="speed"]'), function (b) { b.classList.toggle('on', b === el); });
  };
  UI.actions.skip = function () { if (UI.view) UI.view.skip(); };

  UI.actions.swapin = function (el) {
    var st = UI.st, id = el.dataset.id;
    var p = E.findPlayer(st, id);
    if (!p) return;
    var xi = E.lineupPlayers(st, st.clubId);
    var ids = xi.map(function (x) { return x.id; });
    var grp = D.POS_GROUP[p.pos];
    var worst = -1, wScore = 1e9;
    xi.forEach(function (x, i) {
      if (x.id === id || x.isUser) return;
      if (D.POS_GROUP[x.pos] !== grp) return;
      if (x.overall < wScore) { wScore = x.overall; worst = i; }
    });
    if (worst < 0) {
      xi.forEach(function (x, i) { if (x.id !== id && x.overall < wScore) { wScore = x.overall; worst = i; } });
    }
    if (worst < 0) return UI.toast('مش لاقي حد أخرجه');
    var outP = xi[worst];
    ids[worst] = id;
    st.lineup = ids; st.lineupClub = st.clubId;
    E.save(st);
    UI.toast(esc(p.name) + ' دخل مكان ' + esc(outP.name));
    UI.go('squad');
  };


  /* ---------------- penalty shootout ---------------- */
  UI.shootKicks = function (m) {
    if (m.kicks) return m.kicks;
    var st = UI.st;
    var r = E.rng((st.seed + (st.week + 1) * 977 + m.home.length * 13) >>> 0);
    var kicks = [], h = 0, a = 0, i;
    for (i = 0; i < 5; i++) {
      var hs = r() < 0.74, as = r() < 0.74;
      kicks.push({ side: 'home', scored: hs, n: i + 1 }); if (hs) h++;
      kicks.push({ side: 'away', scored: as, n: i + 1 }); if (as) a++;
    }
    var guard = 0;
    while (h === a && guard < 12) {
      var hs2 = r() < 0.74, as2 = r() < 0.74;
      kicks.push({ side: 'home', scored: hs2, n: 6 + guard }); if (hs2) h++;
      kicks.push({ side: 'away', scored: as2, n: 6 + guard }); if (as2) a++;
      guard++;
    }
    m.kicks = kicks; m.pens = [h, a];
    return kicks;
  };

  UI.screens.shootout = function () {
    var m = UI.pending;
    if (!m) return UI.screens.hub();
    var kicks = UI.shootKicks(m);
    var home = E.club(m.home), away = E.club(m.away);
    function row(side) {
      return kicks.filter(function (k) { return k.side === side; }).map(function (k) {
        return '<span class="kick ' + (k.scored ? 'goal' : 'miss') + '">' + (k.scored ? '⚽' : '❌') + '</span>';
      }).join('');
    }
    return UI.topbar('بينالتيات', false) + '<div class="screen">' +
      '<div class="card so"><div class="so-title">🥅 شوت أوت</div>' +
      '<div class="so-row"><div class="so-team">' + UI.clubBadge(home, 30) + '<span>' + esc(home.short) + '</span></div><div class="kicks">' + row('home') + '</div></div>' +
      '<div class="so-row"><div class="so-team">' + UI.clubBadge(away, 30) + '<span>' + esc(away.short) + '</span></div><div class="kicks">' + row('away') + '</div></div>' +
      '<div class="so-score">' + m.pens[0] + ' - ' + m.pens[1] + '</div>' +
      '<div class="muted small">الضربات بتظهر واحدة ورا التانية زي ما حصلت في الملعب.</div></div>' +
      '<button class="btn big" data-act="finish-match">كمّل</button></div>' + UI.nav('hub');
  };


  UI.actions.argue = function () {
    var m = UI.match;
    if (!m) return;
    var r = M.argue(m, 'home');
    UI.toast(r.msg);
    if (!r.ok) { UI.st.fine = (UI.st.fine || 0) + 5000; if (UI.st.user) UI.st.user.money = Math.max(0, (UI.st.user.money || 0) - 5000); }
    UI.render();
  };
  UI.actions.var = function () {
    var m = UI.match;
    if (!m) return;
    var r = M.varReview(m, 'home');
    UI.toast(r.msg);
    UI.render();
  };

  UI.actions['finish-match'] = function () {
    var st = UI.st, m = UI.pending;
    if (!m) return UI.go('hub');
    var comp = m.comp, sim = m.sim;
    if (!sim && m.match) { sim = M.finish(m.match); m.sim = sim; UI.match = null; }
    if (comp === 'watch') { UI.pending = null; UI.watchMode = false; E.save(st); return UI.go('hub'); }
    if (comp !== 'league' && comp !== 'friendly' && sim && sim.score[0] === sim.score[1] && !m.pens) {
      if (m.match && !m.et) { m.et = 1; M.extend(m.match, 30); m.sim = null; UI.match = m.match; return UI.go('live'); }
      if (!m.shootDone) { m.shootDone = 1; return UI.go('shootout'); }
    }
    if (comp === 'friendly') {
      UI.pending = null;
      E.save(st);
      return UI.go('hub');
    }
    if (comp === 'league') {
      E.applyResult(st, E.leagueOfClub(st.clubId), { home: m.home, away: m.away }, sim);
    } else {
      var tie = S.myCupTie(st, comp);
      if (tie) {
        S.resolveCupTie(st, comp, tie, sim, m.pens);
        S.playCupRound(st, comp);
      }
    }
    S.afterMatch(st, comp, m.home, m.away, sim);
    var status = S.endWeek(st);
    UI.pending = null;
    var bust = null;
    if (st.mode === 'manager' && status !== 'season_end') bust = S.bustUp(st);
    E.save(st);
    if (bust) return UI.go('bustup', { bust: bust });
    if (status === 'season_end') {
      st.lastSeason = E.endSeason(st);
      if (root.NT && st.mode === 'player') { var due = root.NT.due(st); if (due) st.lastSeason.tournament = root.NT.runTournament(st, due); }
      E.save(st);
      return UI.go('seasonend');
    }
    UI.go('hub');
    setTimeout(function () { UI.toast('الأسبوع خلص. شوف السوشيال والأخبار'); }, 300);
  };

  /* ---------------- boot ---------------- */
  UI.boot = function () {
    document.addEventListener('input', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-vol]') : null;
      if (!el || !UI.st) return;
      UI.st.settings = UI.st.settings || {};
      UI.st.settings[el.dataset.vol] = (parseFloat(el.value) || 0) / 100;
      if (root.Sound) root.Sound.applySettings(UI.st);
    });
    document.addEventListener('change', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-vol]') : null;
      if (!el || !UI.st) return;
      E.save(UI.st);
    });
    document.addEventListener('pointerdown', function once() {
      try { if (root.Sound) { root.Sound.init(); root.Sound.applySettings(UI.st); } } catch (e) {}
      document.removeEventListener('pointerdown', once);
    }, { passive: true });
    var bootEl = document.getElementById('boot');
    if (bootEl) { setTimeout(function () { bootEl.classList.add('hide'); setTimeout(function () { if (root.__bootStop) root.__bootStop(); if (bootEl.parentNode) bootEl.parentNode.removeChild(bootEl); }, 420); }, 500); }
    document.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!el) return;
      var act = el.dataset.act;
      if (act === 'name') return;
      try { if (root.Sound) { root.Sound.init(); if (act === 'speed' || act === 'pause') { } else root.Sound.tap(); } } catch (e) {}
      var fn = UI.actions[act];
      if (fn) { e.preventDefault(); fn(el, e); }
    });
    document.addEventListener('input', function (e) {
      if (e.target.id === 'name-input') UI._draft.name = e.target.value;
    });
    UI.render();
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', UI.boot);
  }
})(typeof window !== 'undefined' ? window : globalThis);
/* حكاية كورة - ui2.js
   Table, cups, transfers, training, social, stadium, profile, bot, season end. */
(function (root) {
  'use strict';
  var D = root.DATA, E = root.Engine, M = root.Match, S = root.Season;
  var UI = root.UI;
  var esc = UI.esc;

  /* ---------------- cup ---------------- */
  UI.screens.cup = function () {
    var st = UI.st;
    var reg = st.country;
    function comp(key) {
      var c = key === 'europe' ? st.europe : (key === 'cwc' ? st.cwc : st.cups[key]);
      if (!c) return '';
      var h = '<div class="card"><h3 class="h3">' + esc(c.name) + (c.winner ? ' · البطل: ' + esc(E.club(c.winner).short) : '') + '</h3>';
      var iAmAlive = (c.alive || []).indexOf(st.clubId) >= 0;
      if (!iAmAlive && !c.winner && c.alive && c.alive.length > 1) {
        h += '<div class="muted small" style="color:#f08a8a">خرجت من البطولة — بس تقدر تتابع باقي الأدوار والنتايج كلها هنا.</div>';
      }
      if (c.winner) {
        h += '<div class="muted small" style="color:#ffd75e">🏆 البطل: ' + esc(E.club(c.winner).name) + (c.winner === st.clubId ? ' — ناديك!' : '') + '</div>';
      }
      if (c.ties) {
        h += '<div class="muted small">' + c.roundNames[c.round] + '</div>';
        c.ties.forEach(function (t) {
          h += '<div class="res-row"><span>' + esc(E.club(t.home).short) + '</span><b>' + (t.played ? t.score[0] + '-' + t.score[1] + (t.pens ? ' (' + t.pens[0] + '-' + t.pens[1] + ')' : '') : '×') + '</b><span>' + esc(E.club(t.away).short) + '</span></div>';
        });
      }
      c.rounds.forEach(function (rd) {
        h += '<div class="muted small roundname">' + esc(rd.name) + '</div>';
        rd.ties.forEach(function (t) {
          h += '<div class="res-row"><span>' + esc(E.club(t.home).short) + '</span><b>' + t.score[0] + '-' + t.score[1] + '</b><span>' + esc(E.club(t.away).short) + '</span></div>';
        });
      });
      h += '</div>';
      return h;
    }
    return UI.topbar('الكؤوس', true) + '<div class="screen">' + comp(reg) + comp('europe') + comp('cwc') + '</div>' + UI.nav('table');
  };

  /* ---------------- transfers ---------------- */
  UI.screens.transfers = function () {
    var st = UI.st;
    var wi = S.windowInfo(st);
    var html = UI.topbar('الانتقالات', true) + '<div class="screen">' +
      '<div class="card' + (wi.open ? ' wopen' : '') + '"><div class="row between"><b>' + (wi.open ? '🟢 ' + wi.name + ' مفتوح' : '🔴 ' + wi.name + ' مقفول') + '</b>' +
      '<span class="pill">' + (wi.open ? 'باقي ' + wi.left + ' أسبوع' : 'بيفتح بعد ' + wi.in + ' أسبوع') + '</span></div>' +
      '<div class="muted small" style="margin-top:6px">' + (wi.open ? 'تقدر تتعاقد أو تبيع دلوقتي.' : 'التعاقدات مقفولة لحد ما السوق يفتح.') + '</div></div>';
    if (st.mode === 'manager') {
      html += '<div class="card"><div class="row between"><b>الميزانية</b><b class="gold">' + E.fmtMoney(st.finances.balance) + '</b></div></div>';
      var market = S.marketList(st, 24);
      html += '<div class="card nopad"><h3 class="h3 pad">السوق</h3><div class="list">';
      market.forEach(function (p) {
        var price = Math.round(p.value * 1.25);
        html += '<div class="prow"><div class="pos ' + D.POS_GROUP[p.pos] + '">' + D.POS_AR[p.pos].slice(0, 4) + '</div>' +
          '<div class="pinfo"><b>' + esc(p.name) + '</b><small>' + esc(E.club(p.clubId).short) + ' · ' + p.age + ' سنة · ' + E.fmtMoney(price) + '</small></div>' +
          '<div class="povr">' + p.overall + '</div>' +
          '<button class="mini" data-act="buy" data-id="' + p.id + '">تعاقد</button></div>';
      });
      html += '</div></div>';
    } else {
      var u = st.user;
      html += '<div class="card"><h3 class="h3">عروض ليك</h3>';
      if (!st.offers.length) html += '<div class="muted">مفيش عروض حالياً. العب كويس والكشافة هييجوا.</div>';
      st.offers.forEach(function (o) {
        var c = E.club(o.clubId);
        html += '<div class="offer"><div class="row between"><b>' + esc(c.name) + '</b><span class="pill">قوة ' + c.rep + '</span></div>' +
          '<div class="muted small">عرض ' + E.fmtMoney(o.fee) + ' · راتب ' + E.fmtMoney(o.wage) + '</div>' +
          '<div class="row gap"><button class="btn small" data-act="accept-offer" data-id="' + o.id + '">اقبل</button>' +
          '<button class="btn ghost small" data-act="decline-offer" data-id="' + o.id + '">ارفض</button></div></div>';
      });
      html += '</div>';
      html += '<div class="card"><h3 class="h3">مستقبلك</h3>' +
        (u.transferListed ? '<div class="muted small">أنت على قائمة الانتقالات.</div>' : '<div class="muted small">لو مش مرتاح، اطلب الرحيل. النادي ممكن يوافق أو يرفض.</div>') +
        '<div class="row gap"><button class="btn small" data-act="request-transfer">اطلب الرحيل</button>' +
        '<button class="btn ghost small" data-act="agent-move">خلّي الوكيل يتحرك</button></div></div>';
      html += '<div class="card"><h3 class="h3">الكشافة</h3>';
      if (!st.scouts.length) html += '<div class="muted">لسه محدش بيتفرج عليك.</div>';
      st.scouts.slice(0, 8).forEach(function (s) {
        html += '<div class="scout-row"><span>' + esc(E.club(s.clubId).name) + '</span><small class="muted">أسبوع ' + (s.week + 1) + '</small></div>';
      });
      html += '</div>';
    }
    html += '</div>' + UI.nav('hub');
    return html;
  };

  /* ---------------- training ---------------- */
  UI.screens.training = function () {
    var st = UI.st;
    var squad = st.squads[st.clubId].slice().sort(function (a, b) { return b.overall - a.overall; });
    var used = st.trainingUsed || 0;
    var html = UI.topbar('التدريب', true) + '<div class="screen">' +
      '<div class="card"><div class="row between"><b>حصص الأسبوع</b><b>' + (3 - used) + ' / 3</b></div>' +
      '<div class="muted small">الجيم مستوى ' + st.stadium.gym + ' — كل ما تطوره التطور يبقى أسرع</div></div>' +
      '<div class="list">';
    squad.slice(0, 16).forEach(function (p) {
      html += '<div class="prow"><div class="pos ' + D.POS_GROUP[p.pos] + '">' + D.POS_AR[p.pos].slice(0, 4) + '</div>' +
        '<div class="pinfo"><b>' + esc(p.name) + '</b><small>OVR ' + p.overall + ' · إمكانية ' + (p.isUser || p.age <= 21 ? '؟' : p.potential) + '</small></div>' +
        '<button class="mini" data-act="trainsession" data-id="' + p.id + '"' + (used >= 3 ? ' disabled' : '') + '>درّب</button></div>';
    });
    html += '</div></div>' + UI.nav('hub');
    return html;
  };

  /* ---------------- social ---------------- */
  UI.screens.social = function () {
    var st = UI.st;
    var u = st.user;
    var html = UI.topbar('السوشيال', true) + '<div class="screen">' +
      '<div class="card row between"><div><b>' + (u ? E.fmtMoney(u.followers) : '—') + '</b><div class="muted small">متابع</div></div>' +
      '<div><b>' + st.feed.length + '</b><div class="muted small">بوستات</div></div>' +
      '<div><b>' + st.news.length + '</b><div class="muted small">أخبار</div></div></div>';
    var rv = u ? S.rivalOf(st) : null;
    if (rv) {
      var lead = rv.goals > (u.seasonGoals || 0);
      html += '<div class="card rivalcard"><div class="row between"><b>⚔️ منافسك: ' + esc(rv.name) + '</b><span class="pill">' + (lead ? 'متقدم عليك' : 'أنت متقدم') + '</span></div>' +
        '<div class="row between" style="margin-top:8px"><span>أهدافه ' + rv.goals + '</span><span>أهدافك ' + (u.seasonGoals || 0) + '</span></div>' +
        (rv.lines.length ? '<div class="muted small" style="margin-top:6px">"' + esc(rv.lines[0]) + '"</div>' : '<div class="muted small" style="margin-top:6px">لسه مفيش كلام منه. بيتفرج على مكانك.</div>') +
        '</div>';
    }
    st.feed.slice(0, 20).forEach(function (post) {
      html += '<div class="card post"><div class="post-head"><b>' + esc(post.author) + '</b><small class="muted">' + esc(post.handle) + '</small></div>' +
        '<div class="post-text">' + esc(post.text) + '</div>' +
        '<div class="post-foot">❤ ' + post.likes + ' · 💬 ' + post.comments.length + '</div>';
      if (post.comments.length) {
        html += '<div class="comments">' + post.comments.slice(0, 4).map(function (c) {
          return '<div class="comment"><b>' + esc(c.user) + '</b> ' + esc(c.text) + '</div>';
        }).join('') + '</div>';
      }
      html += '</div>';
    });
    html += '</div>' + UI.nav('social');
    return html;
  };


  /* ---------------- calendar ---------------- */
  function calDate(st, w) {
    try { return E.dateOfWeek(st, w); } catch (e) { return { day: '', d: '', m: '', full: '' }; }
  }
  function calLeague(st, lid) {
    return (st && st.leagues) ? st.leagues[lid] : null;
  }
  function calMyFixture(st, lid, w) {
    var lg = calLeague(st, lid);
    if (!lg || !lg.fixtures || !lg.fixtures[w]) return null;
    var round = lg.fixtures[w];
    for (var i = 0; i < round.length; i++) {
      if (round[i].home === st.clubId || round[i].away === st.clubId) return round[i];
    }
    return null;
  }
  function calMyResult(st, lid, w) {
    var lg = calLeague(st, lid);
    if (!lg || !lg.results) return null;
    for (var i = lg.results.length - 1; i >= 0; i--) {
      var r = lg.results[i];
      if (r.week !== w) continue;
      if (r.home !== st.clubId && r.away !== st.clubId) continue;
      return r;
    }
    return null;
  }
  function calCupWeek(st, key, w) {
    try {
      var weeks = key === 'europe' ? S.EUR_WEEKS : key === 'cwc' ? S.CWC_WEEKS : (S.CUP_WEEKS[st.country] || []);
      return weeks.indexOf(w) >= 0;
    } catch (e) { return false; }
  }
  function calCupName(key) {
    return key === 'europe' ? 'أوروبا' : key === 'cwc' ? 'كأس العالم للأندية' : 'كأس';
  }
  function calResultPill(res, st) {
    if (!res) return '';
    var mine = res.home === st.clubId ? res.score[0] : res.score[1];
    var theirs = res.home === st.clubId ? res.score[1] : res.score[0];
    var cls = mine > theirs ? 'cw' : mine < theirs ? 'cl' : 'cd';
    var letter = mine > theirs ? 'ف' : mine < theirs ? 'خ' : 'ت';
    return '<span class="calres ' + cls + '">' + letter + ' ' + mine + '-' + theirs + '</span>';
  }

  UI.screens.calendar = function () {
    var st = UI.st;
    var lid = S.leagueId(st);
    var lg = calLeague(st, lid);
    var total = (lg && lg.fixtures && lg.fixtures.length) ? lg.fixtures.length : 0;
    var leagueName = '';
    try { leagueName = E.leagueInfo(lid).name; } catch (e) { leagueName = ''; }
    var myClub = E.club(st.clubId);
    var now = calDate(st, st.week);

    // next match (league or cup) from the current week on
    var next = null;
    for (var w = st.week; w < st.week + 8 && !next; w++) {
      var fx = calMyFixture(st, lid, w);
      if (fx) next = { week: w, home: fx.home, away: fx.away, comp: 'league' };
      else {
        ['europe', 'cwc', st.country].some(function (key) {
          if (!calCupWeek(st, key, w)) return false;
          var tie = null;
          try { tie = S.myCupTie(st, key); } catch (e) { tie = null; }
          if (tie && tie.home && tie.away) { next = { week: w, home: tie.home, away: tie.away, comp: key }; return true; }
          return false;
        });
      }
    }

    var html = UI.topbar('التقويم', true) + '<div class="screen">' +
      '<div class="card calc-head"><div class="row between"><b>📅 ' + esc(now.full) + '</b><span class="pill">أسبوع ' + (st.week + 1) + (total ? ' من ' + total : '') + '</span></div>' +
      '<div class="muted small" style="margin-top:6px">' + esc(leagueName) + ' · ' + esc(myClub ? myClub.name : '') + '</div></div>';

    if (next) {
      var oppId = next.home === st.clubId ? next.away : next.home;
      var opp = E.club(oppId);
      var nd = calDate(st, next.week);
      var isHome = next.home === st.clubId;
      html += '<div class="card calc-next">' +
        '<div class="row between"><span class="h3" style="margin:0">الماتش الجاي</span><span class="pill">' + (next.comp === 'league' ? 'الدوري' : calCupName(next.comp)) + '</span></div>' +
        '<div class="calc-nextrow">' + UI.clubBadge(opp, 40) +
        '<div class="calc-nextinfo"><b>' + (isHome ? 'ضد ' : 'برّه ضد ') + esc(opp ? opp.short : '') + '</b>' +
        '<small class="muted">' + esc(nd.day) + ' ' + nd.d + ' ' + esc(nd.m) + ' · ' + (next.week === st.week ? 'الأسبوع ده' : 'بعد ' + (next.week - st.week) + ' أسبوع') + '</small></div>' +
        '<div class="calc-vs">' + (isHome ? 'أرضك' : 'خارج') + '</div></div></div>';
    } else {
      html += '<div class="card"><div class="muted small">مفيش ماتشات جاية في التقويم.</div></div>';
    }

    if (!lg || !lg.fixtures || !lg.fixtures.length) {
      html += '<div class="card"><h3 class="h3">التقويم فاضي</h3>' +
        '<div class="muted small">بيانات جدول الموسم مش موجودة في الحفظة. اضغط إصلاح وهيتولّد جدول جديد.</div>' +
        '<button class="btn" data-act="calfix">إصلاح التقويم</button></div>';
    } else {
      html += '<div class="card nopad"><div class="calhead"><b>جدول الموسم</b><small class="muted">' + total + ' أسبوع</small></div><div class="list">';
      for (var ww = 0; ww < total; ww++) {
        var d = calDate(st, ww);
        var mine = calMyFixture(st, lid, ww);
        var res = calMyResult(st, lid, ww);
        var cups = [];
        ['europe', 'cwc', st.country].forEach(function (k) { if (calCupWeek(st, k, ww)) cups.push(calCupName(k)); });
        var oppName = mine ? E.club(mine.home === st.clubId ? mine.away : mine.home) : null;
        var cls = ww === st.week ? ' now' : (ww < st.week ? ' past' : '');
        html += '<div class="calrow' + cls + '">' +
          '<div class="caldate"><b>' + esc(d.day) + '</b><small>' + d.d + ' ' + esc(d.m) + '</small></div>' +
          '<div class="calinfo">' +
          (mine ? '<b>' + (mine.home === st.clubId ? 'ضد ' : 'برّه ضد ') + esc(oppName ? oppName.short : '') + '</b>' : '<span class="muted">مفيش ماتش دوري</span>') +
          (cups.length ? '<small class="muted"> · ' + esc(cups.join(' · ')) + '</small>' : '') +
          (ww === st.week ? '<small class="calnow"> · الأسبوع الحالي</small>' : '') +
          '</div>' +
          (res ? calResultPill(res, st) : '') +
          '</div>';
      }
      html += '</div></div>';
    }

    // recent results
    var recent = (lg && lg.results ? lg.results : []).filter(function (r) {
      return r.home === st.clubId || r.away === st.clubId;
    }).slice(-6).reverse();
    if (recent.length) {
      html += '<div class="card"><h3 class="h3">آخر النتايج</h3>' + recent.map(function (r) {
        var oppId = r.home === st.clubId ? r.away : r.home;
        var opp = E.club(oppId);
        var dd = calDate(st, r.week);
        return '<div class="calrow flat"><div class="caldate"><b>أسبوع ' + (r.week + 1) + '</b><small>' + dd.d + ' ' + esc(dd.m) + '</small></div>' +
          '<div class="calinfo">' + (r.home === st.clubId ? 'ضد ' : 'برّه ضد ') + esc(opp ? opp.short : '') + '</div>' + calResultPill(r, st) + '</div>';
      }).join('') + '</div>';
    }

    html += '</div>' + UI.nav('hub');
    return html;
  };
  UI.actions.calendar = function () { UI.go('calendar'); };
  UI.actions.calfix = function () {
    var st = UI.st;
    try {
      var lid = S.leagueId(st);
      var club = E.club(st.clubId);
      st.leagues = st.leagues || {};
      if (!st.leagues[lid] || !st.leagues[lid].fixtures || !st.leagues[lid].fixtures.length) {
        var teams = E.clubsIn(club.country + club.tier);
        var r = E.rng((st.seed || 1) + (st.season || 1) * 77 + 11);
        st.leagues[lid] = {
          id: lid, name: E.leagueInfo(lid) ? E.leagueInfo(lid).name : lid, country: club.country, tier: club.tier,
          teams: teams.map(function (c) { return c.id; }), fixtures: E.roundRobin(teams, r),
          table: E.emptyTable(teams), results: []
        };
      }
      E.save(st);
      UI.toast('اتصلح التقويم');
      UI.render();
    } catch (e) {
      UI.toast('الإصلاح مش نافع — جرّب لعبة جديدة');
    }
  };

  /* ---------------- leaderboards ---------------- */
  UI.screens.stats = function () {
    var st = UI.st;
    var lid = S.leagueId(st);
    var clubsIn = E.clubsIn(st.country, E.club(st.clubId).tier).map(function (c) { return c.id; });
    var all = [];
    clubsIn.forEach(function (cid) { (st.squads[cid] || []).forEach(function (p) { all.push(p); }); });
    var scorers = all.slice().sort(function (a, b) { return b.seasonGoals - a.seasonGoals; }).slice(0, 10);
    var assists = all.slice().sort(function (a, b) { return b.seasonAssists - a.seasonAssists; }).slice(0, 10);
    function row(p, val) {
      return '<div class="lbrow"><div class="lbinfo"><b>' + esc(p.name) + '</b><small>' + esc(E.club(p.clubId).short) + '</small></div><b class="lbval">' + val + '</b></div>';
    }
    var html = UI.topbar('الإحصائيات', true) + '<div class="screen">' +
      '<div class="card"><h3 class="h3">هدافين ' + esc(E.leagueInfo(lid).name) + '</h3>' +
      (scorers.length && scorers[0].seasonGoals ? scorers.map(function (p) { return row(p, p.seasonGoals); }).join('') : '<div class="muted small">لسه مفيش أهداف.</div>') + '</div>' +
      '<div class="card"><h3 class="h3">أصحاب التمريرات الحاسمة</h3>' +
      (assists.length && assists[0].seasonAssists ? assists.map(function (p) { return row(p, p.seasonAssists); }).join('') : '<div class="muted small">لسه مفيش صناعة.</div>') + '</div>' +
      '</div>' + UI.nav('table');
    return html;
  };
  UI.actions.stats = function () { UI.go('stats'); };

  /* ---------------- stadium ---------------- */
  UI.screens.stadium = function () {
    var _st = UI.st;
    var _b = _st.mode === 'manager' ? S.boardReview(_st) : null;
    if (_b) { UI._boardHtml = '<div class="card boardcard"><div class="row between"><b>🎯 هدف مجلس الإدارة</b><span class="pill">' + (_b.ok ? 'مرتاحين' : 'غاضبين') + '</span></div>' +
      '<div class="row between" style="margin-top:8px"><span>مركزك ' + _b.rank + '</span><span>المطلوب ' + _b.target + ' أو أحسن</span></div>' +
      '<div class="trustbar" style="margin-top:6px"><div style="width:' + Math.max(4, Math.min(100, Math.round(100 * _b.target / Math.max(1, _b.rank)))) + '%"></div></div>' +
      '<div class="muted small" style="margin-top:4px">ثقة المجلس: ' + _b.mood + '% · ' + (_b.ok ? 'الهدف في المتناول' : 'محتاج تتحسن') + '</div>' +
      '<div class="muted small" style="margin-top:6px">' + (_b.ok ? 'النتايج ماشية زي ما المجلس عايز. كمّل كده.' : 'لو الموسم خلص وأنت برّه المركز ' + _b.target + '، المجلس ممكن يقرر يشيلك.') + '</div></div>'; }

    var st = UI.st;
    var keys = Object.keys(S.stadiumLabel);
    var html = UI.topbar('الاستاد', true) + '<div class="screen">' +
      '<div class="card"><div class="row between"><b>ميزانية الانتقالات</b><b class="gold">' + E.fmtMoney(st.finances.balance) + '</b></div>' +
      (st.finances.lastWeek ? '<div class="muted small">آخر أسبوع: دخل ' + E.fmtMoney(st.finances.lastWeek.gate + st.finances.lastWeek.shop) + ' · رواتب ' + E.fmtMoney(st.finances.lastWeek.wages) + ' · صافي ' + E.fmtMoney(st.finances.lastWeek.net) + '</div>' : '') +
      '</div>' +
      '<div class="card nopad"><canvas id="stadium-canvas" class="stadium-canvas"></canvas>' +
      '<div class="muted small" style="padding:8px 12px">الملعب بيتغير مع كل تطوير: المدرجات بتكبر، الكشافات بتشتغل، والجمهور بيزيد.</div></div>' +
      (UI._boardHtml || '');
    UI._boardHtml = null;
    keys.forEach(function (k) {
      var lv = st.stadium[k] || 1;
      var cost = S.upgradeCost(st, k);
      html += '<div class="card"><div class="row between"><b>' + S.stadiumLabel[k].name + '</b><span class="pill">مستوى ' + lv + '</span></div>' +
        '<div class="muted small">' + S.stadiumLabel[k].effect + '</div>' +
        '<div class="bar"><div style="width:' + Math.min(100, lv * 12) + '%"></div></div>' +
        '<button class="btn small" data-act="upgrade" data-k="' + k + '">تطوير · ' + E.fmtMoney(cost) + '</button></div>';
    });
    html += '</div>' + UI.nav('hub');
    return html;
  };

  /* ---------------- more ---------------- */
  UI.screens.more = function () {
    var st = UI.st;
    var items = [['calendar', 'التقويم', 'كل أسابيع الموسم ونتايجها'], ['cup', 'الكؤوس', 'كأس مصر وكأس الأبطال'], ['nt', 'المنتخب', 'الاستدعاءات والبطولات'], ['life', 'حياتي', 'فلوس وعربيات وبيت'], ['news', 'الأخبار', 'آخر أخبارك وناديك'], ['profile', 'ملفي', 'الأرقام والجوائز'], ['bot', 'ضد البوت', 'ماتش ودي'], ['transfers', 'الانتقالات', 'السوق والعروض'], ['stadium', 'الاستاد', 'المنشآت']];
    var html = UI.topbar('المزيد', true) + '<div class="screen">' +
      '<div class="tiles">' + items.map(function (t) {
        return '<button class="tile" data-act="go" data-screen="' + t[0] + '"><b>' + t[1] + '</b><small>' + t[2] + '</small></button>';
      }).join('') + '</div>' +
      '<div class="card"><h3 class="h3">الحفظ</h3>' +
      '<div class="muted small">اللعبة بتحفظ نفسها بعد كل ماتش. تقدر تحفظ يدوياً كمان.</div>' +
      '<button class="btn" data-act="save">حفظ</button>' +
      '<button class="btn ghost" data-act="reset">مسح اللعبة والبدء من جديد</button></div>' +
      '</div>' + UI.nav('more');
    return html;
  };

  UI.screens.news = function () {
    var st = UI.st;
    return UI.topbar('الأخبار', true) + '<div class="screen"><div class="card">' +
      (st.news.length ? st.news.map(function (n) {
        return '<div class="news-row"><span class="dot"></span><div><div>' + esc(n.text) + '</div><small class="muted">أسبوع ' + (n.week + 1) + '</small></div></div>';
      }).join('') : '<div class="muted">مفيش أخبار لسه.</div>') +
      '</div></div>' + UI.nav('more');
  };

  /* ---------------- profile ---------------- */
  UI.screens.life = function () {
    var st = UI.st, u = st.user;
    if (!u) return UI.topbar('حياتي', true) + '<div class="screen"><div class="card"><div class="muted">حياة اللاعب في مسيرة اللاعب بس.</div></div></div>' + UI.nav('more');
    var owned = u.assets || [];
    var html = UI.topbar('حياتي', true) + '<div class="screen">' +
      '<div class="card"><div class="row between"><div><b class="big-name">' + E.fmtMoney(u.money || 0) + '</b><div class="muted small">فلوسك</div></div>' +
      '<div style="text-align:left"><b>' + E.fmtMoney(u.wage) + '</b><div class="muted small">راتبك</div></div></div>' +
      '<div class="muted small" style="margin-top:8px">الراتب بيتقبض كل أسبوع، وفيه مكافآت على الأهداف والفوز ورجل الماتش.</div></div>' +
      '<div class="card"><h3 class="h3">حاجات تمتلكها</h3>' +
      (owned.length ? owned.map(function (id) {
        var a = S.ASSETS.filter(function (x) { return x.id === id; })[0];
        return a ? '<div class="ach">✅ ' + esc(a.name) + '</div>' : '';
      }).join('') : '<div class="muted small">لسه مفيش حاجة. ابدأ بشقة.</div>') + '</div>' +
      '<div class="card"><h3 class="h3">اعمل فلوسك إيه</h3>' +
      S.ASSETS.map(function (a) {
        var has = owned.indexOf(a.id) >= 0;
        return '<div class="offer"><div class="row between"><b>' + esc(a.name) + '</b><span class="pill">' + E.fmtMoney(a.price) + '</span></div>' +
          '<div class="muted small">' + esc(a.text) + '</div>' +
          (has ? '<div class="muted small">تملكها بالفعل</div>' : '<button class="btn small" data-act="buyasset" data-id="' + a.id + '">اشتري</button>') + '</div>';
      }).join('') + '</div></div>' + UI.nav('more');
    return html;
  };

  UI.actions.buyasset = function (el) {
    var r = S.buyAsset(UI.st, el.dataset.id);
    UI.toast(r.msg);
    if (r.ok) { E.save(UI.st); UI.render(); }
  };

  UI.screens.bustup = function () {
    var b = UI.params.bust || {};
    return UI.topbar('غرفة الملابس', false) + '<div class="screen">' +
      '<div class="card"><h3 class="h3">مشادة</h3>' +
      '<div class="post-text">' + esc(b.player || '') + ': «' + esc(b.line || '') + '»</div>' +
      '<div class="muted small" style="margin-top:8px">إزاي هتتعامل؟</div>' +
      '<div class="row gap"><button class="btn small" data-act="bust" data-choice="support">ادعمه</button>' +
      '<button class="btn ghost small" data-act="bust" data-choice="discipline">عاقبه</button>' +
      '<button class="btn ghost small" data-act="bust" data-choice="talk">اتكلم معاه</button></div></div>' +
      '</div>' + UI.nav('hub');
  };

  UI.actions.bust = function (el) {
    var b = UI.params.bust;
    if (!b) return UI.go('hub');
    var r = S.resolveBustUp(UI.st, b.playerId, el.dataset.choice);
    UI.toast(r.msg);
    E.save(UI.st);
    UI.go('hub');
  };

  UI.screens.profile = function () {
    var st = UI.st, u = st.user;
    var html = UI.topbar('ملفي', true) + '<div class="screen">';
    if (u) {
      html += '<div class="card"><div class="row between"><div><b class="big-name">' + esc(u.name) + '</b>' +
        '<div class="muted small">' + D.POS_AR[u.pos] + ' · ' + u.age + ' سنة · ' + esc(E.club(u.clubId).name) + '</div></div>' +
        '<div class="ovr big"><b>' + u.overall + '</b><small>OVR</small></div></div>' +
        '<div class="meta-grid">' +
        '<div><small>مباريات</small><b>' + u.apps + '</b></div>' +
        '<div><small>أهداف</small><b>' + u.goals + '</b></div>' +
        '<div><small>صناعة</small><b>' + u.assists + '</b></div>' +
        '<div><small>رجل ماتش</small><b>' + u.motm + '</b></div>' +
        '<div><small>متابعين</small><b>' + E.fmtMoney(u.followers) + '</b></div>' +
        '<div><small>سمعة</small><b>' + Math.round(u.reputation) + '</b></div>' +
        '<div><small>راتب</small><b>' + E.fmtMoney(u.wage) + '</b></div>' +
        '<div><small>عقد</small><b>' + u.contract + ' سنة</b></div>' +
        '</div></div>';
      var op = u.opinion || { love: 50, hate: 50 };
      html += '<div class="card"><h3 class="h3">رأي الجمهور فيك</h3>' +
        '<div class="opbar"><div class="oplove" style="width:' + op.love + '%"></div><div class="ophate" style="width:' + op.hate + '%"></div></div>' +
        '<div class="row between" style="margin-top:6px"><span class="small" style="color:#6ee7a0">محبين ' + op.love + '%</span><span class="small" style="color:#f08a8a">كارهين ' + op.hate + '%</span></div>' +
        '<div class="muted small" style="margin-top:6px">' + (op.love >= 70 ? 'الجمهور بيحبك جداً. لو مشيت النادي هيغضب.' : op.love >= 45 ? 'الناس منقسمة عليك، محتاج ماتشات كبيرة.' : 'الجمهور مش مقتنع بيك. لازم ترد في الملعب.') + '</div></div>' +
        '<div class="card"><h3 class="h3">الإنجازات</h3>' + (u.trophies.length ? u.trophies.map(function (t) { return '<div class="ach">🏆 ' + esc(t) + '</div>'; }).join('') : '<div class="muted">لسه مفيش بطولات.</div>') + '</div>';
    } else {
      html += '<div class="card"><h3 class="h3">سجل المدرب</h3><div class="meta-grid">' +
        '<div><small>موسم</small><b>' + st.season + '</b></div>' +
        '<div><small>فوز</small><b>' + st.seasonStats.wins + '</b></div>' +
        '<div><small>تعادل</small><b>' + st.seasonStats.draws + '</b></div>' +
        '<div><small>خسارة</small><b>' + st.seasonStats.losses + '</b></div></div></div>';
    }
    st.settings = st.settings || {};
    var muted = !!st.settings.muted;
    var sfx = typeof st.settings.sfx === 'number' ? st.settings.sfx : 0.7;
    var crowdV = typeof st.settings.crowd === 'number' ? st.settings.crowd : 0.5;
    html += '<div class="card"><h3 class="h3">الصوت</h3>' +
      '<div class="row between"><span>الأصوات</span><button class="chip' + (muted ? '' : ' on') + '" data-act="sound-toggle">' + (muted ? 'مقفول 🔇' : 'شغال 🔊') + '</button></div>' +
      '<div class="volrow"><span>المؤثرات</span><input type="range" min="0" max="100" value="' + Math.round(sfx * 100) + '" data-vol="sfx"></div>' +
      '<div class="volrow"><span>الجمهور</span><input type="range" min="0" max="100" value="' + Math.round(crowdV * 100) + '" data-vol="crowd"></div>' +
      '<div class="muted small" style="margin-top:6px">كل الأصوات بتتولد جوه اللعبة، مفيش ملفات صوت بتتحمل.</div></div>';
    var v3 = !!(st.settings && st.settings.view3d);
    html += '<div class="card"><h3 class="h3">شكل الماتش</h3><div class="chips">' +
      '<button class="chip' + (!v3 ? ' on' : '') + '" data-act="view2d">2D (الرسم المسطح)</button>' +
      '<button class="chip' + (v3 ? ' on' : '') + '" data-act="view3d">3D (محرك حقيقي)</button></div>' +
      '<div class="muted small" style="margin-top:6px">الـ3D محرك حقيقي: ملعب مجسم ومرمى بشبكة، واللاعبين مجسمات بأطراف بتتحرك وهم بيجرون، والكاميرا بتتابع الكورة. لو الجهاز مش قادر يشغّله اللعبة بترجع لـ2D لوحدها.</div></div>' +
      '<button class="btn" data-act="ach">🏆 الإنجازات والمكافآت</button>';
    html += '<div class="card"><h3 class="h3">سجل الانتقالات</h3>' +
      (st.transfers.length ? st.transfers.slice(0, 10).map(function (t) {
        return '<div class="res-row"><span>' + esc(t.player) + '</span><b>' + E.fmtMoney(t.fee) + '</b><span>' + esc(E.club(t.to).short) + '</span></div>';
      }).join('') : '<div class="muted">مفيش انتقالات.</div>') + '</div>';
    html += '</div>' + UI.nav('hub');
    return html;
  };

  /* ---------------- bot ---------------- */
  UI.screens.bot = function () {
    var st = UI.st;
    var others = D.CLUBS.filter(function (c) { return c.id !== st.clubId; });
    var html = UI.topbar('ضد البوت', true) + '<div class="screen">' +
      '<div class="card"><div class="muted small">اختار فريق وتقدر تلعب ماتش ودي بأي مستوى. النتيجة مش بتأثر على الدوري.</div></div>' +
      '<div class="club-grid">' + others.slice(0, 18).map(function (c) {
        return '<button class="club-opt" data-act="botmatch" data-club="' + c.id + '">' + UI.clubBadge(c, 26) + '<span>' + esc(c.short) + '</span><small>' + c.rep + '</small></button>';
      }).join('') + '</div></div>' + UI.nav('hub');
    return html;
  };

  /* ---------------- season end ---------------- */
  UI.screens.trophy = function () {
    var t = UI.params.trophy || {};
    return '<div class="trophy-screen">' +
      '<div class="confetti">' + Array.apply(null, Array(18)).map(function (_, i) {
        return '<span style="left:' + (i * 5.5) + '%;animation-delay:' + (i * 0.12) + 's"></span>';
      }).join('') + '</div>' +
      '<div class="trophy-cup">🏆</div>' +
      '<h1 class="h1">' + esc(t.title || 'بطل!') + '</h1>' +
      '<div class="muted">' + esc(t.sub || '') + '</div>' +
      '<button class="btn big" data-act="trophy-done">كمّل</button>' +
      '</div>';
  };

  UI.actions['trophy-done'] = function () { UI.go('seasonend'); };



  /* ---------------- cutscenes ---------------- */
  UI.screens.cutscene = function () {
    var st = UI.st, c = UI.params.cut || {};
    var club = E.club(c.clubId || st.clubId);
    var num = (st.user && st.user.shirt) || 10;
    var title = c.kind === 'transfer' ? 'انتقال جديد' : (c.kind === 'contract' ? 'توقيع عقد' : 'جايزة');
    var lines = [];
    if (c.kind === 'transfer') {
      lines.push('انتقلت رسمياً إلى <b>' + esc(club.name) + '</b>');
      if (c.fee) lines.push('قيمة الصفقة: <b>' + E.fmtMoney(c.fee) + '</b>');
      if (c.wage) lines.push('راتبك الجديد: <b>' + E.fmtMoney(c.wage) + '</b> في الأسبوع');
    } else if (c.kind === 'contract') {
      lines.push('وقّعت عقدك مع <b>' + esc(club.name) + '</b>');
      if (c.years) lines.push('مدة العقد: <b>' + c.years + ' سنوات</b>');
      if (c.wage) lines.push('الراتب: <b>' + E.fmtMoney(c.wage) + '</b> في الأسبوع');
      if (c.player) lines.push('اللاعب: <b>' + esc(c.player) + '</b>');
    } else {
      lines.push('<b>' + esc(c.award || 'جايزة') + '</b>');
      if (c.who) lines.push('الفايز: <b>' + esc(c.who) + '</b>');
    }
    return UI.topbar(title, false) + '<div class="screen">' +
      '<div class="cutscene ' + (c.kind === 'transfer' ? 'cut-transfer' : c.kind === 'contract' ? 'cut-contract' : 'cut-award') + '">' +
      '<div class="cut-crowd">' + Array.apply(null, Array(60)).map(function (_, i) { return '<span class="cutfan" style="animation-delay:' + (i * 0.06) + 's"></span>'; }).join('') + '</div>' +
      '<div class="cut-mid">' +
      '<div class="cut-crest">' + UI.clubBadge(club, 84) + '</div>' +
      '<div class="cut-shirt"><span class="cut-num">' + num + '</span></div>' +
      '</div>' +
      '<div class="cut-text">' + lines.map(function (l) { return '<div>' + l + '</div>'; }).join('') + '</div>' +
      '</div>' +
      '<button class="btn big" data-act="cut-done">كمّل</button>' +
      '</div>' + UI.nav('hub');
  };
  UI.actions['cut-done'] = function () {
    var c = (UI.params && UI.params.cut) || {};
    UI.params.cut = null;
    if (c.next) return UI.go(c.next);
    UI.go('hub');
  };

  /* ---------------- awards ceremony ---------------- */
  UI.screens.awards = function () {
    var st = UI.st;
    var list = (st.lastSeason && st.lastSeason.awards) || st.awardShow || [];
    var myClub = E.club(st.clubId);
    var html = UI.topbar('حفل الجوائز', true) + '<div class="screen">' +
      '<div class="card awards-stage"><div class="audience">' + Array.apply(null, Array(24)).map(function () { return '<span class="seat"></span>'; }).join('') + '</div>' +
      '<div class="stage-title">🎖️ حفل نهاية الموسم</div>' +
      '<div class="muted small">ورقة مطوية، وجمهور مستني الاسم.</div></div>';
    list.forEach(function (a) {
      var mine = a.club === myClub.name;
      html += '<div class="card award' + (mine ? ' mine' : '') + '">' +
        '<div class="paper"><span class="paper-fold">✉️</span><span class="paper-name">' + esc(a.winner) + '</span></div>' +
        '<div class="award-name">' + esc(a.name) + '</div>' +
        '<div class="award-who">' + esc(a.club) + (mine ? ' · ناديك 🎉' : '') + '</div>' +
        '<div class="muted small">' + esc(a.val || '') + '</div>' +
        '</div>';
    });
    if (list.length) {
      var top = list[0];
      html += '<button class="btn gold" data-act="receive-award" data-who="' + esc(top.winner) + '" data-award="' + esc(top.name) + '">🏆 استلم الجايزة (مشهد)</button>';
    }
    html += '<button class="btn big" data-act="awards-done">خلص الحفل</button></div>' + UI.nav('hub');
    return html;
  };
  UI.actions.awards = function () {
    var st = UI.st;
    var list = (st.lastSeason && st.lastSeason.awards) || [];
    var mine = list.filter(function (a) { return a.club === E.club(st.clubId).name; });
    if (mine.length && st.user) { st.user.followers = Math.round((st.user.followers || 0) * 1.06); }
    UI.go('awards');
  };

  UI.actions['receive-award'] = function (el) {
    var st = UI.st;
    if (root.Sound) { root.Sound.init(); root.Sound.applySettings(st); root.Sound.sting(); }
    UI.go('cutscene', { cut: { kind: 'award', clubId: st.clubId, award: el.dataset.award, who: el.dataset.who, next: 'seasonend' } });
  };
  UI.actions['awards-done'] = function () { UI.go('seasonend'); };

  UI.screens.seasonend = function () {
    var st = UI.st;
    var res = st.lastSeason || {};
    var html = UI.topbar('نهاية الموسم', false) + '<div class="screen">' +
      '<div class="card"><h1 class="h1">موسم ' + st.season + ' خلص</h1>' +
      (res.champion ? '<div class="muted">بطل الدوري: <b>' + esc(res.champion) + '</b></div>' : '') +
      (res.topScorer ? '<div class="muted">هداف الدوري: <b>' + esc(res.topScorer.name) + '</b> (' + res.topScorer.goals + ')</div>' : '') +
      (res.tournament ? '<div class="muted" style="margin-top:8px">' + esc(res.tournament.name) + ': البطل <b>' + esc(res.tournament.championName) + '</b>' +
        (res.tournament.champion === res.tournament.myCountry ? ' 🏆' : '') + '</div>' : '') +
      '</div>' +
      '<div class="card"><h3 class="h3">حصادك</h3><div class="meta-grid">' +
      '<div><small>أهداف</small><b>' + st.seasonStats.goals + '</b></div>' +
      '<div><small>صناعة</small><b>' + st.seasonStats.assists + '</b></div>' +
      '<div><small>فوز</small><b>' + st.seasonStats.wins + '</b></div>' +
      '<div><small>رجل ماتش</small><b>' + st.seasonStats.motm + '</b></div></div></div>' +
      ((res.champion === E.club(st.clubId).name) ? '<button class="btn" data-act="showtrophy">شوف رفع الكأس</button>' : '') +
      ((res.awards && res.awards.length) ? '<button class="btn gold" data-act="awards">🎖️ حفل الجوائز</button>' : '') +
      ((res.awards && res.awards.length) ? '<div class="card"><h3 class="h3">الجوايز</h3>' + res.awards.map(function (a) {
        return '<div class="row between" style="padding:5px 0"><span>' + esc(a.name) + '</span><b>' + esc(a.winner) + '</b></div>';
      }).join('') + '</div>' : '') +
      '<button class="btn big" data-act="newseason">الموسم الجديد</button>' +
      '</div>' + UI.nav('hub');
    return html;
  };

  /* ---------------- actions ---------------- */
  UI.actions.switchleague = function (el) {
    UI.params.league = el.dataset.reg;
    UI.render();
  };

  UI.actions.view3d = function () { UI.st.settings = UI.st.settings || {}; UI.st.settings.view3d = true; E.save(UI.st); UI.toast('شكل الماتش بقى 3D'); UI.render(); };
  UI.actions.view2d = function () { UI.st.settings = UI.st.settings || {}; UI.st.settings.view3d = false; E.save(UI.st); UI.toast('شكل الماتش بقى 2D'); UI.render(); };


  UI.actions['sound-toggle'] = function () {
    var st = UI.st;
    st.settings = st.settings || {};
    if (typeof st.settings.sfx !== 'number') st.settings.sfx = 0.7;
    if (typeof st.settings.crowd !== 'number') st.settings.crowd = 0.5;
    st.settings.muted = !st.settings.muted;
    if (root.Sound) { root.Sound.init(); root.Sound.applySettings(st); if (!st.settings.muted) root.Sound.confirm(); }
    E.save(st); UI.render();
  };

  UI.actions.buy = function (el) {
    var wi = S.windowInfo(UI.st);
    if (!wi.open) return UI.toast('سوق الانتقالات مقفول. ' + wi.name + ' بيفتح بعد ' + wi.in + ' أسبوع');
    var p = E.findPlayer(UI.st, el.dataset.id) || {};
    var r = S.buyPlayer(UI.st, el.dataset.id);
    UI.toast(r.msg);
    if (r.ok) {
      E.save(UI.st);
      if (root.Sound) { root.Sound.init(); root.Sound.confirm(); }
      return UI.go('cutscene', { cut: { kind: 'contract', clubId: UI.st.clubId, player: p.name, wage: p.wage, years: 4 } });
    }
  };
  UI.actions.sell = function (el) {
    var r = S.sellPlayer(UI.st, el.dataset.id);
    UI.toast(r.msg);
    if (r.ok) { E.save(UI.st); UI.go('squad'); }
  };
  UI.actions.acceptOffer = function (el) {
    var offer = (UI.st.offers || []).filter(function (x) { return x.id === el.dataset.id; })[0] || {};
    var r = S.acceptOffer(UI.st, el.dataset.id);
    UI.toast(r.msg);
    if (r.ok) {
      E.save(UI.st);
      if (root.Sound) { root.Sound.init(); root.Sound.sting(); }
      return UI.go('cutscene', { cut: { kind: 'transfer', clubId: UI.st.clubId, fee: offer.fee, wage: offer.wage } });
    }
  };
  UI.actions['request-transfer'] = function () {
    var r = S.requestTransfer(UI.st);
    UI.toast(r.msg);
    E.save(UI.st); UI.render();
  };
  UI.actions['agent-move'] = function () {
    var r = S.agentForceMove(UI.st);
    UI.toast(r.msg);
    E.save(UI.st); UI.render();
  };
  UI.actions['decline-offer'] = function (el) {
    UI.st.offers = UI.st.offers.filter(function (o) { return o.id !== el.dataset.id; });
    E.save(UI.st); UI.render();
  };
  UI.actions.trainsession = function (el) {
    var st = UI.st;
    st.trainingUsed = st.trainingUsed || 0;
    if (st.trainingUsed >= 3) return UI.toast('خلصت حصص الأسبوع');
    var p = E.findPlayer(st, el.dataset.id);
    if (!p) return;
    var focus = p.pos === 'GK' ? 'defending' : (D.POS_GROUP[p.pos] === 'ATT' ? 'shooting' : D.POS_GROUP[p.pos] === 'MID' ? 'passing' : 'defending');
    var before = p.overall;
    E.trainPlayer(st, p.id, focus);
    st.trainingUsed++;
    E.save(st);
    UI.toast(p.name + ': ' + before + ' ← ' + p.overall);
    UI.render();
  };
  UI.actions.train = function (el) { UI.go('training'); };
  UI.actions.upgrade = function (el) {
    var r = S.upgradeStadium(UI.st, el.dataset.k);
    UI.toast(r.msg);
    if (r.ok) { E.save(UI.st); UI.render(); }
  };
  UI.actions.reset = function () {
    if (!confirm('هتمسح اللعبة الحالية وتبدأ من الأول. متأكد؟')) return;
    E.wipe();
    UI.st = null;
    UI.go('boot');
  };
  UI.actions.botmatch = function (el) {
    var st = UI.st;
    var opp = el.dataset.club;
    var sim = M.simulate(st, st.clubId, opp, { seed: Math.floor(Math.random() * 1e6) });
    UI.pending = { comp: 'friendly', home: st.clubId, away: opp, sim: sim };
    UI.go('live');
  };
  UI.actions.showtrophy = function () {
    var st = UI.st;
    UI.go('trophy', { trophy: { title: 'بطل ' + E.leagueInfo(E.leagueOfClub(st.clubId)).name, sub: E.club(st.clubId).name + ' — موسم ' + st.season } });
  };
  UI.actions.newseason = function () {
    var st = UI.st;
    E.newSeason(st);
    st.trainingUsed = 0;
    E.save(st);
    UI.go('hub');
  };
})(typeof window !== 'undefined' ? window : globalThis);
/* حكاية كورة — direct messages from player characters */
(function (root) {
  var D = root.DATA, E = root.Engine, S = root.Season, UI = root.UI;
  var Msgs = {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  Msgs.inbox = function (st) { st.inbox = st.inbox || []; return st.inbox; };
  Msgs.unread = function (st) { return Msgs.inbox(st).filter(function (m) { return !m.done; }).length; };

  function push(st, m) {
    var box = Msgs.inbox(st);
    m.id = 'm' + st.season + '-' + st.week + '-' + box.length;
    m.week = st.week; m.season = st.season; m.done = false;
    box.unshift(m);
    if (box.length > 40) box.length = 40;
  }
  function pending(st, pid) { return Msgs.inbox(st).some(function (m) { return !m.done && m.pid === pid; }); }

  Msgs.generate = function (st) {
    if (!st || !st.clubId) return;
    var r = E.rng((st.seed + st.week * 97 + (st.season || 1) * 13 + 5) >>> 0);
    var squad = (st.squads && st.squads[st.clubId]) || [];
    var xi = E.lineupPlayers(st, st.clubId).map(function (p) { return p.id; });
    squad.forEach(function (p) {
      if (p.isUser || (st.user && p.id === st.user.id)) return;
      p.benchWeeks = (xi.indexOf(p.id) >= 0 || p.injury > 0 || p.youth) ? 0 : (p.benchWeeks || 0) + 1;
    });
    if (st.mode === 'manager') {
      var cands = squad.filter(function (p) { return (p.benchWeeks || 0) >= 3 && !p.youth && !pending(st, p.id); });
      if (cands.length && r() < 0.6) {
        cands.sort(function (a, b) { return b.overall - a.overall; });
        var p = cands[0];
        push(st, {
          kind: 'minutes', pid: p.id, from: p.name, role: D.POS_AR[p.pos] || p.pos,
          text: ['مساء الخير يا مدرب. بقالي ' + p.benchWeeks + ' أسابيع على الدكة وزهقت. عايز أعرف هلعب إمتى؟',
                 'يا مدرب، أنا مش جاي أقعد على البنش. لو مفيش دور ليا قولي وأدور على نادي تاني.'][r() < 0.5 ? 0 : 1],
          choices: [
            { id: 'start', label: 'هتلعب أساسي الماتش الجاي' },
            { id: 'train', label: 'اشتغل في التدريب وهتاخد فرصتك' },
            { id: 'no', label: 'مفيش مكان ليك دلوقتي' }
          ]
        });
      }
    } else if (st.user) {
      var u = st.user;
      var benched = xi.indexOf(u.id) < 0 && !(u.injury > 0);
      u.benchWeeks = benched ? (u.benchWeeks || 0) + 1 : 0;
      if (benched && u.benchWeeks >= 3 && !pending(st, 'coach') && r() < 0.6) {
        push(st, { kind: 'coach', pid: 'coach', from: 'المدرب', role: 'مدرب ' + E.club(st.clubId).short,
          text: 'بقالك كام أسبوع برة التشكيل. عايز أشوف منك رد فعل في التدريب قبل ما أرجعك.',
          choices: [{ id: 'work', label: 'هشتغل أكتر يا كابتن' }, { id: 'ask', label: 'عايز أعرف ليه مش بلعب' }, { id: 'angry', label: 'ده ظلم' }] });
      }
      if (!pending(st, 'mate') && (u.seasonGoals || 0) >= 3 && r() < 0.25) {
        var mates = squad.filter(function (p) { return p.id !== u.id && !p.youth; });
        if (mates.length) {
          var m = mates[Math.floor(r() * mates.length)];
          push(st, { kind: 'mate', pid: 'mate', from: m.name, role: 'زميلك في الفريق',
            text: 'أهدافك الأيام دي مجنونة! لازم نطلع نتعشى بعد الماتش الجاي.',
            choices: [{ id: 'thanks', label: 'ده بفضل تمريراتك' }, { id: 'joke', label: 'العشا عليك المرة دي' }, { id: 'busy', label: 'مركز في الماتش، بعدين' }] });
        }
      }
    }
  };

  Msgs.reply = function (st, id, choice) {
    var m = Msgs.inbox(st).filter(function (x) { return x.id === id; })[0];
    if (!m || m.done) return null;
    var r = E.rng((st.seed + st.week * 31 + choice.length * 7) >>> 0);
    var p = E.findPlayer(st, m.pid), out = '';
    var cl = E.clamp;
    if (m.kind === 'minutes' && p) {
      if (choice === 'start') {
        p.morale = cl(p.morale + 12, 0, 100);
        var lu = (st.lineupClub === st.clubId && st.lineup) ? st.lineup.slice() : E.autoLineup(st, st.clubId);
        if (lu.indexOf(p.id) < 0) {
          var squad = st.squads[st.clubId], wi = -1, ws = 999;
          lu.forEach(function (pid, i) {
            var q = squad.filter(function (x) { return x.id === pid; })[0];
            if (q && D.POS_GROUP[q.pos] === D.POS_GROUP[p.pos] && q.pos !== 'GK' && q.overall < ws) { ws = q.overall; wi = i; }
          });
          if (wi >= 0) { lu[wi] = p.id; st.lineup = lu; st.lineupClub = st.clubId; }
          else out = ' (مفيش مركز مناسب فاضي في التشكيلة، راجعها بنفسك.)';
        }
        out = 'حطيته في التشكيلة الأساسية للماتش الجاي. مبسوط جداً.' + out;
      } else if (choice === 'train') {
        if (r() < 0.6) { p.morale = cl(p.morale + 5, 0, 100); out = 'اقتنع وقال هيثبت نفسه في التدريب.'; }
        else { p.morale = cl(p.morale - 5, 0, 100); out = 'مش مقتنع. حس إنك بتأجله.'; }
      } else {
        p.morale = cl(p.morale - 9, 0, 100);
        out = 'زعل. ممكن يطلب الرحيل لو الوضع فضل كده.';
      }
      p.benchWeeks = 0;
    } else if (m.kind === 'coach' && st.user) {
      if (choice === 'work') { st.user.form = cl((st.user.form || 60) + 5, 0, 99); out = 'المدرب أعجبه ردك. فورمك اتحسنت.'; }
      else if (choice === 'ask') { out = 'قالك: الفرق في مركزك صغير، لازم تثبت الفرق في التدريب.'; }
      else { st.user.morale = cl((st.user.morale || 70) - 8, 0, 100); out = 'المدرب اتضايق من ردك. معنوياتك نزلت.'; }
    } else if (m.kind === 'mate' && st.user) {
      if (choice === 'busy') { out = 'تمام، قال هنأجلها.'; }
      else { st.user.morale = cl((st.user.morale || 70) + 4, 0, 100); out = choice === 'joke' ? 'ضحك وقال ماشي.' : 'قال إنك متواضع وإنكم فريق واحد.'; }
    }
    m.done = true; m.reply = out; m.chose = choice;
    return out;
  };

  /* screens */
  UI.screens.inbox = function () {
    var st = UI.st, box = Msgs.inbox(st);
    var html = UI.topbar('الرسايل', true) + '<div class="screen">';
    if (!box.length) html += '<div class="card muted">مفيش رسايل لسه. اللاعيبة هيكلموك لما يحصل حاجة تستاهل.</div>';
    box.forEach(function (m) {
      html += '<div class="card msg' + (m.done ? ' done' : '') + '"><div class="row between"><b>' + esc(m.from) + '</b><small class="muted">' + esc(m.role) + ' · أسبوع ' + m.week + '</small></div>' +
        '<div class="post-text" style="margin-top:6px">«' + esc(m.text) + '»</div>';
      if (!m.done) {
        html += '<div class="col gap" style="margin-top:8px">' + m.choices.map(function (c) {
          return '<button class="btn ghost small" data-act="msgreply" data-id="' + m.id + '" data-choice="' + c.id + '">' + esc(c.label) + '</button>';
        }).join('') + '</div>';
      } else {
        var lbl = (m.choices.filter(function (c) { return c.id === m.chose; })[0] || {}).label || '';
        html += '<div class="muted small" style="margin-top:8px">ردك: ' + esc(lbl) + '</div><div class="small" style="margin-top:4px">↩ ' + esc(m.reply || '') + '</div>';
      }
      html += '</div>';
    });
    return html + '</div>' + UI.nav('');
  };
  UI.actions.msgreply = function (el) {
    var out = Msgs.reply(UI.st, el.dataset.id, el.dataset.choice);
    if (out != null) { UI.toast(out.slice(0, 60)); E.save(UI.st); UI.render(); }
  };

  var origEnd = S.endWeek;
  S.endWeek = function (st) {
    var r = origEnd.apply(this, arguments);
    try { Msgs.generate(st); } catch (e) { root.__msgErr = String(e && e.message); }
    return r;
  };
  root.Msgs = Msgs;
})(window);
/* حكاية كورة — 3D match renderer (three.js) */
(function (root) {
  var T = null;
  var L = 105, W = 68;

  function grassTexture() {
    var c = document.createElement('canvas');
    c.width = 1024; c.height = 664;
    var g = c.getContext('2d');
    var sx = c.width / L, sy = c.height / W;
    var stripes = 10;
    for (var i = 0; i < stripes; i++) {
      g.fillStyle = i % 2 ? '#2e7d4a' : '#276b3f';
      g.fillRect(i * c.width / stripes, 0, c.width / stripes + 1, c.height);
    }
    // subtle wear
    for (var k = 0; k < 900; k++) {
      g.fillStyle = 'rgba(255,255,255,' + (0.012 + Math.random() * 0.02) + ')';
      g.fillRect(Math.random() * c.width, Math.random() * c.height, 3, 2);
    }
    g.strokeStyle = 'rgba(255,255,255,0.82)';
    g.lineWidth = 3;
    function rect(x, y, w, h) { g.strokeRect(x * sx, y * sy, w * sx, h * sy); }
    function line(x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1 * sx, y1 * sy); g.lineTo(x2 * sx, y2 * sy); g.stroke(); }
    function arc(cx, cy, r, a1, a2) { g.beginPath(); g.arc(cx * sx, cy * sy, r * sx, a1 || 0, a2 || Math.PI * 2); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = 5; rect(0.6, 0.6, L - 1.2, W - 1.2);
    g.lineWidth = 4; line(L / 2, 0.6, L / 2, W - 0.6);
    arc(L / 2, W / 2, 9.15);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath(); g.arc(L / 2 * sx, W / 2 * sy, 4, 0, 6.28); g.fill();
    // boxes
    rect(0.6, W / 2 - 20.16, 16.5, 40.32);
    rect(L - 17.1, W / 2 - 20.16, 16.5, 40.32);
    rect(0.6, W / 2 - 9.16, 5.5, 18.32);
    rect(L - 6.1, W / 2 - 9.16, 5.5, 18.32);
    // penalty spots + arcs
    g.beginPath(); g.arc(11 * sx, W / 2 * sy, 4, 0, 6.28); g.fill();
    g.beginPath(); g.arc((L - 11) * sx, W / 2 * sy, 4, 0, 6.28); g.fill();
    arc(11, W / 2, 9.15, -0.93, 0.93);
    arc(L - 11, W / 2, 9.15, Math.PI - 0.93, Math.PI + 0.93);
    // corner arcs
    arc(0.6, 0.6, 1.6, 0, Math.PI / 2);
    arc(L - 0.6, 0.6, 1.6, Math.PI / 2, Math.PI);
    arc(0.6, W - 0.6, 1.6, -Math.PI / 2, 0);
    arc(L - 0.6, W - 0.6, 1.6, Math.PI, Math.PI * 1.5);
    var tex = new T.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function ballTexture() {
    var c = document.createElement('canvas');
    c.width = 128; c.height = 64;
    var g = c.getContext('2d');
    g.fillStyle = '#f7f7f2'; g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#1b1b1b';
    for (var i = 0; i < 6; i++) {
      var x = 10 + i * 21, y = (i % 2 ? 12 : 34);
      g.beginPath();
      for (var a = 0; a < 5; a++) {
        var ang = -Math.PI / 2 + a * Math.PI * 2 / 5;
        var px = x + Math.cos(ang) * 8, py = y + Math.sin(ang) * 8;
        if (a === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath(); g.fill();
    }
    var tex = new T.CanvasTexture(c);
    return tex;
  }

  function crowdTexture() {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 96;
    var g = c.getContext('2d');
    g.fillStyle = '#101a20'; g.fillRect(0, 0, c.width, c.height);
    var pal = ['#e8e3d6', '#d8574a', '#3f7fd6', '#e5c05a', '#59b07a', '#c9c9d1', '#8f6ad6'];
    for (var i = 0; i < 2600; i++) {
      g.fillStyle = pal[(Math.random() * pal.length) | 0];
      g.globalAlpha = 0.5 + Math.random() * 0.5;
      g.fillRect(Math.random() * c.width, Math.random() * c.height, 2.4, 3);
    }
    g.globalAlpha = 1;
    var tex = new T.CanvasTexture(c);
    tex.wrapS = T.RepeatWrapping; tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(6, 1);
    return tex;
  }

  function numberTexture(num) {
    var c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    var g = c.getContext('2d');
    g.clearRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.font = '700 44px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(num), 32, 34);
    return new T.CanvasTexture(c);
  }

  var MATS = {};
  function mat(color) {
    var key = String(color);
    if (!MATS[key]) MATS[key] = new T.MeshLambertMaterial({ color: color });
    return MATS[key];
  }

  function box(w, h, d, color) {
    var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(color));
    return m;
  }

  function limb(w, h, d, color) {
    var g = new T.Group();
    var m = box(w, h, d, color);
    m.position.y = -h / 2;
    g.add(m);
    return g;
  }

  function makePlayer(kit, kit2, skin, hair, num) {
    var g = new T.Group();
    var body = new T.Group();
    g.add(body);
    // torso
    var torso = box(0.46, 0.6, 0.26, kit);
    torso.position.y = 1.16;
    body.add(torso);
    // shorts
    var shorts = box(0.44, 0.24, 0.28, kit2);
    shorts.position.y = 0.78;
    body.add(shorts);
    // head + hair
    var head = new T.Mesh(new T.SphereGeometry(0.135, 6, 5), mat(skin));
    head.position.y = 1.6;
    body.add(head);
    var hairM = new T.Mesh(new T.SphereGeometry(0.14, 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(hair));
    hairM.position.y = 1.62;
    body.add(hairM);
    // arms (shoulder pivot -> elbow pivot)
    function arm(sx) {
      var sh = new T.Group();
      sh.position.set(sx * 0.3, 1.42, 0);
      var up = limb(0.11, 0.32, 0.11, kit);
      sh.add(up);
      var el = new T.Group();
      el.position.y = -0.32;
      var lo = limb(0.1, 0.3, 0.1, skin);
      el.add(lo);
      sh.add(el);
      sh.userData.elbow = el;
      body.add(sh);
      return sh;
    }
    // legs (hip pivot -> knee pivot)
    function leg(lx) {
      var hip = new T.Group();
      hip.position.set(lx * 0.13, 0.7, 0);
      var th = limb(0.15, 0.36, 0.15, skin);
      hip.add(th);
      var kn = new T.Group();
      kn.position.y = -0.36;
      var sh2 = limb(0.13, 0.34, 0.13, '#f2f5f8');
      kn.add(sh2);
      var boot = box(0.14, 0.08, 0.24, '#15181c');
      boot.position.set(0, -0.36, 0.05);
      kn.add(boot);
      hip.add(kn);
      hip.userData.knee = kn;
      body.add(hip);
      return hip;
    }
    var numTex = numberTexture(num || 0);
    var numPlate = new T.Mesh(new T.PlaneGeometry(0.32, 0.32), new T.MeshBasicMaterial({ map: numTex, transparent: true }));
    numPlate.position.set(0, 1.2, -0.145);
    numPlate.rotation.y = Math.PI;
    body.add(numPlate);
    g.userData = {
      body: body, torso: torso,
      armL: arm(-1), armR: arm(1),
      legL: leg(-1), legR: leg(1)
    };
    return g;
  }

  function Scene3D(canvas2d) {
    this.ok = false;
    T = root.THREE;
    if (!T) return;
    try {
      var wrap = canvas2d.parentNode || canvas2d;
      var c = document.createElement('canvas');
      c.className = 'pitch3d';
      c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;border-radius:16px;display:block';
      wrap.insertBefore(c, canvas2d);
      canvas2d.style.position = 'relative';
      canvas2d.style.background = 'transparent';
      this.canvas = c;
      this.renderer = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: false, powerPreference: 'high-performance' });
      this.renderer.setClearColor(0x08110d, 1);
      this.scene = new T.Scene();
      this.scene.fog = new T.Fog(0x08110d, 120, 230);
      this.camera = new T.PerspectiveCamera(52, 1, 0.5, 400);
      this.scene.add(new T.HemisphereLight(0xcfe6ff, 0x22432f, 0.95));
      var dl = new T.DirectionalLight(0xffffff, 0.85);
      dl.position.set(40, 70, 30);
      this.scene.add(dl);
      var dl2 = new T.DirectionalLight(0xbfd8ff, 0.25);
      dl2.position.set(-50, 40, -30);
      this.scene.add(dl2);

      // ground + pitch
      var outer = new T.Mesh(new T.PlaneGeometry(190, 150), mat(0x123024));
      outer.rotation.x = -Math.PI / 2;
      outer.position.set(L / 2, -0.05, W / 2);
      this.scene.add(outer);
      var pitch = new T.Mesh(new T.PlaneGeometry(L, W), new T.MeshLambertMaterial({ map: grassTexture() }));
      pitch.rotation.x = -Math.PI / 2;
      pitch.position.set(L / 2, 0, W / 2);
      this.scene.add(pitch);

      // stands (dark blocks with light specks)
      var self = this;
      var standMat = new T.MeshLambertMaterial({ color: 0x2a3a44, map: crowdTexture() });
      function stand(w, d, x, z) {
        var s = new T.Mesh(new T.BoxGeometry(w, 7, d), standMat);
        s.position.set(x, 3.2, z);
        self.scene.add(s);
      }
      stand(L + 20, 10, L / 2, -7);
      stand(L + 20, 10, L / 2, W + 7);
      stand(10, W + 24, -7, W / 2);
      stand(10, W + 24, L + 7, W / 2);

      // جمهور: نقط ملوّنة بتظهر تدريجياً قبل البداية
      (function buildCrowd() {
        var pos = [], col = [];
        var palette = [[0.85, 0.28, 0.28], [0.91, 0.78, 0.34], [0.32, 0.55, 0.85], [0.92, 0.92, 0.92], [0.36, 0.76, 0.48], [0.55, 0.38, 0.85]];
        function addRow(x0, x1, z0, z1, n, y) {
          for (var k = 0; k < n; k++) {
            var t2 = (k + 0.5) / n;
            var x = x0 + (x1 - x0) * t2 + (Math.random() - 0.5) * 1.2;
            var z = z0 + (z1 - z0) * Math.random();
            pos.push(x, y + Math.random() * 0.5, z);
            var c = palette[k % palette.length];
            col.push(c[0], c[1], c[2]);
          }
        }
        addRow(-14, L + 14, -9.5, -4.5, 78, 7.7);
        addRow(-14, L + 14, W + 4.5, W + 9.5, 78, 7.7);
        addRow(-9.5, -4.5, -4, W + 4, 34, 7.7);
        addRow(L + 4.5, L + 9.5, -4, W + 4, 34, 7.7);
        var geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        self.crowdGeo = geo;
        self.crowdCount = pos.length / 3;
        geo.setDrawRange(0, 0);
        self.crowdPts = new T.Points(geo, new T.PointsMaterial({ size: 0.9, vertexColors: true, sizeAttenuation: true }));
        self.scene.add(self.crowdPts);
      })();

      // goals
      var postMat = mat(0xf2f5f8);
      var netMat = new T.MeshLambertMaterial({ color: 0xdfe8f0, transparent: true, opacity: 0.18, side: T.DoubleSide });
      function goal(x, dir) {
        var g = new T.Group();
        var gw = 7.32, gh = 2.44, gd = 1.9;
        [-1, 1].forEach(function (s) {
          var post = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, gh, 6), postMat);
          post.position.set(x, gh / 2, W / 2 + s * gw / 2);
          g.add(post);
          var back = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, gh, 6), postMat);
          back.position.set(x + dir * gd, gh / 2, W / 2 + s * gw / 2);
          g.add(back);
          var top = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, gd, 6), postMat);
          top.rotation.z = Math.PI / 2;
          top.position.set(x + dir * gd / 2, gh, W / 2 + s * gw / 2);
          g.add(top);
        });
        var bar = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, gw, 6), postMat);
        bar.rotation.x = Math.PI / 2;
        bar.position.set(x, gh, W / 2);
        g.add(bar);
        var net = new T.Mesh(new T.PlaneGeometry(gw, gh), netMat);
        net.rotation.y = Math.PI / 2;
        net.position.set(x + dir * gd, gh / 2, W / 2);
        g.add(net);
        self.scene.add(g);
      }
      goal(0, 1); goal(L, -1);

      // ball
      this.ball = new T.Mesh(new T.SphereGeometry(0.135, 10, 8), new T.MeshLambertMaterial({ map: ballTexture() }));
      this.scene.add(this.ball);
      this.ballShadow = new T.Mesh(new T.CircleGeometry(0.16, 10), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32 }));
      this.ballShadow.rotation.x = -Math.PI / 2;
      this.scene.add(this.ballShadow);

      this.players = [];
      this.shadowGeo = new T.CircleGeometry(0.42, 12);
      this.shadowMat = new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26 });
      this.last = 0;
      this.camPos = new T.Vector3(L / 2, 16, W / 2 + 20);
      this.ok = true;
    } catch (e) {
      this.ok = false;
      root.__3DERR = String(e && e.message);
      if (root.console) console.warn('3D off', e && e.message);
    }
  }

  Scene3D.prototype.resetCrowd = function () {
    if (this.crowdGeo) this.crowdGeo.setDrawRange(0, 0);
  };

  Scene3D.prototype.syncPlayers = function (view) {
    var self = this;
    var need = view.players.length;
    while (this.players.length < need) {
      var p = view.players[this.players.length];
      var kit = p.color || '#2f7de1', kit2 = p.color2 || '#101820';
      var look = p.look || { skin: '#c98d5b', hair: '#14100c' };
      var g = makePlayer(kit, kit2, look.skin, look.hair, p.number);
      var sh = new T.Mesh(this.shadowGeo, this.shadowMat);
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.02;
      g.add(sh);
      g.userData.shadow = sh;
      this.scene.add(g);
      this.players.push(g);
    }
    for (var i = 0; i < need; i++) {
      var gp = this.players[i], pl = view.players[i];
      if (!gp) continue;
      gp.visible = true;
      gp.userData.pl = pl;
    }
    for (var j = need; j < this.players.length; j++) this.players[j].visible = false;
  };

  Scene3D.prototype.resize = function (view) {
    var r = this.canvas.getBoundingClientRect();
    var w = Math.max(200, Math.round(r.width || view.W));
    var h = Math.max(160, Math.round(r.height || view.H));
    var dpr = Math.min(1.5, root.devicePixelRatio || 1);
    if (this._w === w && this._h === h && this._d === dpr) return;
    this._w = w; this._h = h; this._d = dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h > 1.1 ? 46 : 56;
    this.camera.updateProjectionMatrix();
  };

  Scene3D.prototype.frame = function (view) {
    if (!this.ok) return;
    this.resize(view);
    this.syncPlayers(view);
    var now = (root.performance ? performance.now() : Date.now()) / 1000;
    var dt = this.last ? Math.min(0.06, now - this.last) : 0.016;
    this.last = now;
    var self = this;

    for (var i = 0; i < this.players.length; i++) {
      var g = this.players[i], p = g.userData.pl;
      if (!p) continue;
      var run = Math.min(1, (p.speedMag || 0) / 6);
      var t = now * 1.0;
      var sw = Math.sin(t * 8.5 + p.phase) * (0.28 + run * 0.95);
      if (p.rx === undefined) { p.rx = p.x; p.ry = p.y; }
      var ddx = p.x - p.rx, ddy = p.y - p.ry;
      var dd = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dd > 8) { p.rx = p.x; p.ry = p.y; }
      else { var kk = Math.min(1, dt * 15); p.rx += ddx * kk; p.ry += ddy * kk; }
      g.position.x = p.rx;
      g.position.z = p.ry;
      var bob = Math.abs(Math.sin(t * 8.5 + p.phase)) * 0.05 * run;
      g.position.y = p.down ? 0.12 : bob;
      // face the ball
      var ang = Math.atan2(view.ball.y - p.ry, view.ball.x - p.rx);
      var want = -ang + Math.PI / 2;
      if (g.userData.rotY === undefined) g.userData.rotY = want;
      var diff = Math.atan2(Math.sin(want - g.userData.rotY), Math.cos(want - g.userData.rotY));
      g.userData.rotY += diff * Math.min(1, dt * 9);
      g.rotation.y = g.userData.rotY;
      var u = g.userData;
      u.body.rotation.x = p.down ? 0 : 0.1 * run;
      u.body.rotation.z = p.down ? 1.45 : 0;
      if (p.down) { u.legL.rotation.x = 0.1; u.legR.rotation.x = -0.1; u.armL.rotation.x = 0.5; u.armR.rotation.x = 0.4; continue; }
      if (p.dive) {
        var dp = Math.min(1, (p.dive.t || 0) * 3.2);
        g.position.y = 0.45 + 0.3 * dp;
        u.body.rotation.z = (p.dive.dir || 1) * 1.3 * dp;
        u.armL.rotation.x = -2.6; u.armR.rotation.x = -2.6;
        u.armL.rotation.z = 0.35; u.armR.rotation.z = -0.35;
        u.legL.rotation.x = 0.2; u.legR.rotation.x = -0.2;
        continue;
      }
      if (p.jump > 0) {
        var jt = Math.sin(Math.min(1, p.jump / 1.1) * Math.PI);
        g.position.y = jt * 1.1;
        u.armL.rotation.x = -2.2; u.armR.rotation.x = -2.2;
      }
      if (p.celebrating > 0) {
        u.legL.rotation.x = 0.1 + Math.sin(t * 14) * 0.15;
        u.legR.rotation.x = -0.1 + Math.cos(t * 14) * 0.15;
        u.armL.rotation.x = -2.4; u.armR.rotation.x = -2.4;
        u.armL.rotation.z = 0.5; u.armR.rotation.z = -0.5;
        u.legL.userData.knee.rotation.x = 0.2;
        u.legR.userData.knee.rotation.x = 0.2;
      } else {
        u.armL.rotation.z = 0.06; u.armR.rotation.z = -0.06;
        u.legL.rotation.x = sw;
        u.legR.rotation.x = -sw;
        u.legL.userData.knee.rotation.x = Math.max(0, -sw) * 1.15;
        u.legR.userData.knee.rotation.x = Math.max(0, sw) * 1.15;
        u.armL.rotation.x = -sw * 0.75;
        u.armR.rotation.x = sw * 0.75;
        u.armL.userData.elbow.rotation.x = -0.35 - Math.max(0, sw) * 0.7;
        u.armR.userData.elbow.rotation.x = -0.35 - Math.max(0, -sw) * 0.7;
      }
      // carrier ring
      var isCarrier = p === view.carrier && !view.action;
      u.shadow.scale.setScalar(isCarrier ? 1.35 : 1);
    }

    // ball
    var b = view.ball;
    if (this._rbx === undefined) { this._rbx = b.x; this._rby = b.y; this._rbz = b.z || 0; }
    var bdx = b.x - this._rbx, bdz = b.y - this._rby;
    var bd = Math.sqrt(bdx * bdx + bdz * bdz);
    if (bd > 14) { this._rbx = b.x; this._rby = b.y; this._rbz = b.z || 0; }
    else { var bk = Math.min(1, dt * 22); this._rbx += bdx * bk; this._rby += bdz * bk; this._rbz += ((b.z || 0) - this._rbz) * Math.min(1, dt * 9); }
    var spd = dt > 0 ? bd / dt : 0;
    var loft = Math.min(0.9, Math.max(0, spd - 4) * 0.035);
    var by = 0.12 + this._rbz + loft;
    this.ball.position.set(this._rbx, by, this._rby);
    var dx = b.x - (this._bx || b.x), dz = b.y - (this._bz || b.y);
    var dist = Math.sqrt(dx * dx + dz * dz);
    if (dist > 0.0005) {
      var axis = new T.Vector3(dz, 0, -dx).normalize();
      this.ball.rotateOnWorldAxis(axis, dist / 0.135);
    }
    this._bx = b.x; this._bz = b.y;
    this.ballShadow.position.set(this._rbx, 0.02, this._rby);
    var sc = Math.max(0.5, 1 - loft * 0.6);
    this.ballShadow.scale.setScalar(sc);
    this.ballShadow.material.opacity = 0.32 * sc;

    // camera: behind the ball, following the attack
    var dir = view.poss === 'home' ? 1 : -1;
    var CAM = root.__CAM || [13, 8.5, 3];
    var wide = view.introWide || 0;
    var tx = Math.max(9, Math.min(L - 9, this._rbx - CAM[0] * dir * (1 + wide * 1.4)));
    var tz = Math.max(10, Math.min(W - 10, this._rby + 2.6 + wide * 8));
    var edge = Math.min(this._rbx, L - this._rbx, this._rby, W - this._rby);
    var ty = (CAM[1] + (edge < 18 ? (18 - edge) * 0.5 : 0)) * (1 + wide * 0.85);
    if (this.crowdGeo) {
      var fill = view.crowdFill == null ? 1 : view.crowdFill;
      this.crowdGeo.setDrawRange(0, Math.round(this.crowdCount * fill));
    }
    var k = Math.min(1, dt * 2.6);
    this.camPos.x += (tx - this.camPos.x) * k;
    this.camPos.y += (ty - this.camPos.y) * k;
    this.camPos.z += (tz - this.camPos.z) * k;
    this.camera.position.copy(this.camPos);
    if (this._lx === undefined) { this._lx = this._rbx; this._ly = this._rby; }
    this._lx += (this._rbx - this._lx) * Math.min(1, dt * 6);
    this._ly += (this._rby - this._ly) * Math.min(1, dt * 6);
    this.camera.lookAt(this._lx + CAM[2] * dir, 1.0, this._ly + 0.4);
    this.renderer.render(this.scene, this.camera);
  };

  Scene3D.prototype.dispose = function () {
    try { this.renderer.dispose(); if (this.canvas && this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas); } catch (e) {}
    this.ok = false;
  };

  root.Scene3D = Scene3D;
})(window);
