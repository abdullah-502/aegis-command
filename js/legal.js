/* =====================================================================
   TactikOps — Standalone Legal Pages Bilingual Engine (js/legal.js)
   Syncs with tactikops_lang_v1 • Zero Language Leakage • 100% Silent
   ===================================================================== */
'use strict';

(function () {
  const STORAGE_LANG = 'tactikops_lang_v1';

  function normalizeLang(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'ar' || s.startsWith('ar-')) return 'ar';
    if (s === 'en' || s.startsWith('en-')) return 'en';
    return null;
  }

  function detectLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = normalizeLang(params.get('lang'));
      if (q) {
        try { localStorage.setItem(STORAGE_LANG, q); } catch {}
        return q;
      }
    } catch {}
    try {
      const saved = normalizeLang(localStorage.getItem(STORAGE_LANG));
      if (saved) return saved;
    } catch {}
    const langs = (Array.isArray(navigator.languages) && navigator.languages.length)
      ? navigator.languages
      : [navigator.language || 'ar'];
    return String(langs[0] || '').toLowerCase().startsWith('ar') ? 'ar' : 'en';
  }

  let currentLang = detectLang();

  function applyLang(lang) {
    currentLang = normalizeLang(lang) || 'ar';
    try { localStorage.setItem(STORAGE_LANG, currentLang); } catch {}
    const isAr = currentLang === 'ar';

    document.documentElement.lang = isAr ? 'ar' : 'en';
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';

    const body = document.body;
    if (body) {
      const title = isAr ? body.getAttribute('data-title-ar') : body.getAttribute('data-title-en');
      const desc = isAr ? body.getAttribute('data-desc-ar') : body.getAttribute('data-desc-en');
      if (title) document.title = title;
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc && desc) metaDesc.setAttribute('content', desc);
    }

    document.querySelectorAll('[data-lang-block]').forEach(el => {
      const blockLang = el.getAttribute('data-lang-block');
      el.classList.toggle('hidden', blockLang !== currentLang);
    });

    document.querySelectorAll('[data-ar][data-en]').forEach(el => {
      el.textContent = isAr ? el.getAttribute('data-ar') : el.getAttribute('data-en');
    });

    const btnAr = document.getElementById('lang-btn-ar');
    const btnEn = document.getElementById('lang-btn-en');
    if (btnAr) {
      btnAr.classList.toggle('is-active', isAr);
      btnAr.setAttribute('aria-pressed', String(isAr));
    }
    if (btnEn) {
      btnEn.classList.toggle('is-active', !isAr);
      btnEn.setAttribute('aria-pressed', String(!isAr));
    }
  }

  window.switchLegalLanguage = function (lang) {
    applyLang(lang);
  };

  window.addEventListener('DOMContentLoaded', () => {
    applyLang(currentLang);
  });
})();
