/* =====================================================================
   TactikOps — Lean Tactical Bilingual Engine (js/i18n.js)
   Zero Emojis • Sharp Player/Leader Copy • Zero Language Leakage
   ===================================================================== */
'use strict';

window.TACTIKOPS_I18N = (() => {
  const STORAGE_LANG = 'tactikops_lang_v1';

  const DICT = {
    ar: {
      meta: {
        title: 'TactikOps | تاكتيك أوبس — أدوات وحاسبة منارة النجاة',
        description: 'TactikOps | تاكتيك أوبس — حاسبة الجنود والتسريعات وترقية الوحدات، ومقارِن الشحن الرسمي الآمن لمنارة النجاة (Last Beacon Survival).'
      },
      header: {
        gameBadge: 'منارة النجاة',
        plansBtn: 'خططي'
      },
      nav: {
        aria: 'أدوات TactikOps',
        troopCalc: 'حاسبة التدريب',
        topupCalc: 'مقارِن الشحن',
        soonBadge: 'قريباً'
      },
      hero: {
        title: 'غرفة عمليات منارة النجاة',
        subtitle: 'حساب الجنود والتسريعات ومقارنة قنوات الشحن الرسمية — بلا حشو.'
      },
      strip: {
        editTitle: 'تعديل يوم المقاطعة والجيل',
        edit: 'ضبط',
        statePrefix: 'مقاطعة #',
        genUnset: 'الجيل'
      },
      stepper: {
        aria: 'مسار الحسبة',
        step1: 'الهدف',
        step2: 'التكوين',
        step3: 'الدفعة',
        step4: 'النتيجة'
      },
      step1: {
        title: 'اختر هدف الحسبة',
        subtitle: 'اضغط للانتقال مباشرة للتكوين.',
        cta: 'اختيار',
        arrow: '←'
      },
      step2: {
        title: 'التكوين والكمية',
        modeCaption: 'الوضع: {title}',
        changeGoal: 'تغيير الهدف',
        opNew: 'تدريب جديد',
        opPromote: 'ترقية جنود',
        opPromoteNote: 'Lv.10+',
        unitLabel: 'الوحدة',
        eventTitle: 'الفعالية',
        eventSub: 'دقة 100%',
        tierLabel: 'المستوى',
        tierSelected: '{tier}',
        promoPath: 'مسار الترقية',
        promoFrom: 'من:',
        promoTo: 'إلى:',
        promoDiffDetail: 'فارق {from} ← {to}: <strong class="mono-num text-white">{toPts} − {fromPts} = {pts} نقطة/جندي</strong>',
        newPtsDetail: '{tier}: <strong class="mono-num text-white">{pts} نقطة/جندي</strong>',
        tableDefaultBadge: 'تقديري قابل للمعايرة',
        tableCalibratedBadge: 'معايَر بشاشتك',
        vsDayNote: 'اليوم 4 يحتسب تخريج الجنود • اليوم 5–6 يحتسب تسريعات التدريب.',
        customEventWarn: 'أدخل نقاط <strong>{title}</strong> من سيرفرك أو استخدم المعايرة المتقدمة (تُحفظ تلقائياً).',
        customPromoLabel: 'صافي نقاط الترقية ({from} ← {to})',
        customNewLabel: 'نقاط الجندي ({tier})',
        customTroopPh: '118',
        customSpeedLabel: 'نقاط دقيقة التسريع',
        customSpeedPh: '0',
        askTroopsNew: 'عدد الجنود المطلوب تدريبه',
        askTroopsPromote: 'عدد الجنود المطلوب ترقيته',
        askSpeedups: 'رصيد التسريعات المتاح',
        askPoints: 'هدف نقاط الصندوق',
        days: 'أيام',
        hours: 'ساعات',
        mins: 'دقائق',
        day1: '1ي',
        day3: '3ي',
        day7: '7ي',
        day14: '14ي',
        clear: 'تصفير',
        back: 'رجوع',
        editBatch: 'الدفعة',
        fastCalc: 'احسب الآن',
        nextBatch: 'التالي: سرعة الدفعة'
      },
      step3: {
        title: 'سرعة الدفعة والبوفات',
        subtitle: 'تُحفظ القيم تلقائياً على جهازك.',
        campDataTitle: 'الدفعة الواحدة',
        speedPill: '{sec} ث/جندي',
        batchSizeLabel: 'سعة الدفعة (جندي)',
        batchDurationLabel: 'وقت الدفعة',
        hours: 'ساعات',
        mins: 'دقائق',
        batchSummary: 'الفعلي: {size} جندي / {dur}',
        currentSpeedLabel: 'سرعة التدريب الحالية (%)',
        currentSpeedHint: 'تُطبق معادلة المقام التراكمي: الوقت الأساسي ÷ (1 + الحالية + الوزارة + المؤقت)',
        ministryBuffLabel: 'بوف الوزارة (منصب رسمي)',
        ministryRealSavePreview: 'معامل السرعة {d0}× ← {d1}× • توفير حقيقي {pct}%',
        ministryNewBatchWarn: 'بوف الوزارة ينطبق فقط على الدفعات الجديدة التي تبدأ بعد تولي المنصب.',
        tempBuffsLabel: 'بوفات الأوامر المؤقتة',
        noBuffs: 'مطفأة',
        activeBuffs: '{list}',
        advTitle: 'إعدادات متقدمة (معايرة الثكنة والنقاط + تقويم المقاطعة UTC)',
        advHint: 'اختياري',
        calSectionTitle: 'صمّام معايرة الثكنة والفعالية',
        calResetBtn: 'استعادة الافتراضي',
        calPointsTitle: 'معايرة نقاط الجندي في فعاليتك الحالية',
        calTargetPtsLabel: 'نقاط الفئة الهدف ({tier})',
        calFromPtsLabel: 'نقاط الفئة السابقة ({tier})',
        calBarracksTitle: 'معايرة وقت دفعة واحدة من ثكنتك ({tier})',
        calModeShown: 'الوقت الظاهر بشاشتك',
        calModeBase: 'الوقت الأساسي (0%)',
        calSizeLabel: 'سعة الدفعة',
        calSecs: 'ثوانٍ',
        calInferredLine: 'الأساسي المستنتج (0%): {base} ث/جندي • الفعلي الآن: {eff} ث/جندي',
        calDefaultHint: 'اتركها فارغة لاستخدام الجدول الافتراضي، أو أدخل أرقام شاشتك لمطابقة 100.00%.',
        calendarNote: 'اختر يوم مبارزة التحالف الحالي مرة واحدة للمتابعة التلقائية بـ UTC.',
        stateLabel: 'رقم المقاطعة (اختياري)',
        statePh: '31',
        duelDayLabel: 'يوم مبارزة التحالف الحالي',
        genLabel: 'جيل الأبطال المفتوح',
        trustNote: 'حفظ محلي صامت (localStorage) — بلا تسجيل دخول أو بيانات حساب.',
        backDetails: 'رجوع',
        saveAndCalc: 'عرض النتيجة'
      },
      buffs: {
        ministry50: 'بوف الوزارة +50%',
        speed10: 'أمر مؤقت +10%',
        speed20: 'أمر مؤقت +20%',
        speed50: 'بوف الوزارة +50%',
        cap200: 'سعة +200%',
        ministrySum: 'وزارة +50% (توفير {pct}%)',
        speedSum: 'مؤقت +{pct}%',
        capSum: 'سعة +200%'
      },
      step4: {
        title: 'النتيجة النهائية',
        editDetails: 'تعديل',
        opPromote: 'ترقية {from} ← {to}',
        opNew: 'تدريب {tier}',
        missingPts: 'أدخل <strong>نقاط الجندي</strong> في «{title}» بالخطوة 2 لحساب النقاط.',
        ptsBreakdown: 'جنود: <span class="mono-num text-white">{troopPts}</span> + تسريعات: <span class="mono-num text-accent-2">{speedPts}</span>',
        priPointsTitle: 'إجمالي النقاط',
        priPointsVal: '{pts}',
        priPointsUnit: 'نقطة',
        priPointsSub: '{troops} جندي • {event}',
        priSpeedTitleNew: 'الجنود الناتجون',
        priSpeedTitlePromote: 'الجنود المُرقّون',
        priTroopsVal: '{troops}',
        priTroopsUnit: 'جندي',
        priSpeedSubPts: 'النقاط: {pts}',
        priSpeedSubNeed: 'أدخل نقاط الفعالية في الخطوة 2',
        priGoalTitle: 'أقل عدد مطلوب',
        priGoalSubOk: 'يحقق {pts} نقطة بدقة',
        priGoalSubNeed: 'أدخل نقاط الفعالية في الخطوة 2',
        secPointsTitle: 'النقاط المحصودة',
        secTimeTitle: 'التسريعات المطلوبة',
        secUnused: 'فائض: {dur}',
        secMins: '{mins} دقيقة',
        secBatchesTitle: 'الدفعات',
        secBatchesVal: '{count} دفعة',
        secBatchesSub: '{exact} × {size} جندي',
        preStartTitle: 'البدء المسبق:',
        preStartBody: 'ابدأ دفعة (<span class="mono-num text-white">{size}</span>) قبل التصفير بـ <strong class="mono-num text-accent-2">{dur}</strong> للاستلام بدون تسريع.',
        ministryCardTitle: 'مقارنة بوف الوزارة (+50%)',
        ministryStatusOn: 'مفعّل في النتيجة',
        ministryStatusOff: 'معاينة قبل التفعيل',
        ministryMultiplierLine: 'معامل السرعة: {d0}× ← {d1}× (قانون المقام التراكمي)',
        ministryRealSaveLabel: 'التوفير الحقيقي في الوقت',
        ministryNotRawNote: 'وليس 50% خام',
        ministryWithoutLabel: 'بدون الوزارة',
        ministryWithLabel: 'مع الوزارة (+50%)',
        ministrySavedLabel: 'الوقت الموفّر فعلياً',
        ministryExtraTroopsLabel: 'جنود إضافيون بنفس التسريعات',
        ministryWarning: 'بوف الوزارة ينطبق فقط على الدفعات الجديدة التي تبدأ بعد تولي المنصب.',
        radarTitle: 'رادار التدريب التكتيكي',
        radarTag: 'RADAR',
        radarDay4Title: 'توقيت اليوم الذهبي — اليوم 4 مقابل اليوم 5 و6',
        radarDay4Body: 'اليوم 4 يحتسب تخريج الجنود (T1–T10) بينما تسريعات التدريب تُحتسب في اليوم 5 و6 — ابدأ دفعة ضخمة في اليوم 4 أو نسّق صرف التسريعات حسب أولوية التحالف.',
        radarOffDayTitle: 'خارج أيام التدريب ({day})',
        radarOffDayBody: 'لا تحرق تسريعات التدريب الآن — انتظر اليوم 4 (تدريب الجنود) أو اليوم 5–6 (تسريعات التدريب) لحصد نقاط مبارزة التحالف.',
        radarSpeedupDayTitle: 'نافذة تسريعات التدريب نشطة ({day})',
        radarSpeedupDayBody: 'تسريعات التدريب تُحتسب اليوم في نقاط المبارزة — استهلك بطاقات التسريع المخصصة وتجنب الياقوت.',
        radarRubyTitle: 'قاعدة الياقوت (No-Ruby Speedup Rule)',
        radarRubyBody: 'تسريع التدريب بالياقوت (Rubies) لا يُحتسب ضمن مهام التسريعات في اليوم 5 و6.',
        radarPromoTitle: 'رادار كفاءة الترقية (+{pct}%)',
        radarPromoBodyActive: 'ترقية {from} ← {to} تتفوق على التدريب الجديد بـ +{pct}% نقطة/ساعة تسريع. تحقق من وجود مخزون جنود كافٍ ({troops} جندي {from}) قبل الاعتماد عليها بالكامل.',
        radarPromoBodyHint: 'ترقية {from} ← {to} تحقق كفاءة أعلى بـ +{pct}% نقطة/ساعة من تدريب {to} جديد — تحقق من امتلاك مخزون كافٍ من {from} إذا رغبت بالتحول للترقية.',
        cmpTitle: 'الترقية مقابل التدريب الجديد',
        cmpTimeBadge: 'نفس الوقت: {dur}',
        cmpPromoHead: 'ترقية {from} ← {to}',
        cmpFreshHead: 'تدريب {to} جديد',
        cmpPtsPerHr: 'نقطة/ساعة',
        cmpTotalPts: 'إجمالي النقاط',
        cmpTroopsLabel: 'العدد',
        cmpArmyGain: 'زيادة الجيش',
        cmpPromoGain: '+0',
        cmpFreshGain: '+{fresh}',
        cmpDeltaPromo: 'الترقية أعلى كفاءة بـ {pct} • التدريب الجديد يضيف +{fresh} جندي',
        cmpDeltaFresh: 'التدريب الجديد يتفوق في النقاط ويضيف +{fresh} جندي',
        cmpDeltaNoPts: 'التدريب الجديد يضيف +{fresh} جندي لجيشك',
        timingToggle: 'جدول مبارزة التحالف (VS) ومرجع النقاط',
        timingShow: 'عرض',
        planLabelPh: 'اسم اختياري للخطة (مثلاً: يوم التدريب)...',
        copySummaryBtn: 'نسخ للتحالف',
        savePlanBtn: 'حفظ الخطة',
        newCalcBtn: 'حسبة جديدة',
        topupNudge: 'تحتاج شحناً لإغلاق الصندوق؟ قارن أرخص قناة رسمية لبلدك'
      },
      plans: {
        modalTitle: 'الخطط المحفوظة',
        modalSub: 'حفظ محلي حتى 5 خطط مع مقارنة فورية.',
        stripTitle: 'خطط محفوظة ({count}/5)',
        stripOpenAll: 'إدارة ومقارنة',
        emptyTitle: 'لا توجد خطط محفوظة',
        emptyDesc: 'اضغط «حفظ الخطة» من شاشة النتيجة لحفظها هنا.',
        autoTitlePromote: 'ترقية {from} ← {to}',
        autoTitleNew: 'تدريب {tier}',
        compareLatest: 'قارن أحدث خطتين',
        clearAll: 'مسح الكل',
        loadBtn: 'تحميل',
        copyBtn: 'نسخ',
        deleteBtn: 'حذف',
        compareBtn: 'مقارنة',
        comparingBtn: 'محددة',
        compareTitle: 'مقارنة خطتين',
        compareClose: 'إغلاق',
        metricTroops: 'الجنود',
        metricBatches: 'الدفعات',
        metricTime: 'الوقت',
        metricSaved: 'الوقت الموفّر',
        metricPoints: 'النقاط',
        metricEff: 'نقطة / ساعة تسريع',
        calBadgeCalibrated: 'معايَر بشاشتك',
        calBadgeDefault: 'تقديري',
        diffLabel: 'الفارق:',
        diffPtsHigher: 'الخطة 1 أعلى بـ +{pts} نقطة',
        diffPtsLower: 'الخطة 2 أعلى بـ +{pts} نقطة',
        diffPtsEqual: 'نقاط متساوية',
        diffEffHigher: 'وكفاءة +{pct}%/س',
        diffEffLower: 'وكفاءة {pct}%/س',
        diffTimeSavedA: 'والخطة 1 أوفر وقتاً بـ {dur}',
        diffTimeSavedB: 'والخطة 2 أوفر وقتاً بـ {dur}',
        diffTimeEqual: 'وبنفس المدة',
        diffNoPts: 'فارق الجنود: {troops}',
        troopsUnit: '{val} جندي',
        batchesUnit: '{val} دفعة',
        ptsUnit: '{val} نقطة',
        ptsPerHrUnit: '{val} ن/س',
        unset: '—',
        planA: 'خطة 1',
        planB: 'خطة 2'
      },
      duel: {
        heading: 'مراحل مبارزة التحالف (VS)',
        todayBadge: 'اليوم UTC',
        scopeServer: 'مقاطعة #{num} • {gen}',
        scopeGenOnly: '{gen}',
        scopeServerOnly: 'مقاطعة #{num}',
        scopeUnset: 'غير مضبوط',
        setupPrompt: 'حدّد يوم جولتك الحالي للمتابعة التلقائية بـ UTC.',
        setupBtn: 'ضبط اليوم',
        reminderPrefix: 'ابدأ دفعة ضخمة في اليوم 4 (تخريج الجنود) ونسّق تسريعات التدريب لليوم 5 و6 (بدون ياقوت)',
        svsYes: ' — يتبع اليوم 6 يوم إسعاف ساحة المعركة لاستعادة 100% من الجرحى مجاناً.',
        svsNo: ' — حدّث الجيل عند فتحه في مقاطعتك (عصر اللومن في G3).',
        seasonalRef: 'الجدول الافتراضي القابل للمعايرة:'
      },
      upcoming: {
        heading: 'الأدوات القادمة',
        subtitle: 'صوّت لتحديد الأولوية القادمة.',
        voteBtn: 'تصويت',
        votedBtn: 'تم التصويت'
      },
      footer: {
        disclaimer: 'مشروع مجتمعي مستقل — غير تابع لمطوري اللعبة. جميع الأيقونات أصلية 100%.',
        about: 'عن المنصة (v1.0)',
        terms: 'الشروط',
        privacy: 'الخصوصية',
        refund: 'الاسترجاع',
        contact: 'اقتراح / تواصل'
      },
      modals: {
        closeAria: 'إغلاق',
        aboutTitle: 'TactikOps — سجل الإصدار',
        aboutDesc: '<strong>TactikOps</strong> منصة أدوات تكتيكية مستقلة تبدأ بـ <strong>منارة النجاة</strong>: حسابات دقيقة، صفر تخمين، وصفر تتبع.',
        aboutLogTitle: 'v1.0',
        aboutItems: [
          'معادلة المقام التراكمي الدقيقة لحساب سرعة التدريب وبوف الوزارة ونسبة التوفير الحقيقية.',
          'تدريب وترقية T1–T10 مع مقارنة بصرية فورية وصمّام معايرة الثكنة والفعالية.',
          'رادار التدريب التكتيكي (تنبيه اليوم 4 مقابل 5–6، قاعدة الياقوت، وكفاءة الترقية).',
          'تقويم مبارزة التحالف 2026 (6 مراحل + يوم إسعاف ساحة المعركة) وملك البحار وعصر اللومن.',
          'ثنائي اللغة AR/EN + حفظ ومقارنة 5 خطط محلياً (النقاط، النقاط/ساعة، والوقت الموفّر).'
        ],
        privacyTitle: 'الخصوصية والأمان',
        p1Title: '1) حفظ محلي فقط',
        p1Body: 'تُحفظ الإعدادات محلياً عبر <span class="mono-num">localStorage</span> فقط.',
        p2Title: '2) صفر بيانات دخول',
        p2Body: 'لا نطلب كلمة مرور أو بيانات دخول للعبة أبداً.',
        p3Title: '3) الاستقلالية',
        p3Body: 'مشروع مجتمعي مستقل غير تابع لمطوري اللعبة.',
        contactTitle: 'اقتراح ميزة / تواصل',
        contactSub: 'أرسل فكرتك أو ملاحظتك مباشرة.',
        contactSenderLabel: 'الاسم أو التحالف (اختياري)',
        contactSenderPh: 'أبو فهد — KSA',
        contactMsgLabel: 'الرسالة',
        contactMsgPh: 'اكتب الفكرة باختصار...',
        contactSubmit: 'إرسال',
        contactCopy: 'نسخ النص',
        obTitle: 'ضبط تقويم المقاطعة (UTC)',
        obSub: 'اختر يومك الحالي مرة واحدة للمتابعة التلقائية يومياً.',
        obStateLabel: 'رقم المقاطعة (اختياري)',
        obDuelDayLabel: 'يوم مبارزة التحالف الحالي',
        obGenLabel: 'جيل الأبطال المفتوح',
        obSave: 'حفظ',
        obSkip: 'تخطّي',
        obCloseNoEdit: 'إغلاق',
        obCloseAria: 'إغلاق'
      },
      preview: {
        summaryTitle: 'ملخص التقويم (UTC)',
        stateLabel: 'مقاطعة #{num}',
        dayUnset: 'اختر يوم الجولة بالأعلى.',
        genUnset: 'اختر الجيل لتخصيص المهام.',
        unlocksTitle: 'الأنظمة المفعّلة:',
        todayUtc: 'اليوم (UTC):',
        autoAdvanceNote: 'يتقدم تلقائياً عند 00:00 UTC.'
      },
      toasts: {
        planSaved: 'تم حفظ الخطة.',
        planLoaded: 'تم تحميل الخطة.',
        planDeleted: 'تم حذف الخطة.',
        plansCleared: 'تم مسح الخطط.',
        planCopied: 'تم نسخ الخطة.',
        needTwoToCompare: 'احفظ خطتين على الأقل للمقارنة.',
        summaryCopied: 'تم نسخ الملخص للتحالف.',
        voteSaved: 'تم تسجيل صوتك.',
        serverSaved: 'تم حفظ تقويم المقاطعة.',
        calibrationReset: 'تمت استعادة الإعدادات الافتراضية للمعايرة.',
        needMsg: 'اكتب رسالتك أولاً.',
        ideaSent: 'تم الإرسال — شكراً لك.',
        needCopyMsg: 'اكتب رسالتك أولاً.',
        ideaCopied: 'تم النسخ.'
      },
      copy: {
        summaryTitle: 'ملخص التدريب — منارة النجاة ({meta})',
        summaryTitleNoMeta: 'ملخص التدريب — منارة النجاة',
        stateMeta: 'مقاطعة #{num}',
        opPromote: 'ترقية ({from} → {to})',
        opNew: 'تدريب جديد ({tier})',
        modeByCount: 'حسب العدد',
        modeBySpeedups: 'حسب التسريعات',
        modeByPoints: 'هدف الصندوق',
        lineOp: '• العملية: {op} | الوحدة: {unit}',
        lineEvent: '• الفعالية: {event} | الوضع: {mode}',
        lineCount: '• العدد: {troops} جندي ({batches} دفعة × {size})',
        lineTime: '• الوقت: {dur} ({mins} دقيقة)',
        linePoints: '• النقاط: {pts}',
        ptsValue: '{pts} نقطة',
        ptsUnset: 'غير محددة',
        linePreStart: '• البدء المسبق: قبل {dur}',
        ideaFrom: 'اقتراح TactikOps ({sender}):',
        ideaAnon: 'اقتراح TactikOps:'
      },
      duration: {
        day: 'ي', hour: 'س', min: 'د', sec: 'ث',
        join: ' ', zero: '0 د', cDay: 'ي', cHour: 'س', cMin: 'د'
      },
      topup: {
        step1Title: 'البلد والمتجر',
        step1Sub: 'اختر دولة حسابك ونظام الجهاز.',
        step2Title: 'الباقة والتكرار الشهري',
        step2Sub: 'اختر فئة الباقة وعدد مرات الشحن شهرياً.',
        step3Title: 'بطاقة الدفع',
        step3Sub: 'اختر قالب بطاقتك لحساب الكاش باك ورسوم الصرف بدقة.',
        step4Title: 'نتيجة المقارنة',
        crumbResult: 'المقارنة',
        nextBtn: 'التالي',
        backBtn: 'رجوع',
        showResultsBtn: 'عرض المقارنة',
        advTitle: 'إعدادات متقدمة (الصرف، البونص، القسائم، رسوم البطاقة والسقف)',
        advHint: 'تقديرية قابلة للتعديل',
        countryLabel: 'البلد والعملة',
        countryNote: '1 USD ≈ {fx} {cur} (تقديري)',
        deviceLabel: 'الجهاز والمتجر',
        packLabel: 'فئة الباقة ({cur})',
        currencyToggleAria: 'تبديل عملة العرض والإدخال',
        customPackBtn: 'مبلغ مخصص',
        customAmountLabel: 'مبلغ مخصص ({cur}):',
        fxRateLabel: 'سعر الصرف التقديري (مقابل 1 USD)',
        fxEstBadge: 'تقديري',
        monthlyLabel: 'الشحنات شهرياً',
        monthWord: 'شهر',
        cardLabel: 'قالب البطاقة',
        cbPctLabel: 'الكاش باك (%)',
        cbMinTxLabel: 'الحد الأدنى للعملية ({cur})',
        cbCapLabel: 'السقف الشهري ({cur})',
        fxPctLabel: 'رسوم العملة الأجنبية FX (%)',
        crossBorderPctLabel: 'رسوم التاجر الخارجي بالعملة المحلية / DCC (%)',
        webBonusLabel: 'بونص الويب الرسمي (%)',
        voucherDiscLabel: 'خصم القسائم المعتمدة (%)',
        appGalleryPointsLabel: 'خصم / نقاط AppGallery التقديرية (%)',
        appGalleryEstBadge: 'تقديري • قسمة دقيقة',
        usStateTaxLabel: 'ضريبة الولاية التقديرية (App Store / Google Play)',
        usStateTaxCustomPh: 'مخصص',
        overrideToggleBtn: 'تعديل السعر الظاهر في جهازك',
        overrideActiveBadge: 'سعر المتجر مخصص',
        overrideInputLabel: 'السعر الظاهر في {store} ({cur}):',
        overrideClearBtn: 'إعادة للجدول',
        overrideHint: 'يطابق السعر الفعلي على شاشتك بدقة 100%',
        madaFeaturedBadge: 'المرجع المحلي',
        billingForeignTag: 'فوترة USD',
        billingLocalCrossTag: 'محلي • تاجر خارجي',
        billingLocalDomesticTag: 'فوترة محلية',
        kpiBestTitle: 'المسار الأوفر (#1)',
        kpiMonthlyTitle: 'توفير شهري ({count}×)',
        kpiAnnualTitle: 'توفير سنوي (12 شهراً)',
        vsBaselineNote: 'مقابل المتجر ببطاقة عادية',
        bestBadge: '#1 الأوفر',
        capReachedBadge: 'سقف الكاش باك',
        gamerMinWarnBadge: 'أقل من الحد الأدنى ({min}) لكاش باك {pct}%',
        webBonusEventNote: 'ملاحظة: بونص العملة الإضافية يرفع القيمة، لكن احتساب نقاط فعاليات الشحن يتم عند إنفاق العملة على الحزم داخل اللعبة.',
        safetyOfficial: 'رسمي • صفر دخول',
        safetyVoucher: 'كود رقمي • صفر دخول',
        safetyBaseline: 'مرجع',
        routeWebTitle: 'مركز الشحن الرسمي (الويب)',
        routeWebSub: 'شحن UID مباشر بـ USD • بونص +{bonus}%',
        routeVoucherTitle: 'قسائم رقمية معتمدة',
        routeVoucherSub: 'كود رقمي آمن بـ USD • خصم {disc}%',
        routeInAppTitle: 'المتجر الرسمي ({store})',
        routeInAppSub: 'شراء داخل اللعبة ببطاقتك ({country})',
        routeBaselineTitle: 'المرجع: {store} ببطاقة عادية',
        routeBaselineSub: 'بطاقة بنك عادية ({country}) • 0% كاش باك',
        netCostLabel: 'المدفوع فعلياً من بطاقتك',
        effectiveCostLabel: 'التكلفة المكافئة بعد البونص',
        effectiveAfterBonus: 'التكلفة المكافئة بعد البونص (+{pct}%): {val}',
        effectiveAfterPoints: 'التكلفة المكافئة بعد نقاط AppGallery (+{pct}%): {val}',
        valuePerUnitLabel: 'القيمة لكل 1 {cur}',
        instantSavingsLabel: 'توفير/شحنة',
        annualSavingsLabel: 'سنوياً ({count}/شهر)',
        baselineZero: 'المرجع',
        bkBase: 'السعر الأساسي',
        bkFx: 'رسوم FX',
        bkCross: 'عابر حدود/DCC',
        bkFeeZero: 'رسوم',
        bkCb: 'كاش باك',
        savePctLabel: 'توفير {pct}%',
        radarTitle: 'رادار القرار التكتيكي',
        radarTag: 'RADAR',
        radarBasketTrapTitle: 'فخ الحد الأدنى ({min})',
        radarBasketTrapBody: 'الشحنة الواحدة ({single}) أقل من الحد الأدنى للبطاقة، فتخسر {loss} كاش باك في كل عملية. دمج {count} شحنات معاً ({bundle}) يوفر {gain} فوراً.',
        radarSplitTitle: 'استراتيجية تقسيم البطاقات',
        radarSplitBody: 'إنفاقك الشهري ({total}) يتجاوز سقف الكاش باك عند {capSpend}. ادفع أول {capSpend} ببطاقة الكاش باك ثم حوّل الباقي ({excess}) لبطاقة 0% رسوم لتوفير إضافي {monthly}/شهر ({annual}/سنة).',
        radarMccTitle: 'تنبيه فئة التاجر (MCC)',
        radarMccBody: 'تحقق أن المتجر يُصنّف ضمن فئة الألعاب (MCC) في بطاقتك لاستحقاق الـ {pct}%.',
        radarKwIosTitle: 'App Store الكويت يُفوتر بالدولار USD',
        radarKwIosBody: 'App Store في الكويت يفوتر بعملة USD فتُطبق رسوم الصرف الدولي. بطاقة 0% FX توفر {saveTx} للشحنة ({saveMo}/شهر) فوراً مقارنة ببطاقتك الحالية — أو استخدم Google Play المفوتر محلياً بالدينار.',
        radarKwIosZeroBody: 'App Store في الكويت يفوتر بعملة USD — بطاقتك الحالية (0% FX) تحميك من رسوم الصرف الدولي فوراً، بينما Google Play يفوتر محلياً بالدينار KWD.',
        radarEgTitle: 'عمولة تدبير العملة والحدود (مصر)',
        radarEgBody: 'تفرض البطاقات البنكية المصرية عمولة تدبير عملة / DCC تقارب 3% مع حدود إنفاق دولي شهرية؛ راجع سقف بطاقتك قبل التنفيذ.',
        radarWebTitle: 'تنبيه مركز الويب الرسمي',
        radarWebBody: 'بونص العملة (+{pct}%) يرفع القيمة الفعلية، لكن نقاط فعاليات الشحن داخل اللعبة تُحتسب عند إنفاق العملة على الحزم.',
        copyBtn: 'نسخ المقارنة',
        resetBtn: 'افتراضي',
        resetToast: 'تمت إعادة القيم الافتراضية.',
        copiedToast: 'تم نسخ مقارنة الشحن.',
        copyHeader: 'مقارنة الشحن ({country} • {cur}) — باقة {pack} (مرجع ${usd})',
        copyHeaderUsd: 'مقارنة الشحن ({country} • USD) — باقة ${usd}',
        copyMeta: 'المتجر: {store} | {count}× شهرياً',
        copyFxLine: 'سعر الصرف التقديري: 1 USD ≈ {fx} {cur}',
        copyStoreOverrideLine: 'سعر المتجر المخصص: {val}',
        copyStateTaxLine: 'ضريبة الولاية التقديرية: {pct}%',
        copyEffectiveLine: 'التكلفة المكافئة بعد البونص: {val}',
        copyAnnual: 'سنوياً',
        copyNote: 'أرقام تقديرية للقنوات الرسمية فقط — يُعتمد سعر صفحة الدفع.',
        disclaimerCompact: '<strong>إفصاح الشحن النظيف:</strong> قنوات رسمية فقط (يُمنع Login Top-Up ومشاركة كلمات المرور أو VPN). الأسعار والضرائب والبونص والكاش باك <strong>تقديرية</strong> ويُعتمد السعر النهائي عند الدفع. قد تحتوي الروابط المعتمدة مستقبلاً على عمولة إحالة (Affiliate) بلا تكلفة إضافية ودون تأثير على الترتيب. حفظ محلي فقط — صفر GPS.',
        lockTag: 'قيد المعايرة',
        lockTitle: 'قيد المعايرة والتدقيق المالي',
        lockBody: 'نراجع حالياً شرائح المتاجر والضرائب ورسوم البطاقات وسقوف الكاش باك لكل دولة لضمان دقة 100% قبل الفتح.',
        lockCta: 'سجّل اهتمامك بهذه الأداة',
        lockCtaDone: 'تم تسجيل اهتمامك',
        qaBannerLabel: 'وضع المعاينة الداخلية — QA (V2)',
        qaExitBtn: 'خروج وإعادة القفل'
      }
    },

    en: {
      meta: {
        title: 'TactikOps — Last Beacon Survival Troop Calculator & Tactical Tools',
        description: 'TactikOps — Precision troop training & promotion calculator, UTC Alliance Duel tracker, and clean official Top-Up Comparator for Last Beacon Survival.'
      },
      header: {
        gameBadge: 'Last Beacon',
        plansBtn: 'Plans'
      },
      nav: {
        aria: 'TactikOps Tools',
        troopCalc: 'Troop Calculator',
        topupCalc: 'Top-Up Comparator',
        soonBadge: 'SOON'
      },
      hero: {
        title: 'Last Beacon Tactical Ops',
        subtitle: 'Precision troop math, speedup batches, and official top-up comparison.'
      },
      strip: {
        editTitle: 'Edit district day and generation',
        edit: 'Edit',
        statePrefix: 'D#',
        genUnset: 'Gen'
      },
      stepper: {
        aria: 'Calculation flow',
        step1: 'Goal',
        step2: 'Setup',
        step3: 'Batch',
        step4: 'Result'
      },
      step1: {
        title: 'Select Goal',
        subtitle: 'Pick a mode to jump straight into setup.',
        cta: 'Select',
        arrow: '→'
      },
      step2: {
        title: 'Unit, Tier & Volume',
        modeCaption: 'Mode: {title}',
        changeGoal: 'Change goal',
        opNew: 'Fresh Train',
        opPromote: 'Promote',
        opPromoteNote: 'Lv.10+',
        unitLabel: 'Unit',
        eventTitle: 'Event',
        eventSub: '100% exact',
        tierLabel: 'Tier',
        tierSelected: '{tier}',
        promoPath: 'Promotion Path',
        promoFrom: 'From:',
        promoTo: 'To:',
        promoDiffDetail: '{from} → {to} delta: <strong class="mono-num text-white">{toPts} − {fromPts} = {pts} pts/troop</strong>',
        newPtsDetail: '{tier}: <strong class="mono-num text-white">{pts} pts/troop</strong>',
        tableDefaultBadge: 'Calibratable Default',
        tableCalibratedBadge: 'Calibrated to Screen',
        vsDayNote: 'Day 4 scores troop completions • Days 5–6 score training speedups.',
        customEventWarn: 'Enter your server points for <strong>{title}</strong> or use Advanced Calibration (auto-saved).',
        customPromoLabel: 'Net promo pts ({from} → {to})',
        customNewLabel: 'Points per troop ({tier})',
        customTroopPh: '118',
        customSpeedLabel: 'Pts / speedup min',
        customSpeedPh: '0',
        askTroopsNew: 'Troops to train',
        askTroopsPromote: 'Troops to promote',
        askSpeedups: 'Available speedups',
        askPoints: 'Target chest points',
        days: 'Days',
        hours: 'Hours',
        mins: 'Mins',
        day1: '1d',
        day3: '3d',
        day7: '7d',
        day14: '14d',
        clear: 'Clear',
        back: 'Back',
        editBatch: 'Batch',
        fastCalc: 'Calculate Now',
        nextBatch: 'Next: Batch Speed'
      },
      step3: {
        title: 'Batch Speed & Buffs',
        subtitle: 'Auto-saved silently on your device.',
        campDataTitle: 'Single Batch',
        speedPill: '{sec} s/troop',
        batchSizeLabel: 'Batch capacity',
        batchDurationLabel: 'Batch duration',
        hours: 'Hours',
        mins: 'Mins',
        batchSummary: 'Effective: {size} troops / {dur}',
        currentSpeedLabel: 'Current Training Speed (%)',
        currentSpeedHint: 'Additive Denominator Law: BaseTime ÷ (1 + Current + Ministry + Temp)',
        ministryBuffLabel: 'Ministry Buff (Official Position)',
        ministryRealSavePreview: 'Speed factor {d0}x → {d1}x • Real time saved {pct}%',
        ministryNewBatchWarn: 'Ministry buff applies only to new batches started after taking office.',
        tempBuffsLabel: 'Temporary Order Buffs',
        noBuffs: 'Off',
        activeBuffs: '{list}',
        advTitle: 'Advanced Settings (Barracks & Points Calibration + UTC Calendar)',
        advHint: 'Optional',
        calSectionTitle: 'Barracks & Event Calibration Override',
        calResetBtn: 'Reset Defaults',
        calPointsTitle: 'Calibrate Event Points per Troop',
        calTargetPtsLabel: 'Target Tier Points ({tier})',
        calFromPtsLabel: 'Source Tier Points ({tier})',
        calBarracksTitle: 'Calibrate Single Batch Time ({tier})',
        calModeShown: 'Shown on Screen',
        calModeBase: 'Base Time (0%)',
        calSizeLabel: 'Batch Size',
        calSecs: 'Secs',
        calInferredLine: 'Inferred base (0%): {base} s/troop • Effective now: {eff} s/troop',
        calDefaultHint: 'Leave blank for defaults, or enter your barracks figures for 100.00% match.',
        calendarNote: 'Pick your current Alliance Duel day once for automatic daily UTC tracking.',
        stateLabel: 'District # (optional)',
        statePh: '31',
        duelDayLabel: 'Current Alliance Duel Day',
        genLabel: 'Open Hero Generation',
        trustNote: 'Silent local auto-save (localStorage) — zero login or account credentials.',
        backDetails: 'Back',
        saveAndCalc: 'Show Result'
      },
      buffs: {
        ministry50: 'Ministry Buff +50%',
        speed10: 'Temp Order +10%',
        speed20: 'Temp Order +20%',
        speed50: 'Ministry Buff +50%',
        cap200: 'Cap +200%',
        ministrySum: 'Ministry +50% ({pct}% saved)',
        speedSum: 'Temp +{pct}%',
        capSum: 'Cap +200%'
      },
      step4: {
        title: 'Final Output',
        editDetails: 'Edit',
        opPromote: 'Promote {from} → {to}',
        opNew: 'Train {tier}',
        missingPts: 'Enter <strong>pts/troop</strong> under "{title}" in Step 2 to compute points.',
        ptsBreakdown: 'Troops: <span class="mono-num text-white">{troopPts}</span> + Speedups: <span class="mono-num text-accent-2">{speedPts}</span>',
        priPointsTitle: 'Total Points',
        priPointsVal: '{pts}',
        priPointsUnit: 'pts',
        priPointsSub: '{troops} troops • {event}',
        priSpeedTitleNew: 'Troops Trained',
        priSpeedTitlePromote: 'Troops Promoted',
        priTroopsVal: '{troops}',
        priTroopsUnit: 'troops',
        priSpeedSubPts: 'Points: {pts}',
        priSpeedSubNeed: 'Set event points in Step 2',
        priGoalTitle: 'Minimum Troops',
        priGoalSubOk: 'Hits {pts} pts cleanly',
        priGoalSubNeed: 'Set event points in Step 2',
        secPointsTitle: 'Points Earned',
        secTimeTitle: 'Speedups Required',
        secUnused: 'Unused: {dur}',
        secMins: '{mins} mins',
        secBatchesTitle: 'Batches',
        secBatchesVal: '{count} batches',
        secBatchesSub: '{exact} × {size} troops',
        preStartTitle: 'Pre-Start:',
        preStartBody: 'Queue 1 batch (<span class="mono-num text-white">{size}</span>) <strong class="mono-num text-accent-2">{dur}</strong> before reset for zero-speedup claim.',
        ministryCardTitle: 'Ministry Buff Impact (+50%)',
        ministryStatusOn: 'Active in Result',
        ministryStatusOff: 'Preview (Inactive)',
        ministryMultiplierLine: 'Speed multiplier: {d0}x → {d1}x (Additive Denominator)',
        ministryRealSaveLabel: 'Real Time Saved',
        ministryNotRawNote: 'not raw 50%',
        ministryWithoutLabel: 'Without Ministry',
        ministryWithLabel: 'With Ministry (+50%)',
        ministrySavedLabel: 'Actual Time Saved',
        ministryExtraTroopsLabel: 'Extra Troops (Same Speedups)',
        ministryWarning: 'Ministry buff applies only to new batches started after taking office.',
        radarTitle: 'Smart Training Radar',
        radarTag: 'RADAR',
        radarDay4Title: 'Golden Timing Split — Day 4 vs. Days 5–6',
        radarDay4Body: 'Day 4 scores troop completions (T1–T10) while training speedups score on Days 5 & 6 — queue a large batch on Day 4 or coordinate speedup spend with your alliance.',
        radarOffDayTitle: 'Off-Training Window ({day})',
        radarOffDayBody: 'Hold your training speedups now — wait for Day 4 (Troop Training) or Days 5–6 (Speedups) to score Alliance Duel points.',
        radarSpeedupDayTitle: 'Speedup Scoring Window Active ({day})',
        radarSpeedupDayBody: 'Training speedups score today — use dedicated speedup items and avoid Rubies.',
        radarRubyTitle: 'No-Ruby Speedup Rule',
        radarRubyBody: 'Speeding up training with Rubies does NOT count toward Day 5 & Day 6 speedup tasks.',
        radarPromoTitle: 'Promotion Efficiency Lead (+{pct}%)',
        radarPromoBodyActive: 'Promoting {from} → {to} outperforms fresh training by +{pct}% points per speedup hour. Verify you hold enough {from} stock ({troops} troops) before relying on it fully.',
        radarPromoBodyHint: 'Promoting {from} → {to} yields +{pct}% more pts/hr than fresh {to} — verify sufficient {from} stock if switching to promotion.',
        cmpTitle: 'Promotion vs Fresh Training',
        cmpTimeBadge: 'Same time: {dur}',
        cmpPromoHead: 'Promote {from} → {to}',
        cmpFreshHead: 'Train Fresh {to}',
        cmpPtsPerHr: 'Pts/hr',
        cmpTotalPts: 'Total pts',
        cmpTroopsLabel: 'Count',
        cmpArmyGain: 'Army gain',
        cmpPromoGain: '+0',
        cmpFreshGain: '+{fresh}',
        cmpDeltaPromo: 'Promotion yields {pct} higher pts/hr • Fresh adds +{fresh} troops',
        cmpDeltaFresh: 'Fresh wins on points and adds +{fresh} troops',
        cmpDeltaNoPts: 'Fresh training adds +{fresh} new troops',
        timingToggle: 'Alliance Duel (VS) Schedule & Points Table',
        timingShow: 'Expand',
        planLabelPh: 'Optional plan label (e.g. Training Day)...',
        copySummaryBtn: 'Copy for Alliance',
        savePlanBtn: 'Save Plan',
        newCalcBtn: 'New Calculation',
        topupNudge: 'Need a top-up for the chest? Compare the cheapest official route'
      },
      plans: {
        modalTitle: 'Saved Plans',
        modalSub: 'Up to 5 local plans with instant side-by-side diff.',
        stripTitle: 'Saved Plans ({count}/5)',
        stripOpenAll: 'Manage & Compare',
        emptyTitle: 'No Saved Plans',
        emptyDesc: 'Click "Save Plan" on the result screen to store plans here.',
        autoTitlePromote: 'Promote {from} → {to}',
        autoTitleNew: 'Train {tier}',
        compareLatest: 'Compare Latest 2',
        clearAll: 'Clear All',
        loadBtn: 'Load',
        copyBtn: 'Copy',
        deleteBtn: 'Delete',
        compareBtn: 'Compare',
        comparingBtn: 'Selected',
        compareTitle: 'Plan Comparison',
        compareClose: 'Close',
        metricTroops: 'Troops',
        metricBatches: 'Batches',
        metricTime: 'Time',
        metricSaved: 'Time Saved',
        metricPoints: 'Points',
        metricEff: 'Pts / Speedup Hr',
        calBadgeCalibrated: 'Calibrated',
        calBadgeDefault: 'Default',
        diffLabel: 'Delta:',
        diffPtsHigher: 'Plan 1 leads by +{pts} pts',
        diffPtsLower: 'Plan 2 leads by +{pts} pts',
        diffPtsEqual: 'Equal points',
        diffEffHigher: 'and +{pct}% pts/h',
        diffEffLower: 'and {pct}% pts/h',
        diffTimeSavedA: '• Plan 1 saves {dur} vs Plan 2',
        diffTimeSavedB: '• Plan 2 saves {dur} vs Plan 1',
        diffTimeEqual: '• Equal duration',
        diffNoPts: 'Troop delta: {troops}',
        troopsUnit: '{val} troops',
        batchesUnit: '{val} batches',
        ptsUnit: '{val} pts',
        ptsPerHrUnit: '{val} pts/h',
        unset: '—',
        planA: 'Plan 1',
        planB: 'Plan 2'
      },
      duel: {
        heading: 'Alliance Duel (VS) Stages',
        todayBadge: 'Today UTC',
        scopeServer: 'D#{num} • {gen}',
        scopeGenOnly: '{gen}',
        scopeServerOnly: 'D#{num}',
        scopeUnset: 'Unset',
        setupPrompt: 'Pick your current duel day once for automatic UTC tracking.',
        setupBtn: 'Set Day',
        reminderPrefix: 'Queue a large batch on Day 4 (Troop Training) and coordinate training speedups for Days 5 & 6 (no Rubies)',
        svsYes: ' — Day 6 is followed by Battlefield Relief Day (100% free wounded recovery).',
        svsNo: ' — Update hero generation when unlocked (Lumen Era in G3).',
        seasonalRef: 'Calibratable Default Table:'
      },
      upcoming: {
        heading: 'Next Tools',
        subtitle: 'Vote to prioritize the next release.',
        voteBtn: 'Vote',
        votedBtn: 'Voted'
      },
      footer: {
        disclaimer: 'Independent community project — not affiliated with game developers. 100% original SVG assets.',
        about: 'About (v1.0)',
        terms: 'Terms',
        privacy: 'Privacy',
        refund: 'Refunds',
        contact: 'Contact'
      },
      modals: {
        closeAria: 'Close',
        aboutTitle: 'TactikOps — Release Notes',
        aboutDesc: '<strong>TactikOps</strong> is an independent tactical toolset starting with <strong>Last Beacon Survival</strong>: exact math, zero guesswork, zero tracking.',
        aboutLogTitle: 'v1.0',
        aboutItems: [
          'Exact Additive Denominator Law for training speed, Ministry Buff, and Real Time Saved %.',
          'Fresh & Promotion T1–T10 math with Barracks & Event Calibration Override.',
          'Smart Training Radar (Day 4 vs 5–6 split, No-Ruby rule, and Promotion Efficiency lead).',
          'Late-2026 Alliance Duel 6-Phase UTC calendar (+ Battlefield Relief), Supreme Sea King & Lumen Era.',
          'Bilingual AR/EN + 5 saved local plans comparing Points, Pts/Speedup Hr & Time Saved.'
        ],
        privacyTitle: 'Privacy & Security',
        p1Title: '1) Local-Only Storage',
        p1Body: 'Saved locally via <span class="mono-num">localStorage</span> only.',
        p2Title: '2) Zero Credentials',
        p2Body: 'Never asks for game passwords or login tokens.',
        p3Title: '3) Independent Project',
        p3Body: 'Not affiliated with or endorsed by game developers.',
        contactTitle: 'Feature Request / Contact',
        contactSub: 'Send feedback or tool requests directly.',
        contactSenderLabel: 'Commander / Alliance (optional)',
        contactSenderPh: 'Viper — KSA',
        contactMsgLabel: 'Message',
        contactMsgPh: 'Describe your idea briefly...',
        contactSubmit: 'Send',
        contactCopy: 'Copy Text',
        obTitle: 'District UTC Calendar',
        obSub: 'Pick your current day once for automatic daily UTC tracking.',
        obStateLabel: 'District # (optional)',
        obDuelDayLabel: 'Current Alliance Duel Day',
        obGenLabel: 'Open Hero Generation',
        obSave: 'Save',
        obSkip: 'Skip',
        obCloseNoEdit: 'Close',
        obCloseAria: 'Close'
      },
      preview: {
        summaryTitle: 'UTC Calendar Summary',
        stateLabel: 'District #{num}',
        dayUnset: 'Select current duel day above.',
        genUnset: 'Select generation to filter tasks.',
        unlocksTitle: 'Active Systems:',
        todayUtc: 'Today (UTC):',
        autoAdvanceNote: 'Auto-advances daily at 00:00 UTC.'
      },
      toasts: {
        planSaved: 'Plan saved.',
        planLoaded: 'Plan loaded.',
        planDeleted: 'Plan deleted.',
        plansCleared: 'All plans cleared.',
        planCopied: 'Plan summary copied.',
        needTwoToCompare: 'Save at least 2 plans to compare.',
        summaryCopied: 'Alliance summary copied.',
        voteSaved: 'Vote recorded.',
        serverSaved: 'District calendar saved.',
        calibrationReset: 'Calibration reset to defaults.',
        needMsg: 'Enter a message first.',
        ideaSent: 'Feedback sent — thank you.',
        needCopyMsg: 'Enter a message first.',
        ideaCopied: 'Copied.'
      },
      copy: {
        summaryTitle: 'Troop Plan — Last Beacon Survival ({meta})',
        summaryTitleNoMeta: 'Troop Plan — Last Beacon Survival',
        stateMeta: 'D#{num}',
        opPromote: 'Promote ({from} → {to})',
        opNew: 'Fresh Train ({tier})',
        modeByCount: 'By Count',
        modeBySpeedups: 'By Speedups',
        modeByPoints: 'Chest Target',
        lineOp: '• Op: {op} | Unit: {unit}',
        lineEvent: '• Event: {event} | Mode: {mode}',
        lineCount: '• Troops: {troops} ({batches} batches × {size})',
        lineTime: '• Time: {dur} ({mins} mins)',
        linePoints: '• Points: {pts}',
        ptsValue: '{pts} pts',
        ptsUnset: 'Not set',
        linePreStart: '• Pre-Start: {dur} before reset',
        ideaFrom: 'TactikOps Feedback ({sender}):',
        ideaAnon: 'TactikOps Feedback:'
      },
      duration: {
        day: 'd', hour: 'h', min: 'm', sec: 's',
        join: ' ', zero: '0m', cDay: 'd', cHour: 'h', cMin: 'm'
      },
      topup: {
        step1Title: 'Country & Store',
        step1Sub: 'Select your store region and device.',
        step2Title: 'Pack & Monthly Count',
        step2Sub: 'Pick your pack tier and monthly frequency.',
        step3Title: 'Payment Card',
        step3Sub: 'Select card profile for cashback, FX, and cross-border fees.',
        step4Title: 'Comparison Output',
        crumbResult: 'Output',
        nextBtn: 'Next',
        backBtn: 'Back',
        showResultsBtn: 'Compare Routes',
        advTitle: 'Advanced Settings (FX Rate, Bonus, Vouchers, Card Fees & Cap)',
        advHint: 'Editable estimates',
        countryLabel: 'Country & Currency',
        countryNote: '1 USD ≈ {fx} {cur} (est.)',
        deviceLabel: 'Device & Store',
        packLabel: 'Pack Tier ({cur})',
        currencyToggleAria: 'Switch display and input currency',
        customPackBtn: 'Custom Amount',
        customAmountLabel: 'Custom amount ({cur}):',
        fxRateLabel: 'Estimated FX Rate (per 1 USD)',
        fxEstBadge: 'Estimated',
        monthlyLabel: 'Monthly top-ups',
        monthWord: 'mo',
        cardLabel: 'Card Profile',
        cbPctLabel: 'Cashback (%)',
        cbMinTxLabel: 'Min Tx ({cur})',
        cbCapLabel: 'Monthly Cap ({cur})',
        fxPctLabel: 'Foreign FX Fee (%)',
        crossBorderPctLabel: 'Cross-Border Local / DCC Fee (%)',
        webBonusLabel: 'Web Store Bonus (%)',
        voucherDiscLabel: 'Voucher Discount (%)',
        appGalleryPointsLabel: 'Est. AppGallery Points / Rebate (%)',
        appGalleryEstBadge: 'Estimated • Exact Division',
        usStateTaxLabel: 'Est. State Sales Tax (App Store / Google Play)',
        usStateTaxCustomPh: 'Custom',
        overrideToggleBtn: 'Override store screen price',
        overrideActiveBadge: 'Custom store price',
        overrideInputLabel: 'Exact price in {store} ({cur}):',
        overrideClearBtn: 'Use table',
        overrideHint: 'Matches your exact on-screen store price 100%',
        madaFeaturedBadge: 'Local Ref',
        billingForeignTag: 'Billed in USD',
        billingLocalCrossTag: 'Local • Foreign Merchant',
        billingLocalDomesticTag: 'Domestic Local',
        kpiBestTitle: 'Best Route (#1)',
        kpiMonthlyTitle: 'Monthly Savings ({count}×)',
        kpiAnnualTitle: 'Annual Savings (12 mo)',
        vsBaselineNote: 'vs. in-app store standard card',
        bestBadge: '#1 BEST',
        capReachedBadge: 'Cap Hit',
        gamerMinWarnBadge: 'Below {min} min for {pct}% cashback',
        webBonusEventNote: 'Note: Bonus currency increases total value, while in-game top-up event points count when spending that currency on in-game packs.',
        safetyOfficial: 'Official • Zero Login',
        safetyVoucher: 'Digital Code • Zero Login',
        safetyBaseline: 'Baseline',
        routeWebTitle: 'Official Web Top-Up Center',
        routeWebSub: 'Direct UID top-up in USD • +{bonus}% bonus',
        routeVoucherTitle: 'Verified Digital Vouchers',
        routeVoucherSub: 'Safe digital code in USD • {disc}% discount',
        routeInAppTitle: 'Official Store ({store})',
        routeInAppSub: 'In-app purchase with your card ({country})',
        routeBaselineTitle: 'Baseline: {store} Standard Card',
        routeBaselineSub: 'Standard bank card ({country}) • 0% cashback',
        netCostLabel: 'Actual Card Charge',
        effectiveCostLabel: 'Effective Cost After Bonus',
        effectiveAfterBonus: 'Effective cost after +{pct}% bonus: {val}',
        effectiveAfterPoints: 'Effective cost after +{pct}% AppGallery points: {val}',
        valuePerUnitLabel: 'Value per 1 {cur}',
        instantSavingsLabel: 'Save / Top-Up',
        annualSavingsLabel: 'Annual ({count}/mo)',
        baselineZero: 'Baseline',
        bkBase: 'Base Price',
        bkFx: 'FX Fee',
        bkCross: 'Cross-Border/DCC',
        bkFeeZero: 'Fees',
        bkCb: 'Cashback',
        savePctLabel: '{pct}% saved',
        radarTitle: 'Tactical Decision Radar',
        radarTag: 'RADAR',
        radarBasketTrapTitle: 'Minimum Spend Trap ({min})',
        radarBasketTrapBody: 'A single top-up ({single}) falls below the card minimum, losing {loss} cashback per purchase. Bundling {count} top-ups ({bundle}) unlocks {gain} immediately.',
        radarSplitTitle: 'Split-Card Strategy',
        radarSplitBody: 'Monthly spend ({total}) exceeds your cashback cap at {capSpend}. Put the first {capSpend} on your cashback card and route the remaining {excess} to a 0% FX card to save an extra {monthly}/mo ({annual}/yr).',
        radarMccTitle: 'Merchant Category (MCC) Check',
        radarMccBody: 'Verify that your card issuer classifies the app store under the Gaming MCC to qualify for {pct}% cashback.',
        radarKwIosTitle: 'Kuwait App Store Bills in USD',
        radarKwIosBody: 'App Store Kuwait bills in USD, triggering foreign FX fees. A 0% FX card saves {saveTx}/top-up ({saveMo}/mo) immediately vs your current card — or use Google Play which bills locally in KWD.',
        radarKwIosZeroBody: 'App Store Kuwait bills in USD — your 0% FX card avoids foreign currency fees immediately, while Google Play bills locally in KWD.',
        radarEgTitle: 'Egypt Bank FX/DCC & Limits',
        radarEgBody: 'Egyptian bank cards typically apply a ~3% FX/DCC fee plus monthly international spend limits; check your card limit before checkout.',
        radarWebTitle: 'Official Web Center Reminder',
        radarWebBody: 'Bonus currency (+{pct}%) lowers effective cost, while in-game top-up event points count when spending currency on packs.',
        copyBtn: 'Copy Comparison',
        resetBtn: 'Reset',
        resetToast: 'Reset to defaults.',
        copiedToast: 'Comparison copied.',
        copyHeader: 'Top-Up Comparison ({country} • {cur}) — {pack} Pack (Ref ${usd})',
        copyHeaderUsd: 'Top-Up Comparison ({country} • USD) — ${usd} Pack',
        copyMeta: 'Store: {store} | {count}× / month',
        copyFxLine: 'Estimated FX: 1 USD ≈ {fx} {cur}',
        copyStoreOverrideLine: 'Custom store screen price: {val}',
        copyStateTaxLine: 'Est. US State Tax: {pct}%',
        copyEffectiveLine: 'Effective after bonus: {val}',
        copyAnnual: 'Annual',
        copyNote: 'Indicative estimates for official routes only — checkout price governs.',
        disclaimerCompact: '<strong>Clean Top-Up Disclosure:</strong> Official channels only (Login Top-Up, password sharing, and VPN region switching are strictly prohibited). Rates, VAT, bonus, and cashback figures are <strong>indicative estimates</strong>; final checkout price governs. Future verified links may include affiliate commissions at zero extra cost without affecting ranking. Local-only storage — zero GPS.',
        lockTag: 'CALIBRATION',
        lockTitle: 'Under Financial Calibration',
        lockBody: 'We are currently auditing regional store tiers, taxes, card FX fees, and cashback caps per country to guarantee 100% accuracy before opening.',
        lockCta: 'Register Interest in This Tool',
        lockCtaDone: 'Interest Registered',
        qaBannerLabel: 'Internal Preview Mode — QA (V2)',
        qaExitBtn: 'Exit & Re-Lock'
      }
    }
  };

  function normalizeLang(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'ar' || s.startsWith('ar-')) return 'ar';
    if (s === 'en' || s.startsWith('en-')) return 'en';
    return null;
  }

  function detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const qLang = normalizeLang(params.get('lang'));
      if (qLang) {
        try { localStorage.setItem(STORAGE_LANG, qLang); } catch {}
        return qLang;
      }
    } catch {}

    try {
      const saved = normalizeLang(localStorage.getItem(STORAGE_LANG));
      if (saved) return saved;
    } catch {}

    const langs = (Array.isArray(navigator.languages) && navigator.languages.length)
      ? navigator.languages
      : [navigator.language || 'ar'];
    const primary = String(langs[0] || '').toLowerCase();
    return primary.startsWith('ar') ? 'ar' : 'en';
  }

  let currentLang = detectInitialLang();

  function getLang() {
    return currentLang;
  }

  function setLang(lang) {
    const next = normalizeLang(lang) || 'ar';
    currentLang = next;
    try { localStorage.setItem(STORAGE_LANG, next); } catch {}
    applyDocumentLanguage();
    return currentLang;
  }

  function t(path, vars = null) {
    const parts = String(path).split('.');
    let node = DICT[currentLang] || DICT.ar;
    for (const p of parts) {
      if (node && Object.prototype.hasOwnProperty.call(node, p)) {
        node = node[p];
      } else {
        node = null;
        break;
      }
    }
    if (node === null || node === undefined) {
      let fallback = DICT.ar;
      for (const p of parts) {
        fallback = fallback && fallback[p] !== undefined ? fallback[p] : null;
      }
      node = fallback ?? path;
    }
    if (typeof node === 'string' && vars) {
      return node.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
    }
    return node;
  }

  function applyDocumentLanguage() {
    const isAr = currentLang === 'ar';
    document.documentElement.lang = isAr ? 'ar' : 'en';
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    document.title = t('meta.title');
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', t('meta.description'));

    document.querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-html]').forEach(el => {
      el.innerHTML = t(el.getAttribute('data-i18n-html'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });

    const aboutList = document.getElementById('about-changelog-list');
    if (aboutList) {
      const items = t('modals.aboutItems');
      if (Array.isArray(items)) {
        aboutList.innerHTML = items.map(line => `<li>${line}</li>`).join('');
      }
    }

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

  return {
    getLang,
    setLang,
    t,
    applyDocumentLanguage
  };
})();
