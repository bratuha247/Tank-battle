window.TankAudio = (function () {
  var ctx = null;
  var settings = { sound: true, music: true, vibration: true };
  var musicTimer = null;
  var musicStep = 0;

  function ensureCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function setSettings(next) {
    settings = Object.assign({}, settings, next);
    if (!settings.music) stopMusic();
  }

  function vibrate(ms) {
    if (!settings.vibration) return;
    if (navigator && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(ms); } catch (e) {}
    }
  }

  function playNoise(dur, vol, cutoff) {
    if (!ctx) return;
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    var g = ctx.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start();
  }

  function playTone(type, startFreq, endFreq, dur, vol) {
    if (!settings.sound) return;
    var c = ensureCtx();
    if (!c) return;
    var now = c.currentTime;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playUiClick() { playTone('triangle', 520, 240, 0.05, 0.12); }
  function playCannon(heavy) {
    playTone('sawtooth', heavy ? 125 : 165, 34, heavy ? 0.22 : 0.14, heavy ? 0.22 : 0.16);
    if (settings.sound && ctx) playNoise(heavy ? 0.16 : 0.09, heavy ? 0.16 : 0.1, 750);
  }
  function playRocket() {
    playTone('sawtooth', 220, 580, 0.18, 0.14);
    if (settings.sound && ctx) playNoise(0.2, 0.11, 1200);
  }
  function playHitMetal() { playTone('square', 660, 190, 0.06, 0.09); }
  function playExplosion(scale) {
    var s = scale || 1;
    var dur = Math.min(0.55, 0.28 * s);
    playTone('triangle', 95, 24, dur, Math.min(0.32, 0.2 * s));
    if (settings.sound && ctx) playNoise(dur, Math.min(0.28, 0.18 * s), 420);
  }
  function playPowerUp() {
    [440, 554, 659, 880].forEach(function (f, i) {
      setTimeout(function () { playTone('triangle', f, f * 1.05, 0.08, 0.1); }, i * 45);
    });
  }
  function playVictory() {
    [392, 494, 587, 784].forEach(function (f, i) {
      setTimeout(function () { playTone('triangle', f, f, 0.22, 0.14); }, i * 95);
    });
  }
  function playDefeat() {
    [311, 277, 247, 196].forEach(function (f, i) {
      setTimeout(function () { playTone('sawtooth', f, f * 0.9, 0.2, 0.11); }, i * 120);
    });
  }

  function startMusic() {
    if (!settings.music || musicTimer !== null) return;
    var bass = [110, 110, 130.8, 146.8, 110, 110, 164.8, 146.8];
    musicTimer = setInterval(function () {
      if (!settings.music) return;
      var c = ensureCtx();
      if (!c || c.state !== 'running') return;
      var now = c.currentTime;
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bass[musicStep % bass.length], now);
      musicStep += 1;
      g.gain.setValueAtTime(0.035, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    }, 340);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    unlock: ensureCtx,
    setSettings: setSettings,
    vibrate: vibrate,
    playUiClick: playUiClick,
    playCannon: playCannon,
    playRocket: playRocket,
    playHitMetal: playHitMetal,
    playExplosion: playExplosion,
    playPowerUp: playPowerUp,
    playVictory: playVictory,
    playDefeat: playDefeat,
    startMusic: startMusic,
    stopMusic: stopMusic
  };
})();
