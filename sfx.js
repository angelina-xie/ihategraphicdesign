/* sfx.js - shared sound effects + voice lines for every level.
   Put this file in the same folder as the level pages.
   Sound effects are generated in code (no files needed).
   Voice lines come from the "victorylines" and "defeatlines" folders. */
(function () {
  var VICTORY = ['dirty_girl', 'hardcore', 'thats_how_you_do_it', 'thats_how_you_do_it_alt'];
  var DEFEAT  = ['defeat', 'do_i_smell_bacon', 'dont_bother_coming_home', 'game_over',
                 'im_not_mad_im_just_disappointed', 'im_tired_of_this_guy', 'no_contest'];
  var VOICE_VOLUME = 0.9;

  var ctx = null, master = null, last = {}, muted = false;

  function ac() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function post(msg) { try { if (window.parent && window.parent !== window) window.parent.postMessage(msg, '*'); } catch (e) {} }

  // The first click / key press unlocks audio and tells the music player (index.html) to start
  function gesture() { ac(); post({ gm: 'gesture' }); }
  window.addEventListener('pointerdown', gesture, true);
  window.addEventListener('keydown', function (e) {
    gesture();
    if (e.code === 'KeyM' && !e.repeat) post({ gm: 'toggle' });
  }, true);

  // Stops the same sound from firing 20 times in one frame
  function gate(name, ms) {
    var now = performance.now();
    if (last[name] && now - last[name] < ms) return false;
    last[name] = now;
    return true;
  }

  function tone(freq, dur, type, vol, freqEnd, delay) {
    if (!ac()) return;
    var t = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, cutoff, cutoffEnd, delay) {
    if (!ac()) return;
    var t = ctx.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(cutoff || 1500, t);
    if (cutoffEnd) f.frequency.exponentialRampToValueAtTime(Math.max(40, cutoffEnd), t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.02);
  }

  // ---------- Voice lines ----------
  var bags = {};
  function pickLine(name, list) {
    if (!bags[name] || !bags[name].length) {
      bags[name] = list.slice().sort(function () { return Math.random() - 0.5; });
    }
    return bags[name].pop();
  }
  var current = null;
  function voice(folder, name) {
    try {
      if (current) current.pause();
      var a = new Audio(folder + '/' + name + '.mp3');
      a.volume = VOICE_VOLUME;
      current = a;
      var p = a.play(); if (p && p.catch) p.catch(function () {});
      post({ gm: 'duck', ms: 2800 });
    } catch (e) {}
  }

  var SFX = {
    unlock: ac,

    // ----- voice lines + jingles -----
    victory: function () {
      this.winJingle();
      setTimeout(function () { voice('victorylines', pickLine('v', VICTORY)); }, 350);
    },
    defeat: function () {
      this.loseSting();
      setTimeout(function () { voice('defeatlines', pickLine('d', DEFEAT)); }, 400);
    },
    winJingle: function () {
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.22, 'square', 0.14, 0, i * 0.09); });
    },
    loseSting: function () {
      tone(330, 0.25, 'sawtooth', 0.16, 220, 0);
      tone(220, 0.35, 'sawtooth', 0.16, 110, 0.18);
    },

    // ----- general -----
    start: function () { tone(440, 0.08, 'square', 0.12); tone(660, 0.12, 'square', 0.12, 0, 0.07); },
    jump: function () { if (!gate('jump', 60)) return; tone(260, 0.16, 'square', 0.1, 620); },
    jump2: function () { if (!gate('jump', 60)) return; tone(420, 0.14, 'square', 0.09, 900); },
    swish: function () { if (!gate('swish', 60)) return; noise(0.14, 0.18, 3500, 700); },
    tick: function () { tone(1200, 0.04, 'square', 0.06); },

    // ----- level 1: the concept -----
    pick: function () { tone(600, 0.06, 'square', 0.1); tone(900, 0.08, 'square', 0.1, 0, 0.05); },
    lock: function () { tone(523, 0.1, 'square', 0.13); tone(784, 0.16, 'square', 0.13, 0, 0.09); },
    wrong: function () { tone(180, 0.22, 'sawtooth', 0.14, 90); },
    fuse: function () { if (!gate('fuse', 300)) return; noise(0.5, 0.12, 5000, 1500); },
    boom: function (big) {
      if (!gate('boom', 40)) return;
      noise(big ? 0.7 : 0.45, big ? 0.55 : 0.35, 1800, 90);
      tone(big ? 110 : 140, big ? 0.5 : 0.35, 'sine', big ? 0.4 : 0.3, 35);
    },

    // ----- level 3: the grid -----
    warn: function () { if (!gate('warn', 180)) return; tone(880, 0.06, 'square', 0.05); },
    zap: function () { if (!gate('zap', 90)) return; noise(0.22, 0.45, 6000, 300); tone(1400, 0.12, 'sawtooth', 0.14, 200); },
    hit: function () { noise(0.3, 0.4, 2500, 150); tone(160, 0.25, 'sawtooth', 0.2, 50); },

    // ----- level 4: the font -----
    thud: function (speed, size) {
      if (!gate('thud', 45)) return;
      var v = Math.min(0.32, 0.04 + speed * 0.035);
      var f = Math.max(45, Math.min(210, 9000 / Math.max(30, size)));
      tone(f, 0.16, 'sine', v, f * 0.5);
      noise(0.08, v * 0.6, 900, 200);
    },
    crush: function () { noise(0.4, 0.45, 1500, 120); tone(90, 0.3, 'sawtooth', 0.22, 40); },

    // ----- level 2: the proposal -----
    crash: function () { noise(0.5, 0.5, 3000, 150); tone(120, 0.35, 'sawtooth', 0.25, 40); }
  };

  window.SFX = SFX;
})();
