/* =====================================================================
   TactikOps — Lightweight Vanilla WebGL Cinematic Stage (js/stage.js)
   Zero Three.js • True Full-Bleed Cover UVs • Luminance Depth Parallax
   Volumetric Amber Crossfade • Faint Dust Motes • CSS WebP Fallback
   Pauses on visibilitychange • Respects prefers-reduced-motion
   ===================================================================== */
'use strict';

window.TACTIKOPS_STAGE = (() => {
  const mqlReduce = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  const VERT_SRC = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `
    precision mediump float;

    uniform sampler2D uTex0;
    uniform sampler2D uTex1;
    uniform sampler2D uTex2;
    uniform sampler2D uTex3;
    uniform float uProgress;
    uniform float uTime;
    uniform vec2 uMouse;
    uniform vec2 uResolution;
    uniform float uImageAspect;
    uniform float uReduced;

    varying vec2 vUv;

    // Exact mathematical object-fit: cover UVs (zero black bars, zero distortion on PC & Mobile)
    vec2 coverUv(vec2 uv, float zoom, vec2 offset) {
      float screenAspect = uResolution.x / max(uResolution.y, 1.0);
      vec2 ratio = vec2(
        min(screenAspect / uImageAspect, 1.0),
        min(uImageAspect / screenAspect, 1.0)
      );
      vec2 centered = (uv - 0.5) * ratio / zoom + 0.5 + offset;
      return clamp(centered, 0.002, 0.998);
    }

    // Luminance-guided pseudo-depth parallax + calm architectural camera drift
    vec3 sampleVista(sampler2D tex, vec2 uv, float localP, float time) {
      float motionScale = 1.0 - uReduced;
      float zoom = 1.055 + clamp(localP, 0.0, 1.0) * 0.065 * motionScale;
      vec2 drift = vec2(
        sin(time * 0.14) * 0.0045,
        cos(time * 0.11) * 0.003 - clamp(localP, 0.0, 1.0) * 0.016
      ) * motionScale;

      vec2 baseUv = coverUv(uv, zoom, drift);
      vec3 coarse = texture2D(tex, baseUv).rgb;
      float lum = dot(coarse, vec3(0.299, 0.587, 0.114));

      // Deeper shadows shift slightly more as foreground; distant illuminated surfaces shift less
      float depth = mix(1.0, 0.28, smoothstep(0.16, 0.82, lum));
      vec2 parallax = vec2(-uMouse.x, uMouse.y) * 0.018 * depth * motionScale;

      vec2 finalUv = clamp(baseUv + parallax, 0.002, 0.998);
      vec3 col = texture2D(tex, finalUv).rgb;

      // Restrained studio amber highlight breath (90/9/1 discipline)
      float amberRim = smoothstep(0.58, 0.96, lum) * (0.032 + 0.016 * sin(time * 0.65)) * motionScale;
      col += vec3(0.85, 0.44, 0.14) * amberRim;
      return col;
    }

    float hash21(vec2 p) {
      p = fract(p * vec2(234.34, 435.345));
      p += dot(p, p + 34.23);
      return fract(p.x * p.y);
    }

    // Ultra-subtle slow tactical dust motes in muted amber & slate (2 depth layers)
    vec3 dustLayer(vec2 uv, float time, float scale, float speed, float parallaxAmp) {
      vec2 p = uv * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0) * scale;
      p.y -= time * speed;
      p.x += sin(time * 0.18 + p.y * 0.4) * 0.12 - uMouse.x * parallaxAmp;
      p.y += uMouse.y * parallaxAmp * 0.65;

      vec2 id = floor(p);
      vec2 f = fract(p) - 0.5;
      float n = hash21(id);
      if (n < 0.82) return vec3(0.0);

      vec2 jitter = vec2(hash21(id + 11.7) - 0.5, hash21(id + 27.3) - 0.5) * 0.58;
      float d = length(f - jitter);
      float radius = mix(0.018, 0.042, hash21(id + 5.1));
      float spark = smoothstep(radius, radius * 0.12, d);
      float twinkle = 0.55 + 0.45 * sin(time * (0.7 + n * 1.1) + n * 24.0);
      float isAmber = step(0.91, n);
      vec3 tint = mix(vec3(0.76, 0.79, 0.84), vec3(0.95, 0.54, 0.20), isAmber);
      return tint * spark * twinkle * mix(0.08, 0.19, isAmber);
    }

    void main() {
      float scaled = clamp(uProgress, 0.0, 3.0);
      float idx = floor(scaled);
      float frac = smoothstep(0.08, 0.92, fract(scaled));

      vec3 c0 = sampleVista(uTex0, vUv, clamp(scaled, 0.0, 1.0), uTime);
      vec3 c1 = sampleVista(uTex1, vUv, clamp(scaled - 1.0, 0.0, 1.0), uTime);
      vec3 c2 = sampleVista(uTex2, vUv, clamp(scaled - 2.0, 0.0, 1.0), uTime);
      vec3 c3 = sampleVista(uTex3, vUv, clamp(scaled - 2.5, 0.0, 1.0), uTime);

      vec3 col = c0;
      float mist = sin(frac * 3.14159265) * 0.068;
      vec3 amberMist = vec3(0.84, 0.42, 0.14);

      if (idx < 0.5) {
        col = mix(c0, c1, frac) + amberMist * mist;
      } else if (idx < 1.5) {
        col = mix(c1, c2, frac) + amberMist * mist;
      } else if (idx < 2.5) {
        col = mix(c2, c3, frac) + amberMist * mist;
      } else {
        col = c3;
      }

      // Faint dust motes (disabled under prefers-reduced-motion)
      if (uReduced < 0.5) {
        col += dustLayer(vUv, uTime, 7.5, 0.045, 0.18);
        col += dustLayer(vUv + 0.37, uTime, 12.5, 0.07, 0.30);
      }

      // Clean matte charcoal cinematic vignette for razor-sharp UI typography
      float dist = length((vUv - 0.5) * vec2(1.18, 1.04));
      float vignette = 1.0 - smoothstep(0.36, 1.05, dist) * 0.48;
      col *= vignette;

      // Subtle charcoal floor to prevent crushed blacks or neon bloom
      col = mix(vec3(0.024, 0.028, 0.036), col, 0.94);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const state = {
    initialized: false,
    webglActive: false,
    mode: 'webgl', // 'webgl' | 'css' | 'video' | 'glb'
    canvas: null,
    gl: null,
    program: null,
    uniforms: null,
    textures: [null, null, null, null],
    vistas: [],
    imageAspect: 16 / 9,
    rafId: null,
    startTime: 0,
    lastFrameMs: 0,
    targetProgress: 0, // 0..3
    smoothProgress: 0, // 0..3
    lockedChapter: null, // null | 0..3
    activeChapter: 0,
    targetMouseX: 0,
    targetMouseY: 0,
    smoothMouseX: 0,
    smoothMouseY: 0,
    chapterListeners: new Set(),
    cssLayers: []
  };

  function isReducedMotion() {
    return Boolean(mqlReduce && mqlReduce.matches);
  }

  function emitChapterChange(idx) {
    const clamped = Math.max(0, Math.min(3, Math.round(idx)));
    if (clamped === state.activeChapter) return;
    state.activeChapter = clamped;
    updateCssFallbackLayers();
    state.chapterListeners.forEach(fn => {
      try { fn(clamped); } catch {}
    });
  }

  function compileShader(gl, type, src) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createFallbackTex(gl) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const px = new Uint8Array([11, 13, 16, 255]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return tex;
  }

  function initWebGL(canvas, vistas) {
    let gl = null;
    try {
      gl = canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'default',
        preserveDrawingBuffer: false
      }) || canvas.getContext('experimental-webgl');
    } catch {
      return false;
    }
    if (!gl) return false;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return false;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return false;
    }

    gl.useProgram(program);

    const verts = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    state.gl = gl;
    state.program = program;
    state.uniforms = {
      uTex0: gl.getUniformLocation(program, 'uTex0'),
      uTex1: gl.getUniformLocation(program, 'uTex1'),
      uTex2: gl.getUniformLocation(program, 'uTex2'),
      uTex3: gl.getUniformLocation(program, 'uTex3'),
      uProgress: gl.getUniformLocation(program, 'uProgress'),
      uTime: gl.getUniformLocation(program, 'uTime'),
      uMouse: gl.getUniformLocation(program, 'uMouse'),
      uResolution: gl.getUniformLocation(program, 'uResolution'),
      uImageAspect: gl.getUniformLocation(program, 'uImageAspect'),
      uReduced: gl.getUniformLocation(program, 'uReduced')
    };

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    for (let i = 0; i < 4; i++) {
      const tex = createFallbackTex(gl);
      state.textures[i] = tex;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(state.uniforms[`uTex${i}`], i);
    }

    vistas.slice(0, 4).forEach((url, idx) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!state.gl) return;
        const g = state.gl;
        g.activeTexture(g.TEXTURE0 + idx);
        g.bindTexture(g.TEXTURE_2D, state.textures[idx]);
        g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img);
        if (idx === 0 && img.naturalWidth > 0 && img.naturalHeight > 0) {
          state.imageAspect = img.naturalWidth / img.naturalHeight;
        }
        if (isReducedMotion()) {
          renderOnce(performance.now());
        }
      };
      img.src = url;
    });

    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      stopLoop();
      activateCssFallback();
    });

    state.webglActive = true;
    state.mode = 'webgl';
    resizeCanvas();
    return true;
  }

  function resizeCanvas() {
    const canvas = state.canvas;
    const gl = state.gl;
    if (!canvas || !gl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(window.innerWidth * dpr));
    const h = Math.max(1, Math.round(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  function renderOnce(nowMs) {
    const gl = state.gl;
    const u = state.uniforms;
    if (!gl || !u || !state.webglActive) return;

    const dt = state.lastFrameMs ? Math.min(0.08, (nowMs - state.lastFrameMs) / 1000) : 0.016;
    state.lastFrameMs = nowMs;

    const reduced = isReducedMotion();
    const dampP = reduced ? 1 : (1 - Math.exp(-5.2 * dt));
    const dampM = reduced ? 1 : (1 - Math.exp(-4.5 * dt));

    const goalP = state.lockedChapter !== null ? state.lockedChapter : state.targetProgress;
    state.smoothProgress += (goalP - state.smoothProgress) * dampP;
    state.smoothMouseX += (state.targetMouseX - state.smoothMouseX) * dampM;
    state.smoothMouseY += (state.targetMouseY - state.smoothMouseY) * dampM;

    const elapsed = reduced ? 0 : (nowMs - state.startTime) * 0.001;

    gl.uniform1f(u.uProgress, state.smoothProgress);
    gl.uniform1f(u.uTime, elapsed);
    gl.uniform2f(u.uMouse, state.smoothMouseX, state.smoothMouseY);
    gl.uniform2f(u.uResolution, state.canvas.width, state.canvas.height);
    gl.uniform1f(u.uImageAspect, state.imageAspect);
    gl.uniform1f(u.uReduced, reduced ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function stopLoop() {
    if (state.rafId !== null) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function startLoop() {
    if (!state.webglActive || state.mode !== 'webgl') return;
    stopLoop();
    state.lastFrameMs = performance.now();
    if (isReducedMotion()) {
      renderOnce(performance.now());
      return;
    }
    const tick = now => {
      if (document.hidden || !state.webglActive) {
        state.rafId = null;
        return;
      }
      renderOnce(now);
      state.rafId = requestAnimationFrame(tick);
    };
    state.rafId = requestAnimationFrame(tick);
  }

  function buildCssFallback(container, vistas) {
    if (!container) return;
    container.innerHTML = vistas.slice(0, 4).map((url, idx) =>
      `<div class="stage-css-layer ${idx === 0 ? 'is-visible' : ''}" data-vista-idx="${idx}" style="background-image:url('${url}')"></div>`
    ).join('');
    state.cssLayers = Array.from(container.querySelectorAll('.stage-css-layer'));
  }

  function updateCssFallbackLayers() {
    if (!state.cssLayers.length) return;
    const activeIdx = state.lockedChapter !== null ? state.lockedChapter : state.activeChapter;
    state.cssLayers.forEach((layer, idx) => {
      layer.classList.toggle('is-visible', idx === activeIdx);
    });
  }

  function activateCssFallback() {
    state.webglActive = false;
    state.mode = 'css';
    const canvas = document.getElementById('tactikops-webgl-stage');
    const fallback = document.getElementById('stage-css-fallback');
    if (canvas) canvas.classList.add('hidden');
    if (fallback) fallback.classList.remove('hidden');
    updateCssFallbackLayers();
  }

  function mountFutureMediaSlot(cfg) {
    const slot = document.getElementById('hero-media-slot');
    if (!slot || !cfg) return false;

    if (cfg.type === 'video' && Array.isArray(cfg.videoSources) && cfg.videoSources.length > 0) {
      const sourcesHtml = cfg.videoSources
        .map(s => `<source src="${String(s.src || '')}" type="${String(s.type || '')}" />`)
        .join('');
      slot.innerHTML = `
        <video class="stage-media-slot-el" autoplay muted loop playsinline preload="metadata" poster="${String(cfg.poster || cfg.src || '')}">
          ${sourcesHtml}
        </video>
      `;
      slot.classList.remove('hidden');
      state.mode = 'video';
      return true;
    }

    if (cfg.type === 'glb' && cfg.glbSrc) {
      if (!window.customElements || !window.customElements.get('model-viewer')) {
        const modScript = document.createElement('script');
        modScript.type = 'module';
        modScript.src = 'https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js';
        document.head.appendChild(modScript);
      }
      slot.innerHTML = `
        <model-viewer
          src="${String(cfg.glbSrc)}"
          poster="${String(cfg.poster || cfg.src || '')}"
          alt="TactikOps 3D Stage"
          auto-rotate
          camera-controls
          disable-zoom
          interaction-prompt="none"
          class="stage-media-slot-el"
        ></model-viewer>
      `;
      slot.classList.remove('hidden');
      state.mode = 'glb';
      return true;
    }

    slot.classList.add('hidden');
    return false;
  }

  function computeScrollProgress() {
    const chapterIds = ['chapter-command', 'chapter-barracks', 'chapter-units', 'chapter-ops'];
    const sections = chapterIds
      .map(id => document.getElementById(id))
      .filter(el => el && !el.classList.contains('hidden') && el.offsetParent !== null);

    if (sections.length < 2) {
      return state.lockedChapter !== null ? state.lockedChapter : 0;
    }

    const viewMid = window.scrollY + window.innerHeight * 0.42;
    const centers = sections.map(el => el.offsetTop + Math.min(el.offsetHeight * 0.35, window.innerHeight * 0.45));

    if (viewMid <= centers[0]) return 0;
    const lastIdx = centers.length - 1;
    if (viewMid >= centers[lastIdx]) return lastIdx;

    for (let i = 0; i < lastIdx; i++) {
      if (viewMid >= centers[i] && viewMid <= centers[i + 1]) {
        const span = Math.max(1, centers[i + 1] - centers[i]);
        return i + (viewMid - centers[i]) / span;
      }
    }
    return 0;
  }

  function handleScroll() {
    if (state.lockedChapter !== null) return;
    const p = computeScrollProgress();
    state.targetProgress = Math.max(0, Math.min(3, p));
    emitChapterChange(Math.round(state.targetProgress));
    if (isReducedMotion() && state.webglActive) {
      renderOnce(performance.now());
    }
  }

  function bindInputs() {
    window.addEventListener('pointermove', e => {
      if (isReducedMotion() || e.pointerType !== 'mouse') return;
      state.targetMouseX = Math.max(-1, Math.min(1, (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2));
      state.targetMouseY = Math.max(-1, Math.min(1, (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2));
    }, { passive: true });

    window.addEventListener('pointerleave', () => {
      state.targetMouseX = 0;
      state.targetMouseY = 0;
    }, { passive: true });

    window.addEventListener('touchmove', e => {
      if (isReducedMotion() || !e.touches || !e.touches[0]) return;
      const t = e.touches[0];
      state.targetMouseX = Math.max(-1, Math.min(1, (t.clientX / Math.max(1, window.innerWidth) - 0.5) * 2));
      state.targetMouseY = Math.max(-1, Math.min(1, (t.clientY / Math.max(1, window.innerHeight) - 0.5) * 2));
    }, { passive: true });

    window.addEventListener('touchend', () => {
      state.targetMouseX = 0;
      state.targetMouseY = 0;
    }, { passive: true });

    if (typeof window.DeviceOrientationEvent !== 'undefined') {
      window.addEventListener('deviceorientation', e => {
        if (isReducedMotion()) return;
        if (typeof e.gamma === 'number' && typeof e.beta === 'number') {
          state.targetMouseX = Math.max(-1, Math.min(1, e.gamma / 30));
          state.targetMouseY = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
        }
      }, { passive: true });
    }

    let scrollTicking = false;
    window.addEventListener('scroll', () => {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(() => {
        scrollTicking = false;
        handleScroll();
      });
    }, { passive: true });

    window.addEventListener('resize', () => {
      resizeCanvas();
      handleScroll();
      if (isReducedMotion() && state.webglActive) {
        renderOnce(performance.now());
      }
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopLoop();
      } else if (state.webglActive && state.mode === 'webgl') {
        startLoop();
      }
    });

    if (mqlReduce && typeof mqlReduce.addEventListener === 'function') {
      mqlReduce.addEventListener('change', () => {
        if (isReducedMotion()) {
          stopLoop();
          activateCssFallback();
        } else if (state.canvas && state.vistas.length) {
          const fallback = document.getElementById('stage-css-fallback');
          if (state.gl) {
            state.webglActive = true;
            state.mode = 'webgl';
            state.canvas.classList.remove('hidden');
            if (fallback) fallback.classList.add('hidden');
            startLoop();
          }
        }
      });
    }
  }

  function buildCalmDashboardBackdrop(container, primaryUrl) {
    if (!container) return;
    const safeUrl = String(primaryUrl || 'assets/art/vista-command.webp?v=tactikops25');
    container.innerHTML = `<div class="stage-css-layer is-visible is-calm-dashboard" data-vista-idx="0" style="background-image:url('${safeUrl}')"></div>`;
    state.cssLayers = Array.from(container.querySelectorAll('.stage-css-layer'));
  }

  function init(options = {}) {
    const wantWebGL = Boolean(options && options.enableWebGL);
    const data = window.TACTIKOPS_DATA || {};
    const cfg = data.HERO_MEDIA_CONFIG || {};
    const ver = data.ASSET_VERSION || 'tactikops25';
    const vistas = Array.isArray(cfg.vistas) && cfg.vistas.length >= 4
      ? cfg.vistas
      : [
          `assets/art/vista-command.webp?v=${ver}`,
          `assets/art/vista-barracks.webp?v=${ver}`,
          `assets/art/vista-vault.webp?v=${ver}`,
          `assets/art/vista-warroom.webp?v=${ver}`
        ];
    state.vistas = vistas;

    const backdrop = document.getElementById('stage-backdrop');
    const fallbackEl = document.getElementById('stage-css-fallback');
    const canvas = document.getElementById('tactikops-webgl-stage');
    state.canvas = canvas;

    // Dashboard-First Mode (/): Calm matte vista-command.webp ONLY — ZERO WebGL context, ZERO rAF loop!
    if (!wantWebGL) {
      stopLoop();
      state.webglActive = false;
      state.mode = 'calm';
      if (backdrop) backdrop.classList.add('is-calm-dashboard');
      if (canvas) canvas.classList.add('hidden');
      if (fallbackEl) {
        buildCalmDashboardBackdrop(fallbackEl, vistas[0]);
        fallbackEl.classList.remove('hidden');
      }
      return;
    }

    // Showcase Mode (/?view=showcase): Full v20 Vanilla WebGL Cinematic Stage
    if (backdrop) backdrop.classList.remove('is-calm-dashboard');

    if (state.initialized && state.gl) {
      state.webglActive = true;
      state.mode = 'webgl';
      if (canvas) canvas.classList.remove('hidden');
      if (fallbackEl) fallbackEl.classList.add('hidden');
      resizeCanvas();
      handleScroll();
      startLoop();
      return;
    }

    if (!state.initialized) {
      state.initialized = true;
      state.startTime = performance.now();
      buildCssFallback(fallbackEl, vistas);

      // Ready for future Blender MP4 / GLB swap via HERO_MEDIA_CONFIG.type
      if (mountFutureMediaSlot(cfg)) {
        if (canvas) canvas.classList.add('hidden');
        if (fallbackEl) fallbackEl.classList.add('hidden');
        bindInputs();
        return;
      }

      bindInputs();
    } else {
      buildCssFallback(fallbackEl, vistas);
    }

    if (!canvas || isReducedMotion() || !initWebGL(canvas, vistas)) {
      activateCssFallback();
    } else {
      canvas.classList.remove('hidden');
      if (fallbackEl) fallbackEl.classList.add('hidden');
      handleScroll();
      startLoop();
    }
  }

  function enableShowcaseStage() {
    init({ enableWebGL: true });
  }

  function setCalmDashboardMode() {
    stopLoop();
    state.webglActive = false;
    state.mode = 'calm';
    const data = window.TACTIKOPS_DATA || {};
    const ver = data.ASSET_VERSION || 'tactikops25';
    const primaryUrl = (state.vistas && state.vistas[0]) || `assets/art/vista-command.webp?v=${ver}`;
    const backdrop = document.getElementById('stage-backdrop');
    const canvas = document.getElementById('tactikops-webgl-stage');
    const fallbackEl = document.getElementById('stage-css-fallback');
    if (backdrop) backdrop.classList.add('is-calm-dashboard');
    if (canvas) canvas.classList.add('hidden');
    if (fallbackEl) {
      buildCalmDashboardBackdrop(fallbackEl, primaryUrl);
      fallbackEl.classList.remove('hidden');
    }
  }

  function setChapter(idx) {
    const clamped = Math.max(0, Math.min(3, Number(idx) || 0));
    state.targetProgress = clamped;
    emitChapterChange(clamped);
    if (isReducedMotion() && state.webglActive) {
      renderOnce(performance.now());
    }
  }

  function setLockedChapter(idxOrNull) {
    if (idxOrNull === null || idxOrNull === undefined) {
      state.lockedChapter = null;
      handleScroll();
      return;
    }
    const clamped = Math.max(0, Math.min(3, Number(idxOrNull) || 0));
    state.lockedChapter = clamped;
    state.targetProgress = clamped;
    emitChapterChange(clamped);
    if (isReducedMotion() && state.webglActive) {
      renderOnce(performance.now());
    }
  }

  function onChapterChange(fn) {
    if (typeof fn === 'function') state.chapterListeners.add(fn);
    return () => state.chapterListeners.delete(fn);
  }

  return {
    init,
    enableShowcaseStage,
    setCalmDashboardMode,
    setChapter,
    setLockedChapter,
    onChapterChange,
    getActiveChapter: () => state.activeChapter,
    isWebGLActive: () => state.webglActive,
    getMode: () => state.mode
  };
})();
