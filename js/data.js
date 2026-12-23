/* =====================================================================
   TactikOps — Last Beacon Survival Tactical Data (js/data.js)
   Zero-Guess UTC Calendar • 100% Original Geometric SVGs • Zero Emojis
   Bilingual AR / EN • Verified Seasonal Points • 3 Wizard Modes
   ===================================================================== */
'use strict';

window.TACTIKOPS_DATA = (() => {
  const PRIVATE_VOTE_ENDPOINT = 'https://formsubmit.co/ajax/e5f40a45bad681d74c96ba66cb636d57';

  function activeLang(lang) {
    if (lang === 'en' || lang === 'ar') return lang;
    return (window.TACTIKOPS_I18N && window.TACTIKOPS_I18N.getLang()) || 'ar';
  }

  const HERO_GENERATIONS = [
    {
      gen: 'G1',
      stageTitle: { ar: 'الجيل الأول (G1)', en: 'Generation 1 (G1)' },
      tip: {
        ar: 'احفظ التسريعات لأيام مبارزة التحالف ولا تصرفها خارج الحدث.',
        en: 'Hold speedups for Alliance Duel days — zero off-day waste.'
      },
      features: {
        baseSystems: true,
        cargoShips: false,
        oasisShop: false,
        lumenEra: false,
        exclusiveGear: false,
        svsRaid: false
      },
      unlocks: {
        ar: ['أبطال G1', 'الأنظمة الأساسية ومبارزة التحالف'],
        en: ['G1 Heroes', 'Core Systems & Alliance Duel']
      }
    },
    {
      gen: 'G2',
      stageTitle: { ar: 'الجيل الثاني (G2)', en: 'Generation 2 (G2)' },
      tip: {
        ar: 'نسّق سفن الشحن ومتجر الواحة مع مراحل مبارزة التحالف.',
        en: 'Align Cargo Ships and Oasis Shop with Alliance Duel stages.'
      },
      features: {
        baseSystems: true,
        cargoShips: true,
        oasisShop: true,
        lumenEra: false,
        exclusiveGear: false,
        svsRaid: false
      },
      unlocks: {
        ar: ['أبطال G2', 'سفن الشحن (أيام 1–3)', 'متجر الواحة'],
        en: ['G2 Heroes', 'Cargo Ships (Days 1–3)', 'Oasis Shop']
      }
    },
    {
      gen: 'G3',
      stageTitle: { ar: 'الجيل الثالث (G3)', en: 'Generation 3 (G3)' },
      tip: {
        ar: 'طابق دفعات التدريب والعتاد الحصري مع SvS (الإغاثة الميدانية 100%).',
        en: 'Sync training batches & Exclusive Gear with SvS (100% Field Relief).'
      },
      features: {
        baseSystems: true,
        cargoShips: true,
        oasisShop: true,
        lumenEra: true,
        exclusiveGear: true,
        svsRaid: true
      },
      unlocks: {
        ar: ['أبطال G3', 'سفن الشحن والواحة', 'عصر اللومن والعتاد الحصري', 'غارة SvS + إغاثة 100%'],
        en: ['G3 Heroes', 'Cargo & Oasis', 'Lumen Era & Exclusive Gear', 'SvS Raid + 100% Relief']
      }
    }
  ];

  const DUEL_DAY_OPTIONS = [
    { day: 1, short: { ar: 'يوم 1', en: 'Day 1' }, name: { ar: 'توسّع سريع', en: 'Expansion' } },
    { day: 2, short: { ar: 'يوم 2', en: 'Day 2' }, name: { ar: 'نمو الأبطال', en: 'Hero Growth' } },
    { day: 3, short: { ar: 'يوم 3', en: 'Day 3' }, name: { ar: 'تطهير التهديدات', en: 'Threats' } },
    { day: 4, short: { ar: 'يوم 4', en: 'Day 4' }, name: { ar: 'تدريب الجنود', en: 'Training' } },
    { day: 5, short: { ar: 'يوم 5', en: 'Day 5' }, name: { ar: 'جاهزية كاملة', en: 'Readiness' } },
    { day: 6, short: { ar: 'يوم 6', en: 'Day 6' }, name: { ar: 'طفرة القوة', en: 'Power Surge' } },
    { day: 0, short: { ar: 'خارج الجولة', en: 'Off-Cycle' }, name: { ar: 'راحة / بين الجولات', en: 'Rest Day' } }
  ];

  const ALLIANCE_DUEL_STAGES = [
    {
      day: 1,
      title: { ar: 'المرحلة 1 — توسّع سريع', en: 'Stage 1 — Rapid Expansion' },
      tasksList: [
        { ar: 'سفن الشحن (Tides of Trade)', en: 'Cargo Ships', requires: 'cargoShips' },
        { ar: 'تسريعات بناء/أبحاث (بدون ياقوت)', en: 'Build/Tech Speedups (no gems)' }
      ]
    },
    {
      day: 2,
      title: { ar: 'المرحلة 2 — نمو الأبطال', en: 'Stage 2 — Hero Growth' },
      tasksList: [
        { ar: 'سفن الشحن (Tides of Trade)', en: 'Cargo Ships', requires: 'cargoShips' },
        { ar: 'نجوم الأبطال (برتقالي/بنفسجي/أزرق)', en: 'Hero Stars (Orange/Purple/Blue)' }
      ]
    },
    {
      day: 3,
      title: { ar: 'المرحلة 3 — تطهير التهديدات', en: 'Stage 3 — Threat Elimination' },
      tasksList: [
        { ar: 'سفن الشحن (Tides of Trade)', en: 'Cargo Ships', requires: 'cargoShips' },
        { ar: 'وحوش Lv.1-40 + حشود قراصنة Lv.1-7', en: 'Beasts Lv.1-40 + Pirate Rallies Lv.1-7' }
      ]
    },
    {
      day: 4,
      title: { ar: 'المرحلة 4 — تدريب الجنود', en: 'Stage 4 — Troop Training' },
      tasksList: [
        { ar: 'تدريب الجنود T1-T10', en: 'Train Troops T1–T10' },
        { ar: 'نوى ذكية', en: 'Smart Cores' },
        { ar: 'عتاد حصري', en: 'Exclusive Gear', requires: 'exclusiveGear' }
      ]
    },
    {
      day: 5,
      title: { ar: 'المرحلة 5 — جاهزية كاملة', en: 'Stage 5 — Full Readiness' },
      tasksList: [
        { ar: 'استخبارات + أجزاء الدرون + تسريعات (بناء/أبحاث/تدريب)', en: 'Intel + Drone Parts + Speedups (Build/Tech/Train)' }
      ]
    },
    {
      day: 6,
      title: { ar: 'المرحلة 6 — طفرة القوة', en: 'Stage 6 — Power Surge' },
      svsTitle: { ar: 'المرحلة 6 — طفرة القوة / غارة SvS', en: 'Stage 6 — Power Surge / SvS Raid' },
      tasksList: [
        { ar: 'تسريعات (بناء/أبحاث/تدريب) + شظايا برتقالية', en: 'Speedups + Orange Hero Shards' },
        { ar: 'عتاد حصري', en: 'Exclusive Gear', requires: 'exclusiveGear' },
        { ar: 'غارة SvS + إغاثة ميدانية 100%', en: 'SvS Raid + 100% Field Relief', requires: 'svsRaid' }
      ]
    }
  ];

  // 100% Original 4:3 SVG Country Flags (Crisp 2px Radius, 1px Hairline, Zero Emojis)
  const COUNTRY_FLAGS = {
    SA: `<svg viewBox="0 0 28 21" fill="none" xmlns="http://www.w3.org/2000/svg" class="flag-svg" aria-hidden="true">
      <rect width="28" height="21" fill="#006C35"/>
      <path d="M6.5 6.8H11M12.5 6.8H18M19.5 6.8H21.5M7.5 9.4H13.5M15 9.4H20.5M9 5.2V6.8M14 4.8V6.8M18.5 5.2V6.8" stroke="#FFFFFF" stroke-width="1.15" stroke-linecap="square"/>
      <path d="M7.5 14H19.5M19.5 12.8V15.2M20.8 14H22" stroke="#FFFFFF" stroke-width="1.25" stroke-linecap="square"/>
    </svg>`,
    AE: `<svg viewBox="0 0 28 21" fill="none" xmlns="http://www.w3.org/2000/svg" class="flag-svg" aria-hidden="true">
      <rect x="7" y="0" width="21" height="7" fill="#00732F"/>
      <rect x="7" y="7" width="21" height="7" fill="#FFFFFF"/>
      <rect x="7" y="14" width="21" height="7" fill="#111317"/>
      <rect x="0" y="0" width="7" height="21" fill="#C8102E"/>
    </svg>`,
    KW: `<svg viewBox="0 0 28 21" fill="none" xmlns="http://www.w3.org/2000/svg" class="flag-svg" aria-hidden="true">
      <rect y="0" width="28" height="7" fill="#007A3D"/>
      <rect y="7" width="28" height="7" fill="#FFFFFF"/>
      <rect y="14" width="28" height="7" fill="#CE1126"/>
      <polygon points="0,0 7.5,7 7.5,14 0,21" fill="#111317"/>
    </svg>`,
    US: `<svg viewBox="0 0 28 21" fill="none" xmlns="http://www.w3.org/2000/svg" class="flag-svg" aria-hidden="true">
      <rect width="28" height="21" fill="#FFFFFF"/>
      <rect y="0" width="28" height="1.62" fill="#B22234"/>
      <rect y="3.23" width="28" height="1.62" fill="#B22234"/>
      <rect y="6.46" width="28" height="1.62" fill="#B22234"/>
      <rect y="9.69" width="28" height="1.62" fill="#B22234"/>
      <rect y="12.92" width="28" height="1.62" fill="#B22234"/>
      <rect y="16.15" width="28" height="1.62" fill="#B22234"/>
      <rect y="19.38" width="28" height="1.62" fill="#B22234"/>
      <rect width="12.5" height="11.31" fill="#3C3B6E"/>
      <g fill="#FFFFFF">
        <circle cx="2.2" cy="2.1" r="0.65"/><circle cx="5.0" cy="2.1" r="0.65"/><circle cx="7.8" cy="2.1" r="0.65"/><circle cx="10.6" cy="2.1" r="0.65"/>
        <circle cx="3.6" cy="4.0" r="0.65"/><circle cx="6.4" cy="4.0" r="0.65"/><circle cx="9.2" cy="4.0" r="0.65"/>
        <circle cx="2.2" cy="5.9" r="0.65"/><circle cx="5.0" cy="5.9" r="0.65"/><circle cx="7.8" cy="5.9" r="0.65"/><circle cx="10.6" cy="5.9" r="0.65"/>
        <circle cx="3.6" cy="7.8" r="0.65"/><circle cx="6.4" cy="7.8" r="0.65"/><circle cx="9.2" cy="7.8" r="0.65"/>
        <circle cx="2.2" cy="9.6" r="0.65"/><circle cx="5.0" cy="9.6" r="0.65"/><circle cx="7.8" cy="9.6" r="0.65"/><circle cx="10.6" cy="9.6" r="0.65"/>
      </g>
    </svg>`,
    EU: `<svg viewBox="0 0 28 21" fill="none" xmlns="http://www.w3.org/2000/svg" class="flag-svg" aria-hidden="true">
      <rect width="28" height="21" fill="#003399"/>
      <g fill="#FFCC00">
        <circle cx="14" cy="4.3" r="0.95"/><circle cx="17.1" cy="5.13" r="0.95"/><circle cx="19.37" cy="7.4" r="0.95"/>
        <circle cx="20.2" cy="10.5" r="0.95"/><circle cx="19.37" cy="13.6" r="0.95"/><circle cx="17.1" cy="15.87" r="0.95"/>
        <circle cx="14" cy="16.7" r="0.95"/><circle cx="10.9" cy="15.87" r="0.95"/><circle cx="8.63" cy="13.6" r="0.95"/>
        <circle cx="7.8" cy="10.5" r="0.95"/><circle cx="8.63" cy="7.4" r="0.95"/><circle cx="10.9" cy="5.13" r="0.95"/>
      </g>
    </svg>`,
    EG: `<svg viewBox="0 0 28 21" fill="none" xmlns="http://www.w3.org/2000/svg" class="flag-svg" aria-hidden="true">
      <rect y="0" width="28" height="7" fill="#CE1126"/>
      <rect y="7" width="28" height="7" fill="#FFFFFF"/>
      <rect y="14" width="28" height="7" fill="#111317"/>
      <path d="M14 7.8L15.1 9H16.8L15.9 11.4L15.1 11.1V12.8H12.9V11.1L12.1 11.4L11.2 9H12.9L14 7.8Z" fill="#C09300"/>
    </svg>`
  };

  // 100% Original Sharp Geometric Tactical Emblems (Zero Glow Boxes, Inherit currentColor)
  const TACTICAL_SVGS = {
    // Infantry / Shielder: Angular beveled tactical shield chevron
    shielder: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="unit-badge-svg" aria-hidden="true">
      <polygon points="12,2 20,5 20,13 12,22 4,13 4,5" stroke="currentColor" stroke-width="1.8" fill="none"/>
      <path d="M12 7.5V15.5M9 11H15" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    // Marksman / Ranger: Precision tactical reticle & vector arrow
    ranger: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="unit-badge-svg" aria-hidden="true">
      <polygon points="12,3 21,12 12,21 3,12" stroke="currentColor" stroke-width="1.6" stroke-opacity="0.7" fill="none"/>
      <path d="M12 1V5M12 19V23M1 12H5M19 12H23" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
      <rect x="10.7" y="10.7" width="2.6" height="2.6" fill="currentColor"/>
    </svg>`,

    // Lancer / Rider: Twin forward thrust spearhead
    rider: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="unit-badge-svg" aria-hidden="true">
      <path d="M4 20L19 5M13 5H19V11" stroke="currentColor" stroke-width="1.9" stroke-linecap="square" stroke-linejoin="miter"/>
      <path d="M8 12L12 16" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    // Troop Calculator Goal Modes
    mode_count: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" stroke="currentColor" stroke-width="1.8"/>
      <rect x="14" y="3" width="7" height="7" stroke="currentColor" stroke-width="1.8"/>
      <rect x="3" y="14" width="7" height="7" stroke="currentColor" stroke-width="1.8"/>
      <path d="M17.5 14V21M14 17.5H21" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    mode_speedups: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <path d="M5 6L11 12L5 18" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"/>
      <path d="M12 6L18 12L12 18" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"/>
      <path d="M20 6V18" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-opacity="0.65"/>
    </svg>`,

    mode_points: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <polygon points="12,2 21,8 18,20 6,20 3,8" stroke="currentColor" stroke-width="1.8" fill="none"/>
      <path d="M3 9H21M12 9V14" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
      <rect x="10.5" y="12.5" width="3" height="3" fill="currentColor"/>
    </svg>`,

    // Device / Store Geometric Icons (100% Original)
    device_ios: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="6" y="2" width="12" height="20" rx="1.5" stroke="currentColor" stroke-width="1.8"/>
      <path d="M10 5H14M10 19H14" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
      <polygon points="12,8.5 15,14.5 9,14.5" stroke="currentColor" stroke-width="1.5" fill="none"/>
    </svg>`,

    device_android: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="5" y="3" width="14" height="18" rx="1" stroke="currentColor" stroke-width="1.8"/>
      <polygon points="10,8.5 16,12 10,15.5" stroke="currentColor" stroke-width="1.6" fill="none"/>
      <path d="M9 18.5H15" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/>
    </svg>`,

    device_huawei: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" stroke="currentColor" stroke-width="1.8" fill="none"/>
      <path d="M8.5 11.5C8.5 13.8 10 15.5 12 15.5C14 15.5 15.5 13.8 15.5 11.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
      <path d="M8.5 8.5H15.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
    </svg>`,

    device_pc: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="2.5" y="4" width="19" height="13" stroke="currentColor" stroke-width="1.8"/>
      <path d="M2.5 8H21.5M8 20H16M12 17V20" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    // Payment Card Preset Geometric Icons
    card_mada: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" stroke="currentColor" stroke-width="1.8"/>
      <path d="M2.5 9.5H21.5" stroke="currentColor" stroke-width="1.6"/>
      <path d="M6 14.5H10.5M14.5 14.5L16.2 16.2L19 13" stroke="currentColor" stroke-width="1.7" stroke-linecap="square"/>
    </svg>`,

    radar_icon: `<svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.5"/>
      <circle cx="10" cy="10" r="3.5" stroke="currentColor" stroke-width="1.3" stroke-opacity="0.7"/>
      <path d="M10 10L15.3 4.7" stroke="currentColor" stroke-width="1.7" stroke-linecap="square"/>
      <rect x="9.1" y="9.1" width="1.8" height="1.8" fill="currentColor"/>
    </svg>`,

    card_gamer: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" stroke="currentColor" stroke-width="1.8"/>
      <path d="M2.5 9.5H21.5" stroke="currentColor" stroke-width="1.6"/>
      <path d="M14.5 15.5L16.5 13.5L18.5 15.5M16.5 13.5V17" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
      <path d="M6 14.5H10" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    card_travel: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.8"/>
      <path d="M3.5 12H20.5M12 3.5C14.5 6.2 14.5 17.8 12 20.5M12 3.5C9.5 6.2 9.5 17.8 12 20.5" stroke="currentColor" stroke-width="1.4"/>
    </svg>`,

    card_standard: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" stroke="currentColor" stroke-width="1.8"/>
      <path d="M2.5 9.5H21.5M6 14.5H11" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    card_custom: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <path d="M4 7H20M4 12H20M4 17H20" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
      <rect x="7" y="5" width="3.5" height="4" fill="#0B0D10" stroke="currentColor" stroke-width="1.6"/>
      <rect x="13.5" y="10" width="3.5" height="4" fill="#0B0D10" stroke="currentColor" stroke-width="1.6"/>
      <rect x="9" y="15" width="3.5" height="4" fill="#0B0D10" stroke="currentColor" stroke-width="1.6"/>
    </svg>`,

    currency_usd: `<svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 shrink-0" aria-hidden="true">
      <rect x="1.5" y="3" width="17" height="14" rx="2" stroke="currentColor" stroke-width="1.6"/>
      <path d="M10 5.5V14.5M12.2 8.2C12.2 7.3 11.2 6.8 10 6.8C8.8 6.8 7.8 7.4 7.8 8.3C7.8 9.2 8.7 9.6 10 9.9C11.3 10.2 12.2 10.7 12.2 11.7C12.2 12.6 11.2 13.2 10 13.2C8.7 13.2 7.8 12.6 7.8 11.7" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/>
    </svg>`,

    // Top-Up Route Geometric Emblems
    route_web: `<svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" class="route-emblem" aria-hidden="true">
      <rect x="3" y="4" width="22" height="16" stroke="currentColor" stroke-width="1.8"/>
      <path d="M3 9H25M9 24H19M14 20V24" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
      <path d="M11 14L13 16L17 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    route_voucher: `<svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" class="route-emblem" aria-hidden="true">
      <polygon points="3,7 25,7 25,11 22,14 25,17 25,21 3,21 3,17 6,14 3,11" stroke="currentColor" stroke-width="1.8" stroke-linejoin="miter"/>
      <path d="M11 11V17M15 12H20M15 16H19" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    route_inapp: `<svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" class="route-emblem" aria-hidden="true">
      <rect x="7" y="3" width="14" height="22" stroke="currentColor" stroke-width="1.8"/>
      <path d="M7 8H21M7 20H21M12.5 22.5H15.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
      <path d="M11 14H17M14 11V17" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
    </svg>`,

    route_baseline: `<svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" class="route-emblem" aria-hidden="true">
      <rect x="4" y="6" width="20" height="16" stroke="currentColor" stroke-width="1.6" stroke-opacity="0.7"/>
      <path d="M4 11H24M8 16H14" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
    </svg>`,

    pro_vision_scan: `<svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg" class="upcoming-svg" aria-hidden="true">
      <rect width="320" height="96" fill="#080A0D"/>
      <path d="M0 48H320M160 0V96M80 0V96M240 0V96" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
      <path d="M96 20H114M96 20V38M224 20H206M224 20V38M96 76H114M96 76V58M224 76H206M224 76V58" stroke="#FF6B1A" stroke-width="2" stroke-linecap="square"/>
      <rect x="114" y="30" width="92" height="36" stroke="rgba(255,255,255,0.22)" stroke-width="1.2" fill="#0B0D10"/>
      <path d="M104 48H216" stroke="#FF6B1A" stroke-width="1.4" stroke-dasharray="4 3"/>
      <rect x="124" y="38" width="38" height="5" fill="#FF6B1A"/>
      <rect x="124" y="48" width="66" height="3.5" fill="rgba(255,255,255,0.28)"/>
      <rect x="124" y="56" width="50" height="3.5" fill="rgba(255,255,255,0.16)"/>
    </svg>`,

    rally_sync: `<svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg" class="upcoming-svg" aria-hidden="true">
      <rect width="320" height="96" fill="#080A0D"/>
      <path d="M0 48H320M160 0V96M80 0V96M240 0V96" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
      <polygon points="160,16 192,48 160,80 128,48" stroke="#FF6B1A" stroke-width="1.6" fill="none"/>
      <polygon points="160,28 180,48 160,68 140,48" stroke="#8A919E" stroke-width="1.2" fill="none"/>
      <rect x="157" y="45" width="6" height="6" fill="#FF6B1A"/>
      <path d="M48 24L136 44M48 72L136 52M272 24L184 44M272 72L184 52" stroke="#8A919E" stroke-width="1.4" stroke-dasharray="4 4"/>
      <rect x="44" y="20" width="8" height="8" stroke="#FF6B1A" stroke-width="1.5"/>
      <rect x="44" y="68" width="8" height="8" stroke="#8A919E" stroke-width="1.5"/>
      <rect x="268" y="20" width="8" height="8" stroke="#8A919E" stroke-width="1.5"/>
      <rect x="268" y="68" width="8" height="8" stroke="#FF6B1A" stroke-width="1.5"/>
    </svg>`,

    alliance_codex: `<svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg" class="upcoming-svg" aria-hidden="true">
      <rect width="320" height="96" fill="#080A0D"/>
      <path d="M0 48H320M160 0V96" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
      <polygon points="68,16 244,16 256,28 256,80 68,80" stroke="rgba(255,255,255,0.16)" stroke-width="1.4" fill="#0B0D10"/>
      <polygon points="104,30 120,36 120,54 104,66 88,54 88,36" stroke="#FF6B1A" stroke-width="1.8" fill="none"/>
      <rect x="102" y="45" width="4" height="4" fill="#FF6B1A"/>
      <rect x="138" y="34" width="94" height="6" fill="#FF6B1A"/>
      <rect x="138" y="48" width="72" height="4" fill="rgba(255,255,255,0.22)"/>
      <rect x="138" y="58" width="84" height="4" fill="rgba(255,255,255,0.12)"/>
    </svg>`
  };

  const VERIFIED_SEASONAL_POINTS = {
    T1: 5, T2: 7, T3: 10, T4: 15, T5: 22,
    T6: 32, T7: 46, T8: 64, T9: 88, T10: 118
  };

  const TIER_BASE_TIME_WEIGHT = {
    T1: 12, T2: 17, T3: 24, T4: 34, T5: 48,
    T6: 66, T7: 88, T8: 114, T9: 146, T10: 184
  };

  const TROOP_TIERS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10'];

  const TROOP_CLASSES = [
    {
      id: 'shielder',
      label: { ar: 'مشاة', en: 'Infantry' },
      img: 'assets/unit-infantry.webp?v=tactikops12',
      alt: { ar: 'مجسم المشاة — TactikOps', en: 'Infantry 3D Unit — TactikOps' },
      svg: TACTICAL_SVGS.shielder
    },
    {
      id: 'ranger',
      label: { ar: 'رماة', en: 'Marksman' },
      img: 'assets/unit-marksman.webp?v=tactikops12',
      alt: { ar: 'مجسم الرماة — TactikOps', en: 'Marksman 3D Unit — TactikOps' },
      svg: TACTICAL_SVGS.ranger
    },
    {
      id: 'rider',
      label: { ar: 'فرسان', en: 'Lancer' },
      img: 'assets/unit-lancer.webp?v=tactikops12',
      alt: { ar: 'مجسم الفرسان — TactikOps', en: 'Lancer 3D Unit — TactikOps' },
      svg: TACTICAL_SVGS.rider
    }
  ];

  const CALC_MODES = [
    {
      id: 'by_count',
      num: '01',
      svg: TACTICAL_SVGS.mode_count,
      title: { ar: 'حسب العدد', en: 'By Count' },
      desc: {
        ar: 'تسريعات ونقاط عدد محدد.',
        en: 'Speedups & points for troop count.'
      },
      short: { ar: 'العدد', en: 'Count' }
    },
    {
      id: 'by_speedups',
      num: '02',
      svg: TACTICAL_SVGS.mode_speedups,
      title: { ar: 'حسب التسريعات', en: 'By Speedups' },
      desc: {
        ar: 'كم جندي يجيبها رصيدك.',
        en: 'Troops & points from speedups.'
      },
      short: { ar: 'التسريعات', en: 'Speedups' }
    },
    {
      id: 'by_target_points',
      num: '03',
      svg: TACTICAL_SVGS.mode_points,
      title: { ar: 'هدف الصندوق', en: 'Chest Target' },
      desc: {
        ar: 'أقل جنود لإغلاق النقاط.',
        en: 'Minimum troops to lock chest.'
      },
      short: { ar: 'هدف الصندوق', en: 'Chest Goal' }
    }
  ];

  const TROOP_EVENT_PRESETS = [
    {
      id: 'seasonal',
      title: { ar: 'الموسمية', en: 'Seasonal' },
      badge: { ar: 'موثّق 100%', en: 'Verified' },
      verified: true
    },
    {
      id: 'vs',
      title: { ar: 'مبارزة VS', en: 'Alliance VS' },
      badge: { ar: 'قيم سيرفرك', en: 'Custom' },
      verified: false
    },
    {
      id: 'kots',
      title: { ar: 'ملك البحار', en: 'King of Seas' },
      badge: { ar: 'قيم سيرفرك', en: 'Custom' },
      verified: false
    },
    {
      id: 'custom',
      title: { ar: 'مخصصة', en: 'Custom' },
      badge: { ar: 'يدوي', en: 'Manual' },
      verified: false
    }
  ];

  const UPCOMING_TOOLS = [
    {
      id: 'pro_vision_scan',
      title: {
        ar: 'تحليل لقطات الشاشة الفوري — Pro قريباً',
        en: 'Instant Screenshot Analysis — Pro Soon'
      },
      subtitle: {
        ar: 'ارفع لقطة الثكنة أو تقرير المعركة للحساب والتحليل التكتيكي خلال ثانيتين — معالجة لحظية بصفر تخزين.',
        en: 'Upload a barracks or battle report screenshot for 2-second tactical math — instant zero-retention processing.'
      },
      svg: TACTICAL_SVGS.pro_vision_scan
    },
    {
      id: 'rally_sync',
      title: { ar: 'تزامن الحشود والمبنى', en: 'Rally Sync Timer' },
      subtitle: {
        ar: 'توقيت وصول الحشود بدقة الثانية.',
        en: 'Second-accurate multi-rally landing sync.'
      },
      svg: TACTICAL_SVGS.rally_sync
    }
  ];

  function getUtcDayStartMs(dateObj = new Date()) {
    return Date.UTC(dateObj.getUTCFullYear(), dateObj.getUTCMonth(), dateObj.getUTCDate(), 0, 0, 0, 0);
  }

  function resolveDistrictProfile(districtNum, heroGen, lang) {
    const L = activeLang(lang);
    const cleaned = String(districtNum || '').replace(/\D/g, '').slice(0, 8);
    const hasDistrict = cleaned.length > 0;
    const validGen = HERO_GENERATIONS.find(g => g.gen === heroGen) || null;

    if (!validGen) {
      return {
        hasDistrict,
        districtNum: cleaned,
        hasGen: false,
        gen: '',
        stageTitle: L === 'en' ? 'Gen Unset' : 'الجيل غير محدد',
        tip: L === 'en'
          ? 'Set your current duel day once — auto-tracks at 00:00 UTC.'
          : 'حدّد يوم جولتك مرة واحدة للمتابعة التلقائية بـ UTC.',
        features: {
          baseSystems: true,
          cargoShips: false,
          oasisShop: false,
          lumenEra: false,
          exclusiveGear: false,
          svsRaid: false
        },
        unlocks: []
      };
    }

    return {
      hasDistrict,
      districtNum: cleaned,
      hasGen: true,
      gen: validGen.gen,
      stageTitle: validGen.stageTitle[L],
      tip: validGen.tip[L],
      features: { ...validGen.features },
      unlocks: [...validGen.unlocks[L]]
    };
  }

  function getTrackedAllianceDuelDay(anchorDayValue, anchorUtcMs, districtProfile, nowDate = new Date(), lang) {
    const L = activeLang(lang);
    const hasAnchor = Number.isInteger(anchorDayValue)
      && anchorDayValue >= 0
      && anchorDayValue <= 6
      && Number.isFinite(anchorUtcMs);

    if (!hasAnchor) {
      return {
        configured: false,
        day: null,
        isRestDay: false,
        shortLabel: L === 'en' ? 'Day Unset' : 'ضبط اليوم',
        stageLabel: L === 'en' ? 'Select current Alliance Duel day (1–6 or Off-Cycle)' : 'اختر يوم مبارزة التحالف الحالي (1–6 أو خارج الجولة)',
        detailLabel: L === 'en' ? 'Not set — pick current day once for UTC tracking' : 'غير محدد — اختر يومك الحالي للمتابعة بتوقيت UTC'
      };
    }

    const todayUtcMs = getUtcDayStartMs(nowDate);
    const deltaDays = Math.round((todayUtcMs - anchorUtcMs) / 86400000);
    const currentDay = (((anchorDayValue + deltaDays) % 7) + 7) % 7;
    const hasSvs = Boolean(districtProfile?.features?.svsRaid);

    if (currentDay === 0) {
      if (L === 'en') {
        const restDetail = hasSvs
          ? 'Off-Cycle: SvS Field Relief (up to 100% wounded recovery)'
          : 'Off-Cycle: Rest & prep before next duel cycle';
        return {
          configured: true, day: 0, isRestDay: true,
          shortLabel: hasSvs ? 'SvS Relief' : 'Off-Cycle',
          stageLabel: restDetail, detailLabel: restDetail
        };
      }
      const restDetailAr = hasSvs
        ? 'خارج الجولة: إغاثة ميدانية بعد SvS (حتى 100%)'
        : 'خارج الجولة: راحة واستعداد للدورة القادمة';
      return {
        configured: true, day: 0, isRestDay: true,
        shortLabel: hasSvs ? 'إغاثة SvS' : 'خارج الجولة',
        stageLabel: restDetailAr, detailLabel: restDetailAr
      };
    }

    const stage = ALLIANCE_DUEL_STAGES.find(s => s.day === currentDay) || ALLIANCE_DUEL_STAGES[0];
    const stageName = (currentDay === 6 && hasSvs && stage.svsTitle) ? stage.svsTitle[L] : stage.title[L];

    if (L === 'en') {
      return {
        configured: true, day: currentDay, isRestDay: false,
        shortLabel: `Day ${currentDay}`,
        stageLabel: stageName,
        detailLabel: `UTC: ${stageName}`
      };
    }
    return {
      configured: true, day: currentDay, isRestDay: false,
      shortLabel: `اليوم ${currentDay}`,
      stageLabel: stageName,
      detailLabel: `UTC: ${stageName}`
    };
  }

  function getFilteredAllianceDuelStages(districtProfile, lang) {
    const L = activeLang(lang);
    const features = districtProfile?.features || HERO_GENERATIONS[0].features;
    return ALLIANCE_DUEL_STAGES.map(st => {
      const title = (st.day === 6 && features.svsRaid && st.svsTitle) ? st.svsTitle[L] : st.title[L];
      const tasks = st.tasksList
        .filter(item => !item.requires || Boolean(features[item.requires]))
        .map(item => item[L])
        .join(' + ');
      return { day: st.day, title, tasks };
    });
  }

  return {
    PRIVATE_VOTE_ENDPOINT,
    HERO_GENERATIONS,
    DUEL_DAY_OPTIONS,
    ALLIANCE_DUEL_STAGES,
    COUNTRY_FLAGS,
    TACTICAL_SVGS,
    VERIFIED_SEASONAL_POINTS,
    TIER_BASE_TIME_WEIGHT,
    TROOP_TIERS,
    TROOP_CLASSES,
    CALC_MODES,
    TROOP_EVENT_PRESETS,
    UPCOMING_TOOLS,
    getUtcDayStartMs,
    resolveDistrictProfile,
    getTrackedAllianceDuelDay,
    getFilteredAllianceDuelStages
  };
})();
