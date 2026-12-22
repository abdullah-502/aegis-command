/* =====================================================================
   AEGIS COMMAND OS — FOCUSED LAUNCH DATA (js/data.js)
   Verified Seasonal Points • Locked Upcoming Modules • Game Cartridges
   ===================================================================== */
'use strict';

window.AEGIS_DATA = (() => {
  const ASSETS = {
    building: 'assets/building-stage.jpg',
    wheel: 'assets/wheel-disc.jpg',
    shielder: 'assets/unit-shielder.jpg',
    ranger: 'assets/unit-ranger.jpg',
    rider: 'assets/unit-rider.jpg'
  };

  // Official verified Seasonal Event troop points (T1-T10)
  const VERIFIED_SEASONAL_POINTS = {
    T1: 5,
    T2: 7,
    T3: 10,
    T4: 15,
    T5: 22,
    T6: 32,
    T7: 46,
    T8: 64,
    T9: 88,
    T10: 118
  };

  // Relative base training time weights (used strictly to compare Promotion vs Fresh at player's calibrated speed)
  const TIER_BASE_TIME_WEIGHT = {
    T1: 12,
    T2: 17,
    T3: 24,
    T4: 34,
    T5: 48,
    T6: 66,
    T7: 88,
    T8: 114,
    T9: 146,
    T10: 184
  };

  const TROOP_TIERS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10'];

  const TROOP_EVENT_PRESETS = [
    { id: 'seasonal', title: 'الفعالية الموسمية', badge: 'موثّق 100% ✓', verified: true },
    { id: 'vs', title: 'مبارزة التحالف (VS)', badge: 'مخصص للسيرفر', verified: false },
    { id: 'kots', title: 'ملك البحار', badge: 'مخصص للسيرفر', verified: false },
    { id: 'custom', title: 'فعالية مخصصة', badge: 'مخصص', verified: false }
  ];

  // Infer Hero Generation (G1-G4) from District/Server number (with manual override supported)
  function inferGenFromDistrict(districtNum) {
    const n = parseInt(String(districtNum || '').replace(/\D/g, ''), 10);
    if (!Number.isFinite(n) || n <= 0) return 'G2';
    if (n <= 180) return 'G4';
    if (n <= 340) return 'G3';
    if (n <= 520) return 'G2';
    return 'G1';
  }

  const GAMES_CONFIG = {
    beacon: {
      id: 'beacon',
      status: 'live',
      name: 'منارة النجاة',
      enName: 'Last Beacon: Survival',
      tag: 'LAST_BEACON_SURVIVAL',
      rgb: [255, 107, 26],
      troopClasses: [
        { id: 'shielder', label: 'مدرّعون', en: 'Shielder', img: ASSETS.shielder },
        { id: 'ranger', label: 'رماة', en: 'Ranger', img: ASSETS.ranger },
        { id: 'rider', label: 'فرسان', en: 'Rider', img: ASSETS.rider }
      ]
    },
    whiteout: {
      id: 'whiteout',
      status: 'coming_soon',
      name: 'النجاة في الصقيع',
      enName: 'Whiteout Survival',
      tag: 'WHITEOUT_SURVIVAL',
      rgb: [255, 107, 26]
    },
    lastwar: {
      id: 'lastwar',
      status: 'coming_soon',
      name: 'Last War',
      enName: 'Last War: Survival',
      tag: 'LAST_WAR_SURVIVAL',
      rgb: [255, 107, 26]
    },
    rok: {
      id: 'rok',
      status: 'coming_soon',
      name: 'Rise of Kingdoms',
      enName: 'Rise of Kingdoms',
      tag: 'RISE_OF_KINGDOMS',
      rgb: [255, 107, 26]
    }
  };

  // All other tools locked cleanly with "قريباً" until verified 100%
  const LOCKED_MODULES = [
    {
      id: 'rally_sync',
      tag: 'BUILDING_RALLY',
      title: 'مسرح «المبنى» وتزامن الحشود',
      subtitle: 'توقيت انطلاق الحشود والاصطدام المتزامن للمباني والأبراج.',
      thumb: ASSETS.building
    },
    {
      id: 'hero_wheel',
      tag: 'HERO_WHEEL',
      title: 'عجلة الأبطال (G1–G4)',
      subtitle: 'حساب الجواهر وعتبات الصناديق 10 / 35 / 70 / 120 لفة.',
      thumb: ASSETS.wheel
    },
    {
      id: 'event_card',
      tag: 'EVENT_CARDS',
      title: 'مولّد بطاقات الفعاليات (PNG)',
      subtitle: 'تصميم جداول أسبوعية واضحة جاهزة لديسكورد والتحالف.',
      thumb: ASSETS.ranger
    },
    {
      id: 'gear_scan',
      tag: 'GEAR_INSPECTOR',
      title: 'فحص العتاد بالصور',
      subtitle: 'قراءة قطع العتاد وترتيب أولويات التطوير حسب جيل المقاطعة.',
      thumb: ASSETS.shielder
    },
    {
      id: 'hero_wiki',
      tag: 'HERO_CODEX',
      title: 'موسوعة الأبطال',
      subtitle: 'دليل أبطال G1–G4 وأفضل قادة الحشد والدعم المضمون.',
      thumb: ASSETS.rider
    },
    {
      id: 'voice_guard',
      tag: 'SHIELD_GUARD',
      title: 'صفارة إنذار الدرع',
      subtitle: 'تنبيه فوري قبل انتهاء درع القلعة لحماية جيشك.',
      thumb: null
    },
    {
      id: 'code_sniper',
      tag: 'GIFT_CODES',
      title: 'راصد أكواد الهدايا',
      subtitle: 'متابعة وتفعيل أكواد الهدايا الرسمية لجميع أعضاء التحالف.',
      thumb: null
    },
    {
      id: 'other_games',
      tag: 'MULTI_GAME',
      title: 'بقية الألعاب (الصقيع • Last War • RoK)',
      subtitle: 'حاسبات موثّقة بنفس الدقة لألعاب الاستراتيجية الأخرى.',
      thumb: null
    }
  ];

  return {
    ASSETS,
    VERIFIED_SEASONAL_POINTS,
    TIER_BASE_TIME_WEIGHT,
    TROOP_TIERS,
    TROOP_EVENT_PRESETS,
    GAMES_CONFIG,
    LOCKED_MODULES,
    inferGenFromDistrict
  };
})();
