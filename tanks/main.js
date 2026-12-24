/* Steel Duel — app shell: round flow, HUD, sound, camera direction */
(function (root) {
  'use strict';
  var SD = root.SD;
  var M = SD.math;

  var cv = document.getElementById('game');
  var renderer = new SD.Renderer(cv);
  var state = 'intro';
  var battle = null;
  var round = 0, series = [0, 0];
  var view = { time: 0, zoom: 1, focus: null, focusMix: 0, shake: 0 };
  var timeScale = 1;
  var speedMult = 1;
  var paused = false;
  var bannerTimer = 0;
  var resultTimer = 0;
  var killTimer = 0;
  var lastLayout = -1;

  var el = {
    nameA: document.getElementById('nameA'), nameB: document.getElementById('nameB'),
    scoreA: document.getElementById('scoreA'), scoreB: document.getElementById('scoreB'),
    pipsA: document.getElementById('pipsA'), pipsB: document.getElementById('pipsB'),
    rateA: document.getElementById('rateA'), rateB: document.getElementById('rateB'),
    round: document.getElementById('roundLabel'), timer: document.getElementById('timer'),
    ramp: document.getElementById('rampLabel'), banner: document.getElementById('banner'),
    bannerText: document.getElementById('bannerText'), result: document.getElementById('result'),
    start: document.getElementById('start'), feed: document.getElementById('feed'),
    rNum: document.getElementById('rNum'), winnerName: document.getElementById('winnerName'),
    winCause: document.getElementById('winCause'), stats: document.getElementById('stats'),
    series: document.getElementById('series'), autoHint: document.getElementById('autoHint'),
    btnNext: document.getElementById('btnNext'), btnSound: document.getElementById('btnSound'),
    btnSpeed: document.getElementById('btnSpeed'), btnPause: document.getElementById('btnPause'),
    btnStart: document.getElementById('btnStart'),
    minimap: document.getElementById('minimap'), mapName: document.getElementById('mapName'),
    seriesLine: document.getElementById('seriesLine')
  };

  /* ---------------- sound (synth, no assets) ---------------- */
  var AC = null, master = null, soundOn = localStorage.getItem('sd.sound') === '1';
  function audio() {
    if (AC) return AC;
    var C = root.AudioContext || root.webkitAudioContext;
    if (!C) return null;
    AC = new C();
    master = AC.createGain();
    master.gain.value = 0.55;
    master.connect(AC.destination);
    return AC;
  }
  function noiseBuf(dur) {
    var ac = audio(); if (!ac) return null;
    var n = Math.floor(ac.sampleRate * dur);
    var buf = ac.createBuffer(1, n, ac.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    return buf;
  }
  function sfx(kind, pan) {
    if (!soundOn) return;
    var ac = audio(); if (!ac) return;
    if (ac.state === 'suspended') ac.resume();
    var t0 = ac.currentTime;
    var g = ac.createGain();
    g.gain.value = 1;
    if (ac.createStereoPanner) {
      var p = ac.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan || 0));
      g.connect(p); p.connect(master);
    } else g.connect(master);

    if (kind === 'fire') {
      var nb = ac.createBufferSource(); nb.buffer = noiseBuf(0.18);
      var bp = ac.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 1400;
      var ng = ac.createGain(); ng.gain.setValueAtTime(0.5, t0); ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
      nb.connect(bp); bp.connect(ng); ng.connect(g); nb.start(t0);
      var o = ac.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(48, t0 + 0.22);
      var og = ac.createGain(); og.gain.setValueAtTime(0.42, t0); og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.25);
      o.connect(og); og.connect(g); o.start(t0); o.stop(t0 + 0.28);
    } else if (kind === 'ricochet') {
      var o2 = ac.createOscillator(); o2.type = 'triangle';
      var f = 1500 + Math.random() * 1500;
      o2.frequency.setValueAtTime(f, t0); o2.frequency.exponentialRampToValueAtTime(f * 0.35, t0 + 0.13);
      var g2 = ac.createGain(); g2.gain.setValueAtTime(0.16, t0); g2.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15);
      o2.connect(g2); g2.connect(g); o2.start(t0); o2.stop(t0 + 0.16);
    } else if (kind === 'hit') {
      var nb2 = ac.createBufferSource(); nb2.buffer = noiseBuf(0.12);
      var hp = ac.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2400; hp.Q.value = 1.2;
      var g3 = ac.createGain(); g3.gain.setValueAtTime(0.4, t0); g3.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
      nb2.connect(hp); hp.connect(g3); g3.connect(g); nb2.start(t0);
      var o3 = ac.createOscillator(); o3.type = 'square'; o3.frequency.setValueAtTime(220, t0);
      o3.frequency.exponentialRampToValueAtTime(90, t0 + 0.1);
      var g3b = ac.createGain(); g3b.gain.setValueAtTime(0.2, t0); g3b.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
      o3.connect(g3b); g3b.connect(g); o3.start(t0); o3.stop(t0 + 0.13);
    } else if (kind === 'boom') {
      var nb3 = ac.createBufferSource(); nb3.buffer = noiseBuf(0.9);
      var lp = ac.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1800, t0); lp.frequency.exponentialRampToValueAtTime(120, t0 + 0.8);
      var g4 = ac.createGain(); g4.gain.setValueAtTime(0.85, t0); g4.gain.exponentialRampToValueAtTime(0.001, t0 + 0.9);
      nb3.connect(lp); lp.connect(g4); g4.connect(g); nb3.start(t0);
      var o4 = ac.createOscillator(); o4.type = 'sine';
      o4.frequency.setValueAtTime(90, t0); o4.frequency.exponentialRampToValueAtTime(26, t0 + 0.7);
      var g5 = ac.createGain(); g5.gain.setValueAtTime(0.7, t0); g5.gain.exponentialRampToValueAtTime(0.001, t0 + 0.8);
      o4.connect(g5); g5.connect(g); o4.start(t0); o4.stop(t0 + 0.85);
    } else if (kind === 'start') {
      [330, 494].forEach(function (hz, i) {
        var o5 = ac.createOscillator(); o5.type = 'sawtooth';
        o5.frequency.value = hz;
        var g6 = ac.createGain();
        g6.gain.setValueAtTime(0, t0 + i * 0.12);
        g6.gain.linearRampToValueAtTime(0.12, t0 + i * 0.12 + 0.02);
        g6.gain.exponentialRampToValueAtTime(0.001, t0 + i * 0.12 + 0.34);
        o5.connect(g6); g6.connect(g); o5.start(t0 + i * 0.12); o5.stop(t0 + i * 0.12 + 0.36);
      });
    }
  }

  /* ---------------- HUD ---------------- */
  function buildPips(container, n) {
    container.innerHTML = '';
    for (var i = 0; i < n; i++) container.appendChild(document.createElement('i'));
  }
  var HP_PIPS = Math.round(SD.HP_MAX / SD.DMG);
  buildPips(el.pipsA, HP_PIPS);
  buildPips(el.pipsB, HP_PIPS);

  function updateHud() {
    if (!battle) return;
    var a = battle.tanks[0], b = battle.tanks[1];
    var pa = el.pipsA.children, pb = el.pipsB.children;
    var ha = Math.ceil(a.hp / SD.DMG), hb = Math.ceil(b.hp / SD.DMG);
    for (var i = 0; i < HP_PIPS; i++) {
      pa[i].className = i < ha ? 'on' : '';
      pb[i].className = i < hb ? 'on' : '';
    }
    el.scoreA.textContent = series[0];
    el.scoreB.textContent = series[1];
    var reload = SD.reloadFor(battle.time);
    el.rateA.style.width = Math.round(100 * (1 - Math.max(0, a.cool) / reload)) + '%';
    el.rateB.style.width = Math.round(100 * (1 - Math.max(0, b.cool) / reload)) + '%';
    var s = Math.floor(battle.time);
    el.timer.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    el.ramp.textContent = 'RELOAD ' + reload.toFixed(2) + 's';
    el.round.textContent = 'ROUND ' + round;
    el.seriesLine.textContent = 'SERIES ' + series[0] + ' - ' + series[1];
  }

  function feed(text) {
    var d = document.createElement('div');
    d.className = 'item';
    d.innerHTML = text;
    el.feed.appendChild(d);
    setTimeout(function () { d.remove(); }, 2600);
    while (el.feed.children.length > 3) el.feed.firstChild.remove();
  }

  /* ---------------- round flow ---------------- */
  function newRound() {
    round++;
    var layout = Math.floor(Math.random() * SD.layoutCount);
    if (layout === lastLayout) layout = (layout + 1) % SD.layoutCount;
    lastLayout = layout;
    battle = new SD.Battle({ layout: layout });
    view.zoom = 0.86; view.focus = null; view.focusMix = 0; view.shake = 0;
    state = 'countdown';
    bannerTimer = 1.5;
    el.banner.classList.remove('hidden');
    el.bannerText.textContent = 'ROUND ' + round;
    el.result.classList.add('hidden');
    el.start.classList.add('hidden');
    el.mapName.textContent = battle.layoutName;
    feed('MAP: <span class="hot">' + battle.layoutName + '</span>');
    sfx('start', 0);
    updateHud();
  }

  function showResult() {
    state = 'result';
    resultTimer = 6.5;
    var w = battle.tanks[battle.winner];
    el.result.classList.remove('hidden');
    el.rNum.textContent = round;
    el.winnerName.textContent = w.name + ' WINS';
    el.winnerName.className = 'winner ' + w.color;
    el.winCause.textContent = battle.killInfo ? battle.killInfo.how : 'direct hit';
    var a = battle.tanks[0], b = battle.tanks[1];
    var rows = [
      ['ROUND TIME', battle.time.toFixed(1) + 's'],
      ['SHOTS FIRED', (a.shots + b.shots)],
      ['SHELLS BOUNCED', (a.bounces + b.bounces)],
      ['DODGES', (battle.ai[0].dodged + battle.ai[1].dodged)],
      ['VIPER ACC', pct(a.hits, a.shots)],
      ['HAVOC ACC', pct(b.hits, b.shots)]
    ];
    el.stats.innerHTML = rows.map(function (r) {
      return '<div class="s"><span>' + r[0] + '</span><span>' + r[1] + '</span></div>';
    }).join('');
    el.series.textContent = 'SERIES  ' + series[0] + ' - ' + series[1];
  }
  function pct(a, b) { return b ? Math.round(100 * a / b) + '%' : '—'; }

  /* ---------------- events from the sim ---------------- */
  function drainEvents() {
    if (!battle) return;
    for (var i = 0; i < battle.events.length; i++) {
      var e = battle.events[i];
      var pan = battle.tanks[0] ? (battle.tanks[0].x - battle.tanks[1].x) / 1600 : 0;
      if (e.type === 'fire') { sfx('fire', pan); view.shake = Math.min(9, view.shake + 2.6); }
      else if (e.type === 'ricochet') { sfx('ricochet', pan); view.shake = Math.min(9, view.shake + 0.8); }
      else if (e.type === 'hit') { sfx('hit', pan); view.shake = Math.min(11, view.shake + 3); }
      else if (e.type === 'hitmark') {
        var t = battle.tanks[0].alive && battle.tanks[1].alive ? null : null;
      } else if (e.type === 'boom') { sfx('boom', pan); view.shake = 16; }
      else if (e.type === 'kill') {
        state = 'kill';
        killTimer = 1.7;
        view.focus = { x: e.x, y: e.y };
        series[e.winner]++;
        var loser = battle.tanks[1 - e.winner].name;
        var winner = battle.tanks[e.winner].name;
        feed('<span class="hot">' + winner + '</span> destroyed ' + loser + ' — ' + e.how);
        updateHud();
      }
    }
    battle.events.length = 0;
  }

  /* ---------------- minimap ---------------- */
  var mm = el.minimap.getContext('2d');
  function drawMinimap() {
    if (!battle) return;
    var S = el.minimap.width; // 200
    var k = S / SD.WORLD;
    mm.clearRect(0, 0, S, S);
    mm.fillStyle = 'rgba(10,14,18,0.9)';
    mm.fillRect(0, 0, S, S);
    mm.strokeStyle = 'rgba(255,255,255,0.05)';
    mm.lineWidth = 1;
    for (var gl = 1; gl < 4; gl++) {
      var p = (S / 4) * gl;
      mm.beginPath(); mm.moveTo(p, 0); mm.lineTo(p, S); mm.stroke();
      mm.beginPath(); mm.moveTo(0, p); mm.lineTo(S, p); mm.stroke();
    }
    for (var i = 0; i < battle.walls.length; i++) {
      var w = battle.walls[i];
      mm.fillStyle = w.t === 'crate' ? 'rgba(150,116,70,0.85)' : 'rgba(150,160,170,0.55)';
      mm.fillRect(w.x * k, w.y * k, w.w * k, w.h * k);
    }
    for (var b = 0; b < battle.bullets.length; b++) {
      var bu = battle.bullets[b];
      mm.fillStyle = 'rgba(255,215,140,0.95)';
      mm.fillRect(bu.x * k - 1.2, bu.y * k - 1.2, 2.6, 2.6);
    }
    for (var t2 = 0; t2 < battle.tanks.length; t2++) {
      var tk = battle.tanks[t2];
      if (!tk.alive) continue;
      mm.fillStyle = tk.color === 'a' ? '#ff5a3c' : '#43c8ff';
      mm.beginPath(); mm.arc(tk.x * k, tk.y * k, 4.4, 0, Math.PI * 2); mm.fill();
      mm.strokeStyle = 'rgba(0,0,0,0.6)'; mm.lineWidth = 1; mm.stroke();
    }
    // camera window
    if (renderer.cam) {
      var halfW = renderer.w / (2 * renderer.cam.scale), halfH = renderer.h / (2 * renderer.cam.scale);
      mm.strokeStyle = 'rgba(255,255,255,0.18)';
      mm.lineWidth = 1.5;
      mm.strokeRect((renderer.cam.x - halfW) * k, (renderer.cam.y - halfH) * k, halfW * 2 * k, halfH * 2 * k);
    }
  }

  /* ---------------- main loop ---------------- */
  var last = performance.now();
  function frame(now) {
    var raw = Math.min(0.05, (now - last) / 1000);
    last = now;
    var dt = raw * timeScale * speedMult * (paused ? 0 : 1);

    if (battle) {
      if (state === 'countdown') {
        bannerTimer -= raw;
        if (bannerTimer <= 0) {
          el.banner.classList.add('hidden');
          state = 'fight';
        }
      }
      if (state === 'fight') {
        var steps = speedMult > 1 ? 2 : 1;
        for (var s = 0; s < steps; s++) battle.update(dt / steps);
        view.zoom = M.lerp(view.zoom, 1, raw * 2.2);
        view.focusMix = M.lerp(view.focusMix, 0, raw * 4);
      } else if (state === 'kill') {
        timeScale = 0.32;
        battle.update(dt);
        killTimer -= raw;
        view.focusMix = M.lerp(view.focusMix, 1, raw * 5);
        view.zoom = M.lerp(view.zoom, 1.55, raw * 3);
        if (killTimer <= 0) { timeScale = 1; showResult(); }
      } else if (state === 'result') {
        battle.update(dt * 0.35);
        resultTimer -= raw;
        el.autoHint.textContent = 'next round in ' + Math.max(0, Math.ceil(resultTimer)) + '…';
        if (resultTimer <= 0) newRound();
      }
      drainEvents();
      updateHud();
      view.time += raw;
      view.shake *= Math.pow(0.02, raw);
      renderer.draw(battle, view);
      drawMinimap();
    }
    if (qs.has('debug')) {
    setInterval(function () {
      if (!battle) return;
      document.title = JSON.stringify({
        t: battle.time.toFixed(1), over: battle.over,
        a: [Math.round(battle.tanks[0].x), Math.round(battle.tanks[0].y), Math.round(battle.tanks[0].hp), battle.tanks[0].alive],
        b: [Math.round(battle.tanks[1].x), Math.round(battle.tanks[1].y), Math.round(battle.tanks[1].hp), battle.tanks[1].alive],
        cam: [Math.round(renderer.cam.x), Math.round(renderer.cam.y), renderer.cam.scale.toFixed(3)],
        w: renderer.w, h: renderer.h
      });
    }, 200);
  }
  requestAnimationFrame(frame);
  }

  /* ---------------- controls ---------------- */
  function setSound(on) {
    soundOn = on;
    localStorage.setItem('sd.sound', on ? '1' : '0');
    el.btnSound.textContent = on ? 'SOUND ON' : 'SOUND OFF';
    el.btnSound.classList.toggle('on', on);
    if (on) { audio(); sfx('ricochet', 0); }
  }
  el.btnSound.addEventListener('click', function () { setSound(!soundOn); });
  el.btnSpeed.addEventListener('click', function () {
    speedMult = speedMult === 1 ? 2 : 1;
    el.btnSpeed.textContent = speedMult + 'x';
    el.btnSpeed.classList.toggle('on', speedMult > 1);
  });
  el.btnPause.addEventListener('click', function () {
    paused = !paused;
    el.btnPause.textContent = paused ? 'RESUME' : 'PAUSE';
    el.btnPause.classList.toggle('on', paused);
  });
  el.btnNext.addEventListener('click', function () { if (state === 'result') newRound(); });
  el.btnStart.addEventListener('click', function () {
    audio();
    if (AC && AC.state === 'suspended') AC.resume();
    if (!soundOn) setSound(true);
    el.start.classList.add('hidden');
    newRound();
  });

  root.addEventListener('resize', function () { renderer.resize(); });
  root.addEventListener('orientationchange', function () { setTimeout(function () { renderer.resize(); }, 120); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { paused = true; el.btnPause.textContent = 'RESUME'; el.btnPause.classList.add('on'); }
  });

  el.btnSound.textContent = soundOn ? 'SOUND ON' : 'SOUND OFF';
  el.btnSound.classList.toggle('on', soundOn);

  // first frame with a battle so the arena is already painted behind the start card
  battle = new SD.Battle({ layout: 0 });
  lastLayout = 0;
  el.start.classList.remove('hidden');

  // test hook: ?auto=1&seek=12&overlay=result — used by the screenshot harness
  var qs = new URLSearchParams(location.search);
  if (qs.has('auto')) {
    el.start.classList.add('hidden');
    newRound();
    el.banner.classList.add('hidden');
    state = 'fight';
    var seek = parseFloat(qs.get('seek') || '0');
    if (seek > 0) {
      for (var i = 0; i < seek * 60 && !battle.over; i++) battle.update(1 / 60);
      battle.events.length = 0;
      view.zoom = 1;
      view.snap = true;
    }
    if (qs.get('overlay') === 'result') { if (!battle.over) { battle.tanks[1].hp = 0; battle.tanks[1].alive = false; battle.over = true; battle.winner = 0; battle.killInfo = { how: 'direct hit' }; series[0]++; } showResult(); }
    if (qs.get('pause')) { paused = true; }
  }
  if (qs.has('debug')) {
    setInterval(function () {
      if (!battle) return;
      document.title = JSON.stringify({
        t: battle.time.toFixed(1), over: battle.over,
        a: [Math.round(battle.tanks[0].x), Math.round(battle.tanks[0].y), Math.round(battle.tanks[0].hp), battle.tanks[0].alive],
        b: [Math.round(battle.tanks[1].x), Math.round(battle.tanks[1].y), Math.round(battle.tanks[1].hp), battle.tanks[1].alive],
        cam: [Math.round(renderer.cam.x), Math.round(renderer.cam.y), renderer.cam.scale.toFixed(3)],
        w: renderer.w, h: renderer.h
      });
    }, 200);
  }
  requestAnimationFrame(frame);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})(window);
