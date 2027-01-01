/* =====================================================================
   TactikOps — AAA Kinetic Motion & Tactile Engine (js/motion.js)
   GPU-Only (transform / opacity) • Linear & Game-Studio Easing
   Respects prefers-reduced-motion • Zero Sound • Zero Neon Slop
   ===================================================================== */
'use strict';

window.TACTIKOPS_MOTION = (() => {
  const mqlReduce = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  const mqlFinePointer = window.matchMedia
    ? window.matchMedia('(hover: hover) and (pointer: fine)')
    : null;

  const counterMemory = new Map();
  const activeRafs = new WeakMap();
  let pillResizeBound = false;
  let tiltBound = false;

  function isReducedMotion() {
    return Boolean(mqlReduce && mqlReduce.matches);
  }

  function isFinePointer() {
    return Boolean(mqlFinePointer && mqlFinePointer.matches);
  }

  // -------------------------------------------------------------------
  // 1. STAGGERED REVEAL (GPU transform/opacity with crisp 40ms stagger)
  // -------------------------------------------------------------------
  function reveal(container, selector = '.kinetic-item, .goal-card, .unit-showcase-card, .topup-route-row, .upcoming-card, .plan-card, .war-member-card, .pro-instant-row, .visual-loop-card') {
    const root = typeof container === 'string' ? document.querySelector(container) : container;
    if (!root) return;
    const nodes = root.querySelectorAll(selector);
    if (!nodes.length) return;

    if (isReducedMotion()) {
      nodes.forEach(el => {
        el.classList.remove('is-reveal-pending');
        el.classList.add('is-revealed');
        el.style.removeProperty('--stagger-idx');
      });
      return;
    }

    nodes.forEach((el, idx) => {
      const cappedIdx = Math.min(idx, 10);
      el.style.setProperty('--stagger-idx', String(cappedIdx));
      el.classList.remove('is-revealed');
      el.classList.add('is-reveal-pending');
    });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        nodes.forEach(el => {
          el.classList.remove('is-reveal-pending');
          el.classList.add('is-revealed');
        });
      });
    });
  }

  // -------------------------------------------------------------------
  // 2. SMOOTH rAF ROLLING NUMBER COUNTERS (Ease-Out Cubic)
  // -------------------------------------------------------------------
  function rollCounter(el, targetVal, opts = {}) {
    if (!el) return;
    const target = Number(targetVal);
    if (!Number.isFinite(target)) return;

    const key = opts.key || el.getAttribute('data-roll-key') || el.id || null;
    const formatter = typeof opts.format === 'function'
      ? opts.format
      : v => Math.round(v).toLocaleString('en-US');

    const prevRaf = activeRafs.get(el);
    if (prevRaf) {
      cancelAnimationFrame(prevRaf);
      activeRafs.delete(el);
    }

    const from = key && counterMemory.has(key)
      ? counterMemory.get(key)
      : (Number.isFinite(opts.from) ? opts.from : (target > 0 ? target * 0.72 : 0));

    if (key) counterMemory.set(key, target);

    if (isReducedMotion() || Math.abs(target - from) < 0.0005) {
      el.textContent = formatter(target);
      return;
    }

    const duration = Math.max(180, Math.min(620, Number(opts.duration) || 380));
    const startTs = performance.now();

    function step(now) {
      const t = Math.min(1, (now - startTs) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = from + (target - from) * eased;
      el.textContent = formatter(t >= 1 ? target : current);
      if (t < 1) {
        const id = requestAnimationFrame(step);
        activeRafs.set(el, id);
      } else {
        activeRafs.delete(el);
      }
    }

    const id = requestAnimationFrame(step);
    activeRafs.set(el, id);
  }

  function hydrateCounters(container) {
    const root = typeof container === 'string' ? document.querySelector(container) : (container || document);
    if (!root) return;
    const nodes = root.querySelectorAll('[data-roll-val]');
    nodes.forEach(el => {
      const rawVal = Number(el.getAttribute('data-roll-val'));
      if (!Number.isFinite(rawVal)) return;
      const key = el.getAttribute('data-roll-key') || undefined;
      const prefix = el.getAttribute('data-roll-prefix') || '';
      const suffix = el.getAttribute('data-roll-suffix') || '';
      const dec = Math.max(0, Math.min(4, parseInt(el.getAttribute('data-roll-dec') || '0', 10) || 0));
      const signed = el.getAttribute('data-roll-signed') === '1';

      rollCounter(el, rawVal, {
        key,
        format: v => {
          const sign = signed ? (v > 0.0005 ? '+' : (v < -0.0005 ? '-' : '')) : (v < -0.0005 ? '-' : '');
          const absV = Math.abs(v);
          const numStr = dec > 0
            ? absV.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })
            : Math.round(absV).toLocaleString('en-US');
          return `${sign}${prefix}${numStr}${suffix}`;
        }
      });
    });
  }

  // -------------------------------------------------------------------
  // 3. SLIDING ACTIVE TAB PILL (100% GPU transform: translate3d + scaleX)
  // -------------------------------------------------------------------
  function updateSlidingPill(navId = 'primary-tool-switcher', pillId = 'tool-tab-pill') {
    const nav = document.getElementById(navId);
    const pill = document.getElementById(pillId);
    if (!nav || !pill) return;

    const activeBtn = nav.querySelector('.tool-tab-btn.is-active:not(.hidden)');
    if (!activeBtn) {
      pill.style.opacity = '0';
      return;
    }

    const navRect = nav.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    if (navRect.width < 10 || btnRect.width < 10) {
      pill.style.opacity = '0';
      return;
    }

    const x = btnRect.left - navRect.left;
    const scaleX = Math.max(0.01, btnRect.width / navRect.width);
    pill.style.opacity = '1';
    pill.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scaleX(${scaleX.toFixed(5)})`;

    if (!pillResizeBound) {
      pillResizeBound = true;
      window.addEventListener('resize', () => {
        requestAnimationFrame(() => updateSlidingPill(navId, pillId));
      }, { passive: true });
    }
  }

  // -------------------------------------------------------------------
  // 4. POINTER-FINE SUBTLE 3D CARD TILT (Max +/-3deg, GPU transform)
  // -------------------------------------------------------------------
  const TILT_SELECTOR = '.goal-card, .unit-showcase-card, .upcoming-card, .visual-loop-card, .topup-route-row.is-best';

  function initPointerTilt() {
    if (tiltBound) return;
    tiltBound = true;

    let currentCard = null;

    document.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || isReducedMotion() || !isFinePointer()) return;
      const card = e.target && typeof e.target.closest === 'function'
        ? e.target.closest(TILT_SELECTOR)
        : null;

      if (currentCard && currentCard !== card) {
        currentCard.style.removeProperty('--tilt-rx');
        currentCard.style.removeProperty('--tilt-ry');
        currentCard.classList.remove('is-tilting');
        currentCard = null;
      }

      if (!card) return;
      currentCard = card;
      const rect = card.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;

      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      const rx = (-ny * 2.8).toFixed(2);
      const ry = (nx * 3.2).toFixed(2);

      card.classList.add('is-tilting');
      card.style.setProperty('--tilt-rx', `${rx}deg`);
      card.style.setProperty('--tilt-ry', `${ry}deg`);
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      if (currentCard) {
        currentCard.style.removeProperty('--tilt-rx');
        currentCard.style.removeProperty('--tilt-ry');
        currentCard.classList.remove('is-tilting');
        currentCard = null;
      }
    }, { passive: true });

    window.addEventListener('blur', () => {
      if (currentCard) {
        currentCard.style.removeProperty('--tilt-rx');
        currentCard.style.removeProperty('--tilt-ry');
        currentCard.classList.remove('is-tilting');
        currentCard = null;
      }
    });
  }

  // -------------------------------------------------------------------
  // 5. ANIMATED RADIAL SVG GAUGE HELPER (MQS 0-100 & Cap Gauges)
  // -------------------------------------------------------------------
  function hydrateRadialGauges(container) {
    const root = typeof container === 'string' ? document.querySelector(container) : (container || document);
    if (!root) return;
    const rings = root.querySelectorAll('[data-gauge-target]');
    rings.forEach(circle => {
      const targetOffset = circle.getAttribute('data-gauge-target');
      const startOffset = circle.getAttribute('data-gauge-start');
      if (targetOffset === null) return;
      if (isReducedMotion()) {
        circle.style.strokeDashoffset = targetOffset;
        return;
      }
      if (startOffset !== null) {
        circle.style.transition = 'none';
        circle.style.strokeDashoffset = startOffset;
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            circle.style.transition = 'stroke-dashoffset 520ms cubic-bezier(0.16, 1, 0.3, 1)';
            circle.style.strokeDashoffset = targetOffset;
          });
        });
      } else {
        circle.style.strokeDashoffset = targetOffset;
      }
    });
  }

  function hydrateAnimatedBars(container) {
    const root = typeof container === 'string' ? document.querySelector(container) : (container || document);
    if (!root) return;
    const bars = root.querySelectorAll('[data-bar-scale]');
    bars.forEach((bar, idx) => {
      const scale = Math.max(0.02, Math.min(1, Number(bar.getAttribute('data-bar-scale')) || 0));
      if (isReducedMotion()) {
        bar.style.transform = `scaleX(${scale.toFixed(4)})`;
        return;
      }
      bar.style.transition = 'none';
      bar.style.transform = 'scaleX(0.02)';
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const delay = Math.min(idx * 45, 240);
          bar.style.transition = `transform 460ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`;
          bar.style.transform = `scaleX(${scale.toFixed(4)})`;
        });
      });
    });
  }

  function init() {
    initPointerTilt();
  }

  return {
    init,
    isReducedMotion,
    isFinePointer,
    reveal,
    rollCounter,
    hydrateCounters,
    updateSlidingPill,
    hydrateRadialGauges,
    hydrateAnimatedBars
  };
})();
