/* =====================================================================
   TactikOps — Optional Tactical Audio Studio (js/audio.js)
   STRICTLY MUTED & OFF BY DEFAULT • ZERO AUTOPLAY • ZERO SYNTH/WEBAUDIO
   Loads neutral stereo MP3 cues ONLY after explicit user opt-in
   Optional ambient MP3 slot disabled by default (Zero 404 requests)
   ===================================================================== */
'use strict';

window.TACTIKOPS_AUDIO = (() => {
  const settings = {
    muted: true,
    sfxEnabled: false,
    musicEnabled: false,
    masterVolume: 0.65
  };

  let ctx = null;
  let masterGain = null;
  let sfxGain = null;
  let musicGain = null;
  let ambientSource = null;
  let ambientPlaying = false;
  let lastHoverMs = 0;

  const buffers = {};
  const loading = {};
  const listeners = new Set();

  function getConfig() {
    const data = window.TACTIKOPS_DATA || {};
    return data.STUDIO_AUDIO_CONFIG || {
      defaultMuted: true,
      sfx: { click: '', whoosh: '', hover: '' },
      ambient: { enabled: false, src: '' }
    };
  }

  function hasAmbientTrack() {
    const cfg = getConfig();
    return Boolean(cfg.ambient && cfg.ambient.enabled && cfg.ambient.src);
  }

  function emit() {
    const snap = getState();
    listeners.forEach(fn => {
      try { fn(snap); } catch {}
    });
  }

  function getState() {
    return {
      ...settings,
      hasAmbient: hasAmbientTrack(),
      active: !settings.muted && (settings.sfxEnabled || (settings.musicEnabled && hasAmbientTrack()))
    };
  }

  function ensureGraph() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch {
      return null;
    }

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 6;

    masterGain = ctx.createGain();
    masterGain.gain.value = settings.muted ? 0.0001 : settings.masterVolume;

    sfxGain = ctx.createGain();
    sfxGain.gain.value = settings.sfxEnabled ? 0.85 : 0.0001;

    musicGain = ctx.createGain();
    musicGain.gain.value = settings.musicEnabled ? 0.36 : 0.0001;

    sfxGain.connect(compressor);
    musicGain.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      } else if (!document.hidden && !settings.muted && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    });

    return ctx;
  }

  function rampGain(node, target, sec = 0.14) {
    if (!node || !ctx) return;
    const now = ctx.currentTime;
    node.gain.cancelScheduledValues(now);
    node.gain.setValueAtTime(Math.max(0.0001, node.gain.value), now);
    node.gain.linearRampToValueAtTime(Math.max(0.0001, target), now + sec);
  }

  function loadBuffer(key, url) {
    if (!url) return Promise.resolve(null);
    if (buffers[key]) return Promise.resolve(buffers[key]);
    if (loading[key]) return loading[key];

    const audioCtx = ensureGraph();
    if (!audioCtx) return Promise.resolve(null);

    const p = fetch(url)
      .then(res => {
        if (!res.ok) return null;
        return res.arrayBuffer();
      })
      .then(arr => (arr ? audioCtx.decodeAudioData(arr) : null))
      .then(decoded => {
        if (decoded) buffers[key] = decoded;
        return decoded;
      })
      .catch(() => null);

    loading[key] = p;
    return p;
  }

  function warmSfxBuffers() {
    const cfg = getConfig();
    if (!cfg.sfx) return;
    if (cfg.sfx.click) loadBuffer('click', cfg.sfx.click);
    if (cfg.sfx.whoosh) loadBuffer('whoosh', cfg.sfx.whoosh);
    if (cfg.sfx.hover) loadBuffer('hover', cfg.sfx.hover);
  }

  async function startAmbientIfConfigured() {
    if (!hasAmbientTrack() || settings.muted || !settings.musicEnabled || ambientPlaying) return;
    const cfg = getConfig();
    const audioCtx = ensureGraph();
    if (!audioCtx || !musicGain) return;
    if (audioCtx.state === 'suspended') {
      try { await audioCtx.resume(); } catch { return; }
    }
    const buf = await loadBuffer('ambient', cfg.ambient.src);
    if (!buf || ambientPlaying || settings.muted || !settings.musicEnabled) return;

    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(musicGain);
    src.start();
    ambientSource = src;
    ambientPlaying = true;
  }

  function stopAmbient() {
    if (!ambientSource) return;
    try {
      ambientSource.stop();
      ambientSource.disconnect();
    } catch {}
    ambientSource = null;
    ambientPlaying = false;
  }

  function setMuted(muted) {
    settings.muted = Boolean(muted);
    if (!settings.muted) {
      // Explicit user opt-in: enable neutral SFX when unmuting for the first time
      if (!settings.sfxEnabled && !settings.musicEnabled) {
        settings.sfxEnabled = true;
      }
      const audioCtx = ensureGraph();
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      rampGain(masterGain, settings.masterVolume, 0.16);
      rampGain(sfxGain, settings.sfxEnabled ? 0.85 : 0.0001, 0.12);
      warmSfxBuffers();
      if (settings.musicEnabled && hasAmbientTrack()) {
        startAmbientIfConfigured();
      }
    } else {
      rampGain(masterGain, 0.0001, 0.14);
      stopAmbient();
    }
    emit();
  }

  function setSfxEnabled(enabled) {
    settings.sfxEnabled = Boolean(enabled);
    if (settings.sfxEnabled) {
      settings.muted = false;
      const audioCtx = ensureGraph();
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      rampGain(masterGain, settings.masterVolume, 0.14);
      rampGain(sfxGain, 0.85, 0.12);
      warmSfxBuffers();
    } else {
      rampGain(sfxGain, 0.0001, 0.12);
      if (!settings.musicEnabled) {
        settings.muted = true;
        rampGain(masterGain, 0.0001, 0.12);
      }
    }
    emit();
  }

  function setMusicEnabled(enabled) {
    if (!hasAmbientTrack()) {
      settings.musicEnabled = false;
      emit();
      return;
    }
    settings.musicEnabled = Boolean(enabled);
    if (settings.musicEnabled) {
      settings.muted = false;
      const audioCtx = ensureGraph();
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      rampGain(masterGain, settings.masterVolume, 0.18);
      rampGain(musicGain, 0.36, 0.25);
      startAmbientIfConfigured();
    } else {
      rampGain(musicGain, 0.0001, 0.22);
      setTimeout(() => {
        if (!settings.musicEnabled) stopAmbient();
      }, 260);
    }
    emit();
  }

  function setVolume(vol) {
    const clamped = Math.max(0, Math.min(1, Number(vol) || 0));
    settings.masterVolume = clamped;
    if (!settings.muted && masterGain) {
      rampGain(masterGain, clamped, 0.1);
    }
    emit();
  }

  function playCue(key, gainScale = 1.0) {
    if (settings.muted || !settings.sfxEnabled) return;
    const cfg = getConfig();
    const url = cfg.sfx && cfg.sfx[key];
    if (!url) return;

    const audioCtx = ensureGraph();
    if (!audioCtx || !sfxGain) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    const trigger = buf => {
      if (!buf || !ctx || !sfxGain || settings.muted || !settings.sfxEnabled) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = gainScale;
      src.connect(g);
      g.connect(sfxGain);
      src.start();
    };

    if (buffers[key]) {
      trigger(buffers[key]);
    } else {
      loadBuffer(key, url).then(trigger);
    }
  }

  function playClick() {
    playCue('click', 0.72);
  }

  function playWhoosh() {
    playCue('whoosh', 0.75);
  }

  function playHover() {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
    const now = performance.now();
    if (now - lastHoverMs < 100) return;
    lastHoverMs = now;
    playCue('hover', 0.35);
  }

  function subscribe(fn) {
    if (typeof fn === 'function') listeners.add(fn);
    return () => listeners.delete(fn);
  }

  return {
    getState,
    subscribe,
    setMuted,
    setSfxEnabled,
    setMusicEnabled,
    setVolume,
    playClick,
    playWhoosh,
    playHover
  };
})();
