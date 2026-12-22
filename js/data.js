/* =====================================================================
   AEGIS — CLEAN FOCUSED DATA (js/data.js)
   Verified Seasonal Points • 3 Wizard Modes • 2 Upcoming Tools
   Private Silent Voting Endpoint (Empty by default = 0 network errors)
   ===================================================================== */
'use strict';

window.AEGIS_DATA = (() => {
  // Private FormSubmit AJAX endpoint (secret token — zero personal email in code, zero public counters)
  const PRIVATE_VOTE_ENDPOINT = 'https://formsubmit.co/ajax/e5f40a45bad681d74c96ba66cb636d57';

  // Server Generation options & tailored single-line tactical recommendations
  const SERVER_GENS = [
    {
      id: 'G1',
      label: 'G1',
      ageLabel: '<45 يوم',
      tip: 'ركّز شظاياك على نوح، واحفظ تسريعاتك لأيام مبارزة التحالف بدلاً من صرفها فوراً.'
    },
    {
      id: 'G2',
      label: 'G2',
      ageLabel: '>45 يوم',
      tip: 'متجر الواحة يفتح حول اليوم 48 لشظايا G2 مجاناً — أولوية التطوير: كولين ثم زوي.'
    },
    {
      id: 'G3',
      label: 'G3',
      ageLabel: '>135 يوم',
      tip: 'أولوية التطوير: كايتو ثم مارسيلو — استعد لغارة التحالف (SvS) وتذكّر الإغاثة الميدانية 100%.'
    },
    {
      id: 'G4',
      label: 'G4',
      ageLabel: '>225 يوم',
      tip: 'أدريان دعم S مضمون (+25%) — وزّع دفعات التدريب بين يوم التدريب وأيام التسريع لتحصيل مزدوج.'
    }
  ];

  // Verified 6-stage Alliance Duel (VS) reference table (no guessed point numbers)
  const ALLIANCE_DUEL_STAGES = [
    {
      day: 1,
      title: 'المرحلة 1 (توسّع سريع)',
      tasks: 'سفن البضائع + تسريعات بناء/أبحاث (بدون ياقوت).'
    },
    {
      day: 2,
      title: 'المرحلة 2 (نمو الأبطال)',
      tasks: 'سفن البضائع + نجوم الأبطال (برتقالي/بنفسجي/أزرق).'
    },
    {
      day: 3,
      title: 'المرحلة 3 (تطهير التهديدات)',
      tasks: 'سفن البضائع + وحوش Lv.1-40 + حشود قراصنة Lv.1-7.'
    },
    {
      day: 4,
      title: 'المرحلة 4 (تدريب الجنود)',
      tasks: 'تدريب الجنود T1-T10 + عتاد حصري + نوى ذكية.'
    },
    {
      day: 5,
      title: 'المرحلة 5 (جاهزية كاملة)',
      tasks: 'مهام استخبارات + أجزاء الدرون + تسريعات (بناء/أبحاث/تدريب — بدون ياقوت).'
    },
    {
      day: 6,
      title: 'المرحلة 6 (طفرة القوة / غارة SvS للسيرفرات الأقدم)',
      tasks: 'تسريعات (بناء/أبحاث/تدريب) + شظايا أبطال برتقالية + عتاد حصري.'
    }
  ];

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

  // Relative base training time weights for Promotion vs Fresh comparison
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

  const TROOP_CLASSES = [
    { id: 'shielder', label: 'مدرّعون', en: 'Shielder', img: ASSETS.shielder },
    { id: 'ranger', label: 'رماة', en: 'Ranger', img: ASSETS.ranger },
    { id: 'rider', label: 'فرسان', en: 'Rider', img: ASSETS.rider }
  ];

  const CALC_MODES = [
    {
      id: 'by_count',
      num: '01',
      title: 'تدريب أو ترقية عدد معيّن',
      desc: 'أدخل عدد الجنود المطلوب لتعرف التسريعات والدفعات والنقاط بالضبط.',
      tag: 'حسب العدد'
    },
    {
      id: 'by_speedups',
      num: '02',
      title: 'عندي تسريعات وأبي أعرف كم تجيب',
      desc: 'أدخل رصيد التسريعات المتاح لديك لنحسب لك عدد الجنود والنقاط.',
      tag: 'حسب التسريعات'
    },
    {
      id: 'by_target_points',
      num: '03',
      title: 'عندي هدف نقاط صندوق',
      desc: 'أدخل هدف النقاط المطلوب لتعرف أقل عدد جنود وتسريعات بدون هدر.',
      tag: 'هدف النقاط'
    }
  ];

  const TROOP_EVENT_PRESETS = [
    { id: 'seasonal', title: 'الفعالية الموسمية', badge: 'موثّق 100% ✓', verified: true },
    { id: 'vs', title: 'مبارزة التحالف (VS)', badge: 'خانتان محفوظتان', verified: false },
    { id: 'kots', title: 'ملك البحار', badge: 'خانتان محفوظتان', verified: false },
    { id: 'custom', title: 'فعالية مخصصة', badge: 'خانتان محفوظتان', verified: false }
  ];

  // Exactly 2 upcoming tools for quiet private voting (zero public counters)
  const UPCOMING_TOOLS = [
    {
      id: 'rally_sync',
      title: 'مسرح الحشود وتزامن المبنى',
      subtitle: 'تنسيق وصول الحشود على المبنى والأبراج بدقة الثانية.',
      thumb: ASSETS.building
    },
    {
      id: 'alliance_codex',
      title: 'مولّد بطاقات التحالف وموسوعة الأبطال',
      subtitle: 'بطاقات PNG جاهزة لديسكورد + دليل الـ 25 بطل ودعم الحشد.',
      thumb: ASSETS.wheel
    }
  ];

  // Infer Hero Generation (G1-G4) from District/Server number
  function inferGenFromDistrict(districtNum) {
    const n = parseInt(String(districtNum || '').replace(/\D/g, ''), 10);
    if (!Number.isFinite(n) || n <= 0) return 'G2';
    if (n <= 180) return 'G4';
    if (n <= 340) return 'G3';
    if (n <= 520) return 'G2';
    return 'G1';
  }

  return {
    PRIVATE_VOTE_ENDPOINT,
    SERVER_GENS,
    ALLIANCE_DUEL_STAGES,
    ASSETS,
    VERIFIED_SEASONAL_POINTS,
    TIER_BASE_TIME_WEIGHT,
    TROOP_TIERS,
    TROOP_CLASSES,
    CALC_MODES,
    TROOP_EVENT_PRESETS,
    UPCOMING_TOOLS,
    inferGenFromDistrict
  };
})();
