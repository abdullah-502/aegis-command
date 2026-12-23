/* =====================================================================
   TactikOps — Smart Top-Up Comparator V1 (js/topup.js)
   100% Clean Legal Routes • Bilingual AR/EN • Local-Only (Zero GPS)
   Exact Monthly Cashback Cap Math • Auto-Sorted Best Value #1
   ===================================================================== */
'use strict';

window.TACTIKOPS_TOPUP = (() => {
  const STORAGE_KEY = 'tactikops_topup_v1';

  const COUNTRIES = [
    {
      code: 'SA',
      currency: 'SAR',
      fxToLocal: 3.75,
      decimals: 2,
      vatRate: 0.15,
      name: { ar: 'السعودية (SAR • ضريبة 15%)', en: 'Saudi Arabia (SAR • 15% VAT)' },
      shortName: { ar: 'السعودية', en: 'Saudi Arabia' }
    },
    {
      code: 'AE',
      currency: 'AED',
      fxToLocal: 3.6725,
      decimals: 2,
      vatRate: 0.05,
      name: { ar: 'الإمارات (AED • ضريبة 5%)', en: 'UAE (AED • 5% VAT)' },
      shortName: { ar: 'الإمارات', en: 'UAE' }
    },
    {
      code: 'KW',
      currency: 'KWD',
      fxToLocal: 0.307,
      decimals: 3,
      vatRate: 0,
      name: { ar: 'الكويت (KWD)', en: 'Kuwait (KWD)' },
      shortName: { ar: 'الكويت', en: 'Kuwait' }
    },
    {
      code: 'US',
      currency: 'USD',
      fxToLocal: 1.0,
      decimals: 2,
      vatRate: 0,
      name: { ar: 'أمريكا (USD)', en: 'United States (USD)' },
      shortName: { ar: 'أمريكا', en: 'United States' }
    },
    {
      code: 'EU',
      currency: 'EUR',
      fxToLocal: 0.92,
      decimals: 2,
      vatRate: 0.20,
      name: { ar: 'أوروبا (EUR • ضريبة ~20%)', en: 'Europe (EUR • ~20% VAT)' },
      shortName: { ar: 'أوروبا', en: 'Europe' }
    },
    {
      code: 'EG',
      currency: 'EGP',
      fxToLocal: 49.5,
      decimals: 2,
      vatRate: 0.14,
      name: { ar: 'مصر (EGP • ضريبة 14%)', en: 'Egypt (EGP • 14% VAT)' },
      shortName: { ar: 'مصر', en: 'Egypt' }
    }
  ];

  const DEVICES = [
    { id: 'ios', label: { ar: 'iOS App Store', en: 'iOS App Store' }, storeName: { ar: 'App Store', en: 'App Store' } },
    { id: 'android', label: { ar: 'Android Google Play', en: 'Android Google Play' }, storeName: { ar: 'Google Play', en: 'Google Play' } },
    { id: 'huawei', label: { ar: 'Huawei AppGallery', en: 'Huawei AppGallery' }, storeName: { ar: 'AppGallery', en: 'AppGallery' } },
    { id: 'pc', label: { ar: 'PC / Web', en: 'PC / Web' }, storeName: { ar: 'متجر PC الرسمي', en: 'Official PC Store' } }
  ];

  const PACK_PRESETS = [4.99, 9.99, 19.99, 49.99, 99.99];

  const CARD_PRESETS = [
    {
      id: 'standard',
      cashbackPct: 0,
      capSar: 0,
      fxFeePct: 2.5,
      label: {
        ar: 'بطاقة عادية (0% كاش باك + 2.5% رسوم دولية)',
        en: 'Standard Card (0% cashback + 2.5% FX fee)'
      }
    },
    {
      id: 'gamer',
      cashbackPct: 10,
      capSar: 100,
      fxFeePct: 2.0,
      label: {
        ar: 'بطاقة ألعاب/قيمرز (10% كاش باك، سقف 100 ر.س/شهر، 2% رسوم دولية — تقديري قابل للتعديل)',
        en: 'Gamer Card (10% cashback, 100 SAR/mo cap, 2% FX fee — est., editable)'
      }
    },
    {
      id: 'travel',
      cashbackPct: 0,
      capSar: 0,
      fxFeePct: 0,
      label: {
        ar: 'بطاقة سفر/بنك رقمي (0% رسوم دولية)',
        en: 'Travel / Digital Bank Card (0% FX fee)'
      }
    },
    {
      id: 'custom',
      cashbackPct: null,
      capSar: null,
      fxFeePct: null,
      label: {
        ar: 'مخصص (تعديل النسب والسقف بحرية)',
        en: 'Custom (edit cashback, cap & FX fee)'
      }
    }
  ];

  function t(key, vars) {
    return window.TACTIKOPS_I18N ? window.TACTIKOPS_I18N.t(key, vars) : key;
  }

  function getLang() {
    return window.TACTIKOPS_I18N ? window.TACTIKOPS_I18N.getLang() : 'ar';
  }

  function L(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    const lang = getLang();
    return obj[lang] !== undefined ? obj[lang] : (obj.ar || obj.en || '');
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function safeNum(val, fallback, min, max) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function getCountry(code) {
    return COUNTRIES.find(c => c.code === code) || COUNTRIES[0];
  }

  function getDevice(id) {
    return DEVICES.find(d => d.id === id) || DEVICES[0];
  }

  function convertSarCapToCountry(capSar, country) {
    if (!capSar || capSar <= 0) return 0;
    if (country.code === 'SA') return capSar;
    const raw = (capSar / 3.75) * country.fxToLocal;
    return country.decimals === 3 ? Math.round(raw * 10) / 10 : Math.round(raw);
  }

  function defaultState() {
    return {
      country: 'SA',
      device: 'ios',
      packPreset: '49.99', // '4.99' | '9.99' | '19.99' | '49.99' | '99.99' | 'custom'
      customPackUsd: 49.99,
      monthlyCount: 4,
      cardPreset: 'gamer',
      cashbackPct: 10,
      cashbackCapLocal: 100,
      fxFeePct: 2.0,
      webBonusPct: 5.0,
      voucherDiscountPct: 2.5
    };
  }

  function loadState() {
    const def = defaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      const merged = { ...def, ...p };
      if (!COUNTRIES.some(c => c.code === merged.country)) merged.country = def.country;
      if (!DEVICES.some(d => d.id === merged.device)) merged.device = def.device;
      const validPresets = [...PACK_PRESETS.map(String), 'custom'];
      if (!validPresets.includes(String(merged.packPreset))) merged.packPreset = def.packPreset;
      merged.packPreset = String(merged.packPreset);
      merged.customPackUsd = safeNum(merged.customPackUsd, 49.99, 0.99, 10000);
      merged.monthlyCount = Math.round(safeNum(merged.monthlyCount, 4, 1, 20));
      if (!CARD_PRESETS.some(c => c.id === merged.cardPreset)) merged.cardPreset = def.cardPreset;
      merged.cashbackPct = safeNum(merged.cashbackPct, def.cashbackPct, 0, 50);
      merged.cashbackCapLocal = safeNum(merged.cashbackCapLocal, def.cashbackCapLocal, 0, 1000000);
      merged.fxFeePct = safeNum(merged.fxFeePct, def.fxFeePct, 0, 25);
      merged.webBonusPct = safeNum(merged.webBonusPct, def.webBonusPct, 0, 50);
      merged.voucherDiscountPct = safeNum(merged.voucherDiscountPct, def.voucherDiscountPct, 0, 50);
      return merged;
    } catch {
      return def;
    }
  }

  let st = loadState();
  let lastComputed = null;

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch {}
  }

  function fmtMoney(amount, country) {
    const n = Number(amount);
    const safe = Number.isFinite(n) ? n : 0;
    const dec = country ? country.decimals : 2;
    const formatted = safe.toLocaleString('en-US', {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec
    });
    return `${formatted} ${country.currency}`;
  }

  function fmtSignedMoney(amount, country) {
    const n = Number(amount);
    const safe = Number.isFinite(n) ? n : 0;
    const sign = safe > 0.0005 ? '+' : (safe < -0.0005 ? '-' : '');
    const dec = country ? country.decimals : 2;
    const formatted = Math.abs(safe).toLocaleString('en-US', {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec
    });
    return `${sign}${formatted} ${country.currency}`;
  }

  function fmtRatio(val) {
    const n = Number(val);
    const safe = Number.isFinite(n) ? n : 0;
    return safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // Exact capped monthly cashback per transaction
  function computeCashback(grossLocal, monthlyCount, cashbackPct, cashbackCapLocal) {
    if (cashbackPct <= 0 || grossLocal <= 0 || monthlyCount <= 0) {
      return { perTx: 0, monthlyTotal: 0, capReached: false };
    }
    const uncappedMonthly = grossLocal * monthlyCount * (cashbackPct / 100);
    let actualMonthly = uncappedMonthly;
    let capReached = false;
    if (cashbackCapLocal > 0 && uncappedMonthly > cashbackCapLocal + 0.0001) {
      actualMonthly = cashbackCapLocal;
      capReached = true;
    }
    return {
      perTx: actualMonthly / monthlyCount,
      monthlyTotal: actualMonthly,
      capReached
    };
  }

  function computeAllRoutes() {
    const country = getCountry(st.country);
    const device = getDevice(st.device);
    const packUsd = st.packPreset === 'custom'
      ? safeNum(st.customPackUsd, 49.99, 0.99, 10000)
      : safeNum(st.packPreset, 49.99, 0.99, 10000);
    const monthlyCount = Math.round(safeNum(st.monthlyCount, 4, 1, 20));
    const baseLocal = packUsd * country.fxToLocal;
    const taxMultiplier = 1 + country.vatRate;
    const baseGrossLocal = baseLocal * taxMultiplier;

    const webBonusMult = 1 + (safeNum(st.webBonusPct, 5, 0, 50) / 100);
    const voucherDiscMult = Math.max(0.1, 1 - (safeNum(st.voucherDiscountPct, 2.5, 0, 50) / 100));
    const cardFxRate = safeNum(st.fxFeePct, 0, 0, 25) / 100;
    const cardCbPct = safeNum(st.cashbackPct, 0, 0, 50);
    const cardCbCap = safeNum(st.cashbackCapLocal, 0, 0, 1000000);

    // Route 4: Baseline Reference (Official In-App Store + Standard Card: 0% cashback, 2.5% FX fee)
    const baselineFxLocal = baseGrossLocal * 0.025;
    const baselineNetLocal = baseGrossLocal + baselineFxLocal;
    const baselineEffectiveLocal = baselineNetLocal;

    function buildRoute(opts) {
      const grossLocal = opts.grossLocal;
      const fxLocal = grossLocal * opts.fxRate;
      const cb = computeCashback(grossLocal, monthlyCount, opts.cbPct, opts.cbCap);
      const netCostLocal = Math.max(0.01, grossLocal + fxLocal - cb.perTx);
      const valueMult = opts.valueMult || 1;
      const effectiveCostLocal = netCostLocal / valueMult;
      const valuePerLocalUnit = (baseGrossLocal * valueMult) / netCostLocal;
      const valuePerUsdPaid = (packUsd * valueMult) / (netCostLocal / country.fxToLocal);

      const savingsPerTx = baselineEffectiveLocal - effectiveCostLocal;
      const savingsMonthly = savingsPerTx * monthlyCount;
      const savingsAnnual = savingsMonthly * 12;

      return {
        id: opts.id,
        title: opts.title,
        subtitle: opts.subtitle,
        safetyBadge: opts.safetyBadge,
        safetyKind: opts.safetyKind,
        isBaseline: Boolean(opts.isBaseline),
        grossLocal,
        fxLocal,
        cashbackPerTx: cb.perTx,
        cashbackMonthly: cb.monthlyTotal,
        capReached: cb.capReached,
        netCostLocal,
        effectiveCostLocal,
        valueMult,
        valuePerLocalUnit,
        valuePerUsdPaid,
        savingsPerTx,
        savingsMonthly,
        savingsAnnual,
        bonusPct: opts.bonusPct || 0,
        discountPct: opts.discountPct || 0
      };
    }

    const storeLabel = L(device.storeName);

    const routes = [
      buildRoute({
        id: 'web_official',
        title: t('topup.routeWebTitle'),
        subtitle: t('topup.routeWebSub', { bonus: st.webBonusPct }),
        safetyBadge: t('topup.safetyOfficial'),
        safetyKind: 'official',
        grossLocal: baseGrossLocal,
        fxRate: cardFxRate,
        cbPct: cardCbPct,
        cbCap: cardCbCap,
        valueMult: webBonusMult,
        bonusPct: st.webBonusPct
      }),
      buildRoute({
        id: 'voucher',
        title: t('topup.routeVoucherTitle'),
        subtitle: t('topup.routeVoucherSub', { disc: st.voucherDiscountPct }),
        safetyBadge: t('topup.safetyVoucher'),
        safetyKind: 'voucher',
        grossLocal: baseGrossLocal * voucherDiscMult,
        fxRate: cardFxRate,
        cbPct: cardCbPct,
        cbCap: cardCbCap,
        valueMult: 1,
        discountPct: st.voucherDiscountPct
      }),
      buildRoute({
        id: 'inapp_card',
        title: t('topup.routeInAppTitle', { store: storeLabel }),
        subtitle: t('topup.routeInAppSub', { country: L(country.shortName) }),
        safetyBadge: t('topup.safetyOfficial'),
        safetyKind: 'official',
        grossLocal: baseGrossLocal,
        fxRate: cardFxRate,
        cbPct: cardCbPct,
        cbCap: cardCbCap,
        valueMult: 1
      }),
      buildRoute({
        id: 'baseline',
        title: t('topup.routeBaselineTitle', { store: storeLabel }),
        subtitle: t('topup.routeBaselineSub'),
        safetyBadge: t('topup.safetyBaseline'),
        safetyKind: 'baseline',
        isBaseline: true,
        grossLocal: baseGrossLocal,
        fxRate: 0.025,
        cbPct: 0,
        cbCap: 0,
        valueMult: 1
      })
    ];

    // Stable auto-sort: lowest effectiveCostLocal first (#1 Best Value)
    routes.sort((a, b) => {
      const diff = a.effectiveCostLocal - b.effectiveCostLocal;
      if (Math.abs(diff) > 0.0001) return diff;
      const tieOrder = { web_official: 0, voucher: 1, inapp_card: 2, baseline: 3 };
      return (tieOrder[a.id] ?? 9) - (tieOrder[b.id] ?? 9);
    });

    return {
      country,
      device,
      packUsd,
      monthlyCount,
      routes,
      best: routes[0],
      baseline: routes.find(r => r.isBaseline) || routes[routes.length - 1]
    };
  }

  function render() {
    const root = document.getElementById('topup-root');
    if (!root) return;

    const data = computeAllRoutes();
    lastComputed = data;
    const { country, packUsd, monthlyCount, routes, best } = data;
    const isAr = getLang() === 'ar';

    // Country options
    const countryOpts = COUNTRIES.map(c =>
      `<option value="${c.code}" ${c.code === st.country ? 'selected' : ''}>${esc(L(c.name))}</option>`
    ).join('');

    // Device buttons
    const deviceBtns = DEVICES.map(d => {
      const active = d.id === st.device;
      return `<button type="button" onclick="TACTIKOPS_TOPUP.setDevice('${d.id}')" class="day-pick-btn ${active ? 'is-active' : ''}">${esc(L(d.label))}</button>`;
    }).join('');

    // Pack buttons
    const packBtns = PACK_PRESETS.map(p => {
      const active = st.packPreset === String(p);
      return `<button type="button" onclick="TACTIKOPS_TOPUP.setPackPreset('${p}')" class="tier-btn mono-num ${active ? 'is-active' : ''}">$${p.toFixed(2)}</button>`;
    }).join('') + `<button type="button" onclick="TACTIKOPS_TOPUP.setPackPreset('custom')" class="tier-btn ${st.packPreset === 'custom' ? 'is-active' : ''}">${esc(t('topup.customPackBtn'))}</button>`;

    // Card preset buttons
    const cardBtns = CARD_PRESETS.map(cp => {
      const active = cp.id === st.cardPreset;
      return `<button type="button" onclick="TACTIKOPS_TOPUP.setCardPreset('${cp.id}')" class="topup-card-preset ${active ? 'is-active' : ''}">${esc(L(cp.label))}</button>`;
    }).join('');

    // Routes cards HTML
    const routesHtml = routes.map((r, idx) => {
      const isBest = idx === 0;
      const rankNum = idx + 1;
      const savingsClass = r.savingsPerTx > 0.005 ? 'text-emerald-300' : (r.savingsPerTx < -0.005 ? 'text-rose-300' : 'text-slate-400');

      const badgeHtml = isBest
        ? `<span class="topup-badge-best mono-num">#1 • ${esc(t('topup.bestBadge'))}</span>`
        : `<span class="mono-num text-xs font-extrabold px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/12 text-slate-300">#${rankNum}</span>`;

      const safetyCls = r.safetyKind === 'official'
        ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300'
        : r.safetyKind === 'voucher'
          ? 'bg-sky-500/12 border-sky-500/35 text-sky-300'
          : 'bg-white/[0.05] border-white/15 text-slate-300';

      const capBadge = r.capReached
        ? `<span class="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200">${esc(t('topup.capReachedBadge'))}</span>`
        : '';

      const bonusNote = r.bonusPct > 0
        ? `<span class="text-xs text-accent-2 font-bold">${esc(t('topup.effectiveAfterBonus', { val: fmtMoney(r.effectiveCostLocal, country), pct: r.bonusPct }))}</span>`
        : '';

      return `
        <div class="topup-route-card ${isBest ? 'is-best' : ''}">
          <div class="flex flex-wrap items-start justify-between gap-2.5">
            <div class="space-y-1 min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                ${badgeHtml}
                <span class="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${safetyCls}">
                  <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 2L4 6.5v5.5c0 5.1 3.4 9.8 8 11 4.6-1.2 8-5.9 8-11V6.5L12 2z" />
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4" />
                  </svg>
                  ${esc(r.safetyBadge)}
                </span>
                ${capBadge}
              </div>
              <h3 class="font-display text-base sm:text-lg font-extrabold text-white">${esc(r.title)}</h3>
              <p class="text-xs sm:text-sm text-slate-300">${esc(r.subtitle)}</p>
            </div>
            <div class="${isAr ? 'text-left' : 'text-right'} shrink-0">
              <span class="text-xs text-slate-400 block">${esc(t('topup.netCostLabel'))}</span>
              <span class="mono-num text-lg sm:text-xl font-extrabold text-white block">${esc(fmtMoney(r.netCostLocal, country))}</span>
              ${bonusNote}
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 mt-3 border-t border-white/[0.08]">
            <div class="rounded-xl bg-black/40 border border-white/[0.07] px-3 py-2">
              <span class="text-[11px] text-slate-400 block">${esc(t('topup.valuePerUnitLabel', { cur: country.currency }))}</span>
              <span class="mono-num text-sm font-extrabold text-white">${fmtRatio(r.valuePerLocalUnit)} ${country.currency}</span>
              <span class="mono-num text-[11px] text-slate-400 block">($${fmtRatio(r.valuePerUsdPaid)} / $1)</span>
            </div>
            <div class="rounded-xl bg-black/40 border border-white/[0.07] px-3 py-2">
              <span class="text-[11px] text-slate-400 block">${esc(t('topup.instantSavingsLabel'))}</span>
              <span class="mono-num text-sm font-extrabold ${savingsClass}">${r.isBaseline ? esc(t('topup.baselineZero')) : esc(fmtSignedMoney(r.savingsPerTx, country))}</span>
              <span class="mono-num text-[11px] text-slate-400 block">${esc(t('topup.perTopup'))}</span>
            </div>
            <div class="rounded-xl bg-black/40 border border-white/[0.07] px-3 py-2">
              <span class="text-[11px] text-slate-400 block">${esc(t('topup.annualSavingsLabel', { count: monthlyCount }))}</span>
              <span class="mono-num text-sm font-extrabold ${savingsClass}">${r.isBaseline ? esc(t('topup.baselineZero')) : esc(fmtSignedMoney(r.savingsAnnual, country))}</span>
              <span class="mono-num text-[11px] text-slate-400 block">${r.isBaseline ? '—' : esc(t('topup.monthlyTag', { val: fmtSignedMoney(r.savingsMonthly, country) }))}</span>
            </div>
          </div>

          <div class="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] sm:text-xs text-slate-400 mono-num">
            <span>${esc(t('topup.bkBase'))}: ${esc(fmtMoney(r.grossLocal, country))}</span>
            <span>${esc(t('topup.bkFx'))}: +${esc(fmtMoney(r.fxLocal, country))}</span>
            <span>${esc(t('topup.bkCb'))}: -${esc(fmtMoney(r.cashbackPerTx, country))}</span>
          </div>
        </div>
      `;
    }).join('');

    root.innerHTML = `
      <div class="space-y-6">
        <!-- Header & Trust Pill -->
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="font-display text-xl sm:text-2xl font-extrabold text-white">${esc(t('topup.title'))}</h2>
              <span class="px-2.5 py-0.5 rounded-full bg-accent-soft border border-accent/40 text-accent-2 mono-num text-xs font-bold">V1</span>
            </div>
            <p class="text-sm text-slate-300">${esc(t('topup.subtitle'))}</p>
          </div>
          <span class="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/35 text-emerald-300">
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 2L4 6.5v5.5c0 5.1 3.4 9.8 8 11 4.6-1.2 8-5.9 8-11V6.5L12 2z" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4" />
            </svg>
            ${esc(t('topup.cleanOnlyPill'))}
          </span>
        </div>

        <!-- Smart Inputs Panel (Auto-Saved in localStorage, Zero GPS) -->
        <div class="p-4 sm:p-5 rounded-2xl bg-black/45 border border-white/[0.1] space-y-5">
          <!-- Row 1: Country + Device -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <label for="topup-country" class="text-sm font-bold text-slate-200 block">${esc(t('topup.countryLabel'))}</label>
              <select id="topup-country" onchange="TACTIKOPS_TOPUP.setCountry(this.value)" class="tactik-input w-full rounded-xl px-3.5 py-2.5 font-semibold">
                ${countryOpts}
              </select>
              <p class="text-xs text-slate-400">${esc(t('topup.countryNote', { fx: country.fxToLocal, cur: country.currency }))}</p>
            </div>
            <div class="space-y-1.5">
              <span class="text-sm font-bold text-slate-200 block">${esc(t('topup.deviceLabel'))}</span>
              <div class="grid grid-cols-2 gap-2">${deviceBtns}</div>
            </div>
          </div>

          <!-- Row 2: Pack Tier + Monthly Frequency -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-white/[0.08]">
            <div class="space-y-2">
              <span class="text-sm font-bold text-slate-200 block">${esc(t('topup.packLabel'))}</span>
              <div class="grid grid-cols-3 gap-2">${packBtns}</div>
              ${st.packPreset === 'custom' ? `
                <div class="pt-1 flex items-center gap-2">
                  <label for="topup-custom-usd" class="text-xs font-bold text-slate-300 shrink-0">${esc(t('topup.customUsdLabel'))}</label>
                  <input id="topup-custom-usd" type="number" inputmode="decimal" min="0.99" max="10000" step="0.01" value="${packUsd}" onchange="TACTIKOPS_TOPUP.setCustomPack(this.value)" class="tactik-input w-32 rounded-xl px-3 py-1.5 mono-num text-sm font-bold text-center" />
                  <span class="mono-num text-xs text-slate-400">USD</span>
                </div>
              ` : ''}
            </div>

            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <label for="topup-monthly-count" class="text-sm font-bold text-slate-200">${esc(t('topup.monthlyLabel'))}</label>
                <span id="topup-monthly-badge" class="mono-num text-sm font-extrabold px-2.5 py-0.5 rounded-full bg-accent-soft border border-accent/35 text-accent-2">${monthlyCount}× / ${esc(t('topup.monthWord'))}</span>
              </div>
              <input id="topup-monthly-count" type="range" min="1" max="20" step="1" value="${monthlyCount}" oninput="TACTIKOPS_TOPUP.setMonthlyCount(this.value, true)" onchange="TACTIKOPS_TOPUP.setMonthlyCount(this.value, false)" class="w-full accent-orange-500 cursor-pointer" />
              <div class="flex items-center justify-between text-xs text-slate-400 mono-num">
                <span>1</span><span>5</span><span>10</span><span>15</span><span>20</span>
              </div>
            </div>
          </div>

          <!-- Row 3: Payment Card & Cashback Presets + Editable Fields -->
          <div class="space-y-3 pt-4 border-t border-white/[0.08]">
            <span class="text-sm font-bold text-slate-200 block">${esc(t('topup.cardLabel'))}</span>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${cardBtns}</div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label for="topup-cb-pct" class="text-xs font-bold text-slate-300 block mb-1">${esc(t('topup.cbPctLabel'))}</label>
                <input id="topup-cb-pct" type="number" inputmode="decimal" min="0" max="50" step="0.5" value="${st.cashbackPct}" onchange="TACTIKOPS_TOPUP.setCardField('cashbackPct', this.value)" class="tactik-input w-full rounded-xl px-3 py-2 mono-num text-sm font-bold text-center" />
              </div>
              <div>
                <label for="topup-cb-cap" class="text-xs font-bold text-slate-300 block mb-1">${esc(t('topup.cbCapLabel', { cur: country.currency }))}</label>
                <input id="topup-cb-cap" type="number" inputmode="decimal" min="0" max="1000000" step="1" value="${st.cashbackCapLocal}" onchange="TACTIKOPS_TOPUP.setCardField('cashbackCapLocal', this.value)" class="tactik-input w-full rounded-xl px-3 py-2 mono-num text-sm font-bold text-center" />
              </div>
              <div>
                <label for="topup-fx-pct" class="text-xs font-bold text-slate-300 block mb-1">${esc(t('topup.fxPctLabel'))}</label>
                <input id="topup-fx-pct" type="number" inputmode="decimal" min="0" max="25" step="0.1" value="${st.fxFeePct}" onchange="TACTIKOPS_TOPUP.setCardField('fxFeePct', this.value)" class="tactik-input w-full rounded-xl px-3 py-2 mono-num text-sm font-bold text-center" />
              </div>
            </div>
          </div>

          <!-- Row 4: Transparent Editable Estimated Bonus & Voucher Discount -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/[0.08]">
            <div>
              <div class="flex items-center justify-between gap-2 mb-1">
                <label for="topup-web-bonus" class="text-xs font-bold text-slate-300">${esc(t('topup.webBonusLabel'))}</label>
                <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/12 text-accent-2">${esc(t('topup.estimatedTag'))}</span>
              </div>
              <input id="topup-web-bonus" type="number" inputmode="decimal" min="0" max="50" step="0.5" value="${st.webBonusPct}" onchange="TACTIKOPS_TOPUP.setRateField('webBonusPct', this.value)" class="tactik-input w-full rounded-xl px-3 py-2 mono-num text-sm font-bold text-center" />
            </div>
            <div>
              <div class="flex items-center justify-between gap-2 mb-1">
                <label for="topup-voucher-disc" class="text-xs font-bold text-slate-300">${esc(t('topup.voucherDiscLabel'))}</label>
                <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/12 text-accent-2">${esc(t('topup.estimatedTag'))}</span>
              </div>
              <input id="topup-voucher-disc" type="number" inputmode="decimal" min="0" max="50" step="0.5" value="${st.voucherDiscountPct}" onchange="TACTIKOPS_TOPUP.setRateField('voucherDiscountPct', this.value)" class="tactik-input w-full rounded-xl px-3 py-2 mono-num text-sm font-bold text-center" />
            </div>
          </div>
        </div>

        <!-- Top KPI Highlight Strip + Auto-Sorted 4 Clean Legal Routes -->
        <div id="topup-results-wrap" class="space-y-6">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="kpi-tile kpi-tile-accent">
              <span class="text-xs font-bold text-accent-2 block">${esc(t('topup.kpiBestTitle'))}</span>
              <strong class="font-display text-base sm:text-lg font-extrabold text-white block mt-1">${esc(best.title)}</strong>
              <span class="mono-num text-xs text-slate-300 block mt-0.5">${esc(fmtMoney(best.netCostLocal, country))}</span>
            </div>
            <div class="kpi-tile">
              <span class="text-xs font-bold text-slate-300 block">${esc(t('topup.kpiMonthlyTitle', { count: monthlyCount }))}</span>
              <strong class="mono-num text-xl font-extrabold text-emerald-300 block mt-1">${esc(fmtSignedMoney(best.savingsMonthly, country))}</strong>
              <span class="text-xs text-slate-400 block mt-0.5">${esc(t('topup.vsBaselineNote'))}</span>
            </div>
            <div class="kpi-tile">
              <span class="text-xs font-bold text-slate-300 block">${esc(t('topup.kpiAnnualTitle'))}</span>
              <strong class="mono-num text-xl font-extrabold text-emerald-300 block mt-1">${esc(fmtSignedMoney(best.savingsAnnual, country))}</strong>
              <span class="text-xs text-slate-400 block mt-0.5">${esc(t('topup.packInfoNote', { usd: packUsd.toFixed(2) }))}</span>
            </div>
          </div>

          <!-- Auto-Sorted 4 Clean Legal Routes -->
          <div class="space-y-3" id="topup-routes-list">
            ${routesHtml}
          </div>
        </div>

        <!-- Copy Comparison Button -->
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button type="button" id="btn-copy-topup" onclick="TACTIKOPS_TOPUP.copyComparison()" class="btn-molten flex-1 py-3.5 px-5 rounded-2xl text-sm sm:text-base flex items-center justify-center gap-2">
            <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <span>${esc(t('topup.copyBtn'))}</span>
          </button>
          <button type="button" onclick="TACTIKOPS_TOPUP.resetDefaults()" class="btn-ghost py-3.5 px-5 rounded-2xl text-sm font-bold">
            ${esc(t('topup.resetBtn'))}
          </button>
        </div>

        <!-- Mandatory Legal Disclosure Box (Red Rules #1 & #4) -->
        <div class="topup-disclaimer-box rounded-2xl p-4 sm:p-5 space-y-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <div class="flex items-center gap-2 text-accent-2 font-extrabold">
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            <span>${esc(t('topup.disclaimerTitle'))}</span>
          </div>
          <ul class="space-y-1.5 list-disc ${isAr ? 'pr-5' : 'pl-5'}">
            <li>${t('topup.disclaimerRule1')}</li>
            <li>${t('topup.disclaimerRule2')}</li>
            <li>${t('topup.disclaimerRule3')}</li>
          </ul>
          <p class="text-[11px] text-slate-400 pt-1">
            🔒 ${esc(t('topup.localOnlyNote'))}
          </p>
        </div>
      </div>
    `;
  }

  function setCountry(code) {
    const next = getCountry(code);
    st.country = next.code;
    if (st.cardPreset === 'gamer') {
      st.cashbackCapLocal = convertSarCapToCountry(100, next);
    }
    persist();
    render();
  }

  function setDevice(id) {
    if (DEVICES.some(d => d.id === id)) {
      st.device = id;
      persist();
      render();
    }
  }

  function setPackPreset(val) {
    st.packPreset = String(val);
    if (val !== 'custom') {
      st.customPackUsd = safeNum(val, 49.99, 0.99, 10000);
    }
    persist();
    render();
  }

  function setCustomPack(val) {
    st.packPreset = 'custom';
    st.customPackUsd = safeNum(val, 49.99, 0.99, 10000);
    persist();
    render();
  }

  function setMonthlyCount(val, partialOnly) {
    st.monthlyCount = Math.round(safeNum(val, 4, 1, 20));
    persist();
    if (partialOnly) {
      const badge = document.getElementById('topup-monthly-badge');
      if (badge) badge.textContent = `${st.monthlyCount}× / ${t('topup.monthWord')}`;
      const wrap = document.getElementById('topup-results-wrap');
      if (wrap) {
        const tmp = document.createElement('div');
        const prev = document.getElementById('topup-root');
        if (prev) {
          // Recompute and update only results region cleanly without destroying slider focus
          const data = computeAllRoutes();
          lastComputed = data;
          const { country, packUsd, monthlyCount, routes, best } = data;
          const isAr = getLang() === 'ar';
          const routesHtml = routes.map((r, idx) => {
            const isBest = idx === 0;
            const rankNum = idx + 1;
            const savingsClass = r.savingsPerTx > 0.005 ? 'text-emerald-300' : (r.savingsPerTx < -0.005 ? 'text-rose-300' : 'text-slate-400');
            const badgeHtml = isBest
              ? `<span class="topup-badge-best mono-num">#1 • ${esc(t('topup.bestBadge'))}</span>`
              : `<span class="mono-num text-xs font-extrabold px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/12 text-slate-300">#${rankNum}</span>`;
            const safetyCls = r.safetyKind === 'official'
              ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300'
              : r.safetyKind === 'voucher'
                ? 'bg-sky-500/12 border-sky-500/35 text-sky-300'
                : 'bg-white/[0.05] border-white/15 text-slate-300';
            const capBadge = r.capReached
              ? `<span class="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200">${esc(t('topup.capReachedBadge'))}</span>`
              : '';
            const bonusNote = r.bonusPct > 0
              ? `<span class="text-xs text-accent-2 font-bold">${esc(t('topup.effectiveAfterBonus', { val: fmtMoney(r.effectiveCostLocal, country), pct: r.bonusPct }))}</span>`
              : '';
            return `
              <div class="topup-route-card ${isBest ? 'is-best' : ''}">
                <div class="flex flex-wrap items-start justify-between gap-2.5">
                  <div class="space-y-1 min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                      ${badgeHtml}
                      <span class="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${safetyCls}">
                        <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M12 2L4 6.5v5.5c0 5.1 3.4 9.8 8 11 4.6-1.2 8-5.9 8-11V6.5L12 2z" />
                          <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4" />
                        </svg>
                        ${esc(r.safetyBadge)}
                      </span>
                      ${capBadge}
                    </div>
                    <h3 class="font-display text-base sm:text-lg font-extrabold text-white">${esc(r.title)}</h3>
                    <p class="text-xs sm:text-sm text-slate-300">${esc(r.subtitle)}</p>
                  </div>
                  <div class="${isAr ? 'text-left' : 'text-right'} shrink-0">
                    <span class="text-xs text-slate-400 block">${esc(t('topup.netCostLabel'))}</span>
                    <span class="mono-num text-lg sm:text-xl font-extrabold text-white block">${esc(fmtMoney(r.netCostLocal, country))}</span>
                    ${bonusNote}
                  </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 mt-3 border-t border-white/[0.08]">
                  <div class="rounded-xl bg-black/40 border border-white/[0.07] px-3 py-2">
                    <span class="text-[11px] text-slate-400 block">${esc(t('topup.valuePerUnitLabel', { cur: country.currency }))}</span>
                    <span class="mono-num text-sm font-extrabold text-white">${fmtRatio(r.valuePerLocalUnit)} ${country.currency}</span>
                    <span class="mono-num text-[11px] text-slate-400 block">($${fmtRatio(r.valuePerUsdPaid)} / $1)</span>
                  </div>
                  <div class="rounded-xl bg-black/40 border border-white/[0.07] px-3 py-2">
                    <span class="text-[11px] text-slate-400 block">${esc(t('topup.instantSavingsLabel'))}</span>
                    <span class="mono-num text-sm font-extrabold ${savingsClass}">${r.isBaseline ? esc(t('topup.baselineZero')) : esc(fmtSignedMoney(r.savingsPerTx, country))}</span>
                    <span class="mono-num text-[11px] text-slate-400 block">${esc(t('topup.perTopup'))}</span>
                  </div>
                  <div class="rounded-xl bg-black/40 border border-white/[0.07] px-3 py-2">
                    <span class="text-[11px] text-slate-400 block">${esc(t('topup.annualSavingsLabel', { count: monthlyCount }))}</span>
                    <span class="mono-num text-sm font-extrabold ${savingsClass}">${r.isBaseline ? esc(t('topup.baselineZero')) : esc(fmtSignedMoney(r.savingsAnnual, country))}</span>
                    <span class="mono-num text-[11px] text-slate-400 block">${r.isBaseline ? '—' : esc(t('topup.monthlyTag', { val: fmtSignedMoney(r.savingsMonthly, country) }))}</span>
                  </div>
                </div>
                <div class="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] sm:text-xs text-slate-400 mono-num">
                  <span>${esc(t('topup.bkBase'))}: ${esc(fmtMoney(r.grossLocal, country))}</span>
                  <span>${esc(t('topup.bkFx'))}: +${esc(fmtMoney(r.fxLocal, country))}</span>
                  <span>${esc(t('topup.bkCb'))}: -${esc(fmtMoney(r.cashbackPerTx, country))}</span>
                </div>
              </div>
            `;
          }).join('');
          tmp.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div class="kpi-tile kpi-tile-accent">
                <span class="text-xs font-bold text-accent-2 block">${esc(t('topup.kpiBestTitle'))}</span>
                <strong class="font-display text-base sm:text-lg font-extrabold text-white block mt-1">${esc(best.title)}</strong>
                <span class="mono-num text-xs text-slate-300 block mt-0.5">${esc(fmtMoney(best.netCostLocal, country))}</span>
              </div>
              <div class="kpi-tile">
                <span class="text-xs font-bold text-slate-300 block">${esc(t('topup.kpiMonthlyTitle', { count: monthlyCount }))}</span>
                <strong class="mono-num text-xl font-extrabold text-emerald-300 block mt-1">${esc(fmtSignedMoney(best.savingsMonthly, country))}</strong>
                <span class="text-xs text-slate-400 block mt-0.5">${esc(t('topup.vsBaselineNote'))}</span>
              </div>
              <div class="kpi-tile">
                <span class="text-xs font-bold text-slate-300 block">${esc(t('topup.kpiAnnualTitle'))}</span>
                <strong class="mono-num text-xl font-extrabold text-emerald-300 block mt-1">${esc(fmtSignedMoney(best.savingsAnnual, country))}</strong>
                <span class="text-xs text-slate-400 block mt-0.5">${esc(t('topup.packInfoNote', { usd: packUsd.toFixed(2) }))}</span>
              </div>
            </div>
            <div class="space-y-3" id="topup-routes-list">${routesHtml}</div>
          `;
          wrap.innerHTML = tmp.innerHTML;
          return;
        }
      }
    }
    render();
  }

  function setCardPreset(id) {
    const preset = CARD_PRESETS.find(c => c.id === id);
    if (!preset) return;
    st.cardPreset = preset.id;
    const country = getCountry(st.country);
    if (preset.id !== 'custom') {
      st.cashbackPct = preset.cashbackPct;
      st.cashbackCapLocal = convertSarCapToCountry(preset.capSar, country);
      st.fxFeePct = preset.fxFeePct;
    }
    persist();
    render();
  }

  function setCardField(field, val) {
    st.cardPreset = 'custom';
    if (field === 'cashbackPct') st.cashbackPct = safeNum(val, 0, 0, 50);
    if (field === 'cashbackCapLocal') st.cashbackCapLocal = safeNum(val, 0, 0, 1000000);
    if (field === 'fxFeePct') st.fxFeePct = safeNum(val, 0, 0, 25);
    persist();
    render();
  }

  function setRateField(field, val) {
    if (field === 'webBonusPct') st.webBonusPct = safeNum(val, 5, 0, 50);
    if (field === 'voucherDiscountPct') st.voucherDiscountPct = safeNum(val, 2.5, 0, 50);
    persist();
    render();
  }

  function resetDefaults() {
    st = defaultState();
    persist();
    render();
    if (typeof window.showToast === 'function') {
      window.showToast(t('topup.resetToast'), 'info');
    }
  }

  function copyComparison() {
    const data = lastComputed || computeAllRoutes();
    const { country, device, packUsd, monthlyCount, routes } = data;
    const lines = [
      t('topup.copyHeader', { country: L(country.shortName), cur: country.currency, usd: packUsd.toFixed(2) }),
      t('topup.copyMeta', { store: L(device.storeName), count: monthlyCount }),
      ''
    ];
    routes.forEach((r, i) => {
      const rankTag = i === 0 ? `#1 (${t('topup.bestBadge')})` : `#${i + 1}`;
      const savePart = r.isBaseline
        ? t('topup.baselineZero')
        : `${fmtSignedMoney(r.savingsPerTx, country)} (${t('topup.copyAnnual')}: ${fmtSignedMoney(r.savingsAnnual, country)})`;
      lines.push(`${rankTag} ${r.title}`);
      lines.push(`   ${t('topup.netCostLabel')}: ${fmtMoney(r.netCostLocal, country)} | ${t('topup.instantSavingsLabel')}: ${savePart}`);
    });
    lines.push('');
    lines.push(t('topup.copyNote'));
    lines.push('TactikOps | https://tactikops.pages.dev');

    const text = lines.join('\n');
    const toastMsg = t('topup.copiedToast');

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text)
        .then(() => { if (typeof window.showToast === 'function') window.showToast(toastMsg, 'success'); })
        .catch(() => fallbackCopy(text, toastMsg));
    } else {
      fallbackCopy(text, toastMsg);
    }
  }

  function fallbackCopy(text, toastMsg) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      if (typeof window.showToast === 'function') window.showToast(toastMsg, 'success');
    } catch {}
  }

  return {
    render,
    rerender: render,
    setCountry,
    setDevice,
    setPackPreset,
    setCustomPack,
    setMonthlyCount,
    setCardPreset,
    setCardField,
    setRateField,
    resetDefaults,
    copyComparison
  };
})();
