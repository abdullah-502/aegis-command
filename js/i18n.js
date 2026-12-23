/* =====================================================================
   TactikOps — Bilingual Engine (AR / EN) with RTL/LTR Support
   Zero Language Leakage • Standard English Numerals • Local Persistence
   ===================================================================== */
'use strict';

window.TACTIKOPS_I18N = (() => {
  const STORAGE_LANG = 'tactikops_lang_v1';

  const DICT = {
    ar: {
      meta: {
        title: 'TactikOps | تاكتيك أوبس — أدوات وحاسبة منارة النجاة',
        description: 'TactikOps | تاكتيك أوبس — أدوات وحاسبة منارة النجاة (Last Beacon Survival): حاسبة الجنود والتسريعات والدفعات وترقية الجنود، ومتابعة تقويم مبارزة التحالف بتوقيت UTC بدقة 100% وحفظ محلي آمن.'
      },
      header: {
        gameBadge: 'منارة النجاة',
        plansBtn: 'خططي'
      },
      nav: {
        aria: 'أدوات TactikOps',
        troopCalc: 'حاسبة الجنود',
        topupCalc: 'مقارِن الشحن'
      },
      hero: {
        title: 'حاسبة الجنود الذكية لمنارة النجاة',
        subtitle: 'احسب نقاط الفعالية والتسريعات والدفعات بدقة 100% في 3 خطوات سريعة.'
      },
      strip: {
        editTitle: 'اضغط لتعديل يوم الجولة أو الجيل أو رقم المقاطعة',
        edit: 'تعديل اليوم',
        statePrefix: 'مقاطعة #',
        genUnset: 'اختر الجيل'
      },
      stepper: {
        aria: 'خطوات الحسبة',
        step1: 'هدف الحسبة',
        step2: 'التفاصيل',
        step3: 'الدفعة',
        step4: 'النتيجة'
      },
      step1: {
        title: '1. وش تبي تحسب اليوم؟',
        subtitle: 'اختر نوع الحسبة للانتقال مباشرة إلى الخطوة التالية.',
        cta: 'ابدأ بهذه الحسبة',
        arrow: '←'
      },
      step2: {
        title: '2. اختر العملية والمستوى والفعالية',
        modeCaption: 'الهدف المختار: {title}',
        changeGoal: 'تغيير هدف الحسبة',
        opNew: 'تدريب جديد',
        opPromote: 'ترقية جنود',
        opPromoteNote: '(معسكر Lv.10+)',
        unitLabel: 'نوع الجندي',
        eventTitle: 'نوع الفعالية',
        eventSub: 'دقة 100% بدون تخمين',
        tierLabel: 'مستوى الجندي (T1 – T10)',
        tierSelected: 'المختار: {tier}',
        promoPath: 'مسار الترقية',
        promoFrom: 'من المستوى الحالي:',
        promoTo: 'إلى المستوى الهدف:',
        promoDiffDetail: 'فارق الترقية ({from} ← {to}): <strong class="mono-num text-white">{toPts} − {fromPts} = {pts} نقطة/جندي</strong>',
        newPtsDetail: 'نقاط {tier}: <strong class="mono-num text-white">{pts} نقطة/جندي</strong>',
        customEventWarn: 'لا نضع أرقاماً تخمينية لـ <strong>{title}</strong> — أدخل القيم من شاشة الفعالية في سيرفرك وستُحفظ تلقائياً.',
        customPromoLabel: 'نقاط الترقية الصافية للجندي ({from} ← {to})',
        customNewLabel: 'نقاط الجندي الواحد ({tier})',
        customTroopPh: 'مثلاً: 118',
        customSpeedLabel: 'نقاط دقيقة التسريع (اختياري)',
        customSpeedPh: '0 (لأيام تسريع التدريب)',
        askTroopsNew: 'كم جندياً تريد تدريبه؟',
        askTroopsPromote: 'كم جندياً تريد ترقيته؟',
        askSpeedups: 'كم رصيد التسريعات المتاح لديك؟',
        askPoints: 'ما هو هدف نقاط الصندوق المطلوب؟',
        days: 'أيام',
        hours: 'ساعات',
        mins: 'دقائق',
        day1: '1 يوم',
        day3: '3 أيام',
        day7: '7 أيام',
        day14: '14 يوم',
        clear: 'مسح',
        back: '→ رجوع',
        editBatch: 'تعديل الدفعة',
        fastCalc: 'احسب مباشرة بالإعدادات المحفوظة ⚡',
        nextBatch: 'التالي: وقت الدفعة ←'
      },
      step3: {
        title: '3. سرعة الدفعة والبوفات',
        subtitle: 'أدخل سعة ووقت الدفعة الواحدة — تُحفظ أرقامك وتقويم مقاطعتك تلقائياً بصمت على جهازك لتجدها جاهزة عند العودة.',
        campDataTitle: 'بيانات الدفعة (رقمان فقط)',
        speedPill: 'السرعة: {sec} ث/جندي',
        batchSizeLabel: 'سعة الدفعة الواحدة (جندي)',
        batchDurationLabel: 'وقت الدفعة الواحدة',
        hours: 'ساعات',
        mins: 'دقائق',
        batchSummary: 'الدفعة الفعلية: {size} جندي خلال {dur}',
        tempBuffsLabel: 'بوفات مؤقتة (اختيارية — مطفأة افتراضياً):',
        noBuffs: 'بدون بوفات مؤقتة',
        activeBuffs: 'مفعّل: {list}',
        optionalTitle: 'تقويم مقاطعتك وجيل الأبطال (بضغطة واحدة — بدون تخمين)',
        calendarNote: 'جداول المقاطعات تختلف حسب السيرفر — اختر يومك الحالي مرة واحدة وسنتابع تقويمك تلقائياً بتوقيت UTC.',
        stateLabel: 'رقم المقاطعة (اختياري للتسمية فقط)',
        statePh: 'مثلاً: 31',
        duelDayLabel: 'يوم مبارزة التحالف الحالي في مقاطعتك',
        genLabel: 'جيل الأبطال المفتوح حالياً',
        trustNote: '🔒 حفظ تلقائي صامت على جهازك فقط — لا تسجيل دخول ولا كلمة مرور أبداً.',
        backDetails: '→ رجوع للتفاصيل',
        saveAndCalc: 'عرض النتيجة ⚡'
      },
      buffs: {
        speed10: 'سرعة +10%',
        speed20: 'سرعة +20%',
        speed50: 'سرعة +50%',
        cap200: 'سعة +200%',
        speedSum: 'سرعة +{pct}%',
        capSum: 'سعة +200%'
      },
      step4: {
        title: 'نتيجة الحسبة',
        editDetails: 'تعديل التفاصيل',
        opPromote: 'ترقية {from} ← {to}',
        opNew: 'تدريب {tier} جديد',
        missingPts: 'أدخل <strong>نقاط الجندي</strong> في خانة «{title}» بالخطوة 2 لحساب النقاط بدقة 100% بدون تخمين.',
        ptsBreakdown: 'نقاط الجنود: <span class="mono-num text-white">{troopPts}</span> + تسريعات: <span class="mono-num text-accent-2">{speedPts}</span>',
        priPointsTitle: 'إجمالي النقاط المتوقعة',
        priPointsVal: '{pts} نقطة',
        priPointsSub: '{troops} جندي • {event}',
        priSpeedTitleNew: 'الجنود الناتجون بالضبط',
        priSpeedTitlePromote: 'الجنود الذين ستتم ترقيتهم',
        priTroopsVal: '{troops} جندي',
        priSpeedSubPts: 'إجمالي النقاط: {pts} نقطة',
        priSpeedSubNeed: 'أدخل نقاط الفعالية في الخطوة 2 لحساب النقاط',
        priGoalTitle: 'أقل عدد جنود مطلوب للهدف',
        priGoalSubOk: 'يحقق {pts} نقطة بدون هدر دقيقة واحدة',
        priGoalSubNeed: 'أدخل نقاط الفعالية في الخطوة 2 لحساب أقل عدد مطلوب',
        secPointsTitle: 'النقاط المحصودة',
        secTimeTitle: 'الوقت / التسريعات المطلوبة',
        secUnused: 'متبقي غير مستخدم: {dur}',
        secMins: '{mins} دقيقة تسريع',
        secBatchesTitle: 'عدد الدفعات',
        secBatchesVal: '{count} دفعة',
        secBatchesSub: 'دقيق: {exact} × {size} جندي',
        preStartTitle: 'توقيت البدء المسبق للدفعة الواحدة:',
        preStartBody: 'ابدأ دفعة واحدة (<span class="mono-num text-accent-2 font-bold">{size}</span> جندي) قبل دخول يوم الفعالية بـ <strong class="mono-num text-white">{dur}</strong> لتنتهي جاهزة للاستلام فور التصفير بدون صرف أي تسريع عليها.',
        cmpTitle: 'مقارنة تلقائية: الترقية مقابل التدريب الجديد',
        cmpTimeBadge: 'بنفس الوقت ({dur})',
        cmpPromoHead: 'ترقية {from} ← {to}',
        cmpFreshHead: 'تدريب {to} جديد',
        cmpPtsPerHr: 'نقاط/ساعة:',
        cmpTotalPts: 'إجمالي النقاط:',
        cmpPromoCount: 'العدد المُرقّى:',
        cmpFreshCount: 'العدد الجديد:',
        cmpArmyGain: 'زيادة حجم الجيش:',
        cmpPromoGain: '+0',
        cmpPromoGainNote: '(ترقية قوة)',
        cmpVerdictLabel: 'الخلاصة:',
        cmpVerdictNoPts: 'أدخل نقاط الفعالية لمقارنة النقاط/ساعة؛ التدريب الجديد يضيف +{fresh} جندي جديد لجيشك.',
        cmpVerdictPromo: 'ترقية {from} ← {to} تمنحك نقاطاً أعلى لكل ساعة تسريع ({pct})، بينما تدريب {to} الجديد يزيد حجم جيشك بـ +{fresh} جندي.',
        cmpVerdictFresh: 'تدريب {to} الجديد يتفوق في النقاط وحجم الجيش معاً (+{fresh} جندي).',
        timingToggle: '؟ تذكير التوقيت ومبارزة التحالف',
        timingShow: 'اضغط للعرض ▾',
        planLabelPh: 'تسمية سريعة اختيارية للخطة (مثلاً: يوم التدريب)...',
        copySummaryBtn: 'نسخ ملخص الحسبة للتحالف',
        savePlanBtn: 'حفظ الخطة',
        newCalcBtn: 'حسبة جديدة',
        topupNudge: 'تحتاج شحناً لإغلاق الصندوق؟ قارن أرخص وأأمن طريق لبلدك قبل تدفع ←'
      },
      plans: {
        modalTitle: 'خطط يوم التدريب المحفوظة',
        modalSub: 'قارن بين خطتين أو حمّل أي خطة بضغطة واحدة — محفوظة محلياً على جهازك فقط.',
        stripTitle: 'خططك المحفوظة ({count}/5)',
        stripOpenAll: 'عرض ومقارنة الكل',
        emptyTitle: 'لا توجد خطط محفوظة بعد',
        emptyDesc: 'بعد حساب نتيجتك، اضغط «حفظ الخطة» للاحتفاظ بما يصل إلى 5 خطط ليوم التدريب ومقارنتها أو تحميلها بضغطة واحدة.',
        autoTitlePromote: 'ترقية {from} ← {to}',
        autoTitleNew: 'تدريب {tier}',
        compareLatest: 'مقارنة أحدث خطتين',
        clearAll: 'مسح جميع الخطط',
        loadBtn: 'تحميل',
        copyBtn: 'نسخ',
        deleteBtn: 'حذف',
        compareBtn: 'مقارنة',
        comparingBtn: 'محددة ✓',
        compareTitle: 'مقارنة سريعة بين خطتين',
        compareClose: 'إغلاق المقارنة',
        metricTroops: 'الجنود',
        metricBatches: 'الدفعات',
        metricTime: 'التسريعات / الوقت',
        metricPoints: 'النقاط المتوقعة',
        metricEff: 'الكفاءة (نقطة/ساعة)',
        diffLabel: 'الفارق (الأولى مقابل الثانية):',
        diffPtsHigher: 'الخطة الأولى تتفوق بـ +{pts} نقطة',
        diffPtsLower: 'الخطة الثانية تتفوق بـ +{pts} نقطة',
        diffPtsEqual: 'النقاط متساوية بين الخطتين',
        diffEffHigher: 'وكفاءة أعلى بـ +{pct}%/ساعة',
        diffEffLower: 'وكفاءة أقل بـ {pct}%/ساعة',
        diffNoPts: 'الفارق في عدد الجنود: {troops} جندي',
        troopsUnit: '{val} جندي',
        batchesUnit: '{val} دفعة',
        ptsUnit: '{val} نقطة',
        ptsPerHrUnit: '{val} ن/س',
        unset: 'غير محددة',
        planA: 'الخطة 1',
        planB: 'الخطة 2'
      },
      duel: {
        heading: 'جدول المراحل الست — مبارزة التحالف (VS)',
        todayBadge: 'مرحلة اليوم (UTC)',
        scopeServer: 'مقاطعة #{num} • {gen}',
        scopeGenOnly: '{gen}',
        scopeServerOnly: 'مقاطعة #{num}',
        scopeUnset: 'اختر يومك والجيل للتخصيص',
        setupPrompt: 'اختر يوم مبارزة التحالف الحالي وجيل الأبطال بضغطة واحدة ليتتبع التطبيق تقويمك تلقائياً بتوقيت UTC.',
        setupBtn: 'ضبط اليوم والجيل الآن',
        reminderPrefix: 'تذكير: يمكنك بدء دفعة تدريب طويلة يوم التدريب وإنهاؤها بالتسريعات في يوم التسريعات',
        svsYes: ' — وبعد غارة SvS تعيد الإغاثة الميدانية حتى 100% من الجرحى.',
        svsNo: ' — حدّث جيل الأبطال (G1 / G2 / G3) متى ما فُتح جيل جديد في مقاطعتك.',
        seasonalRef: 'مرجع نقاط الفعالية الموسمية الموثّق 100%:'
      },
      upcoming: {
        heading: 'القادم قريباً — شاركنا اختيار الأداة التالية',
        subtitle: 'صوتك يساعدنا في ترتيب أولوية الإطلاق القادم لمنارة النجاة.',
        voteBtn: 'صوّت لهذه الأداة',
        votedBtn: 'تم تسجيل صوتك ✓'
      },
      footer: {
        about: 'عن المنصة وسجل الإصدار (v1.0)',
        terms: 'شروط الاستخدام',
        privacy: 'سياسة الخصوصية',
        refund: 'سياسة الاسترجاع',
        contact: 'اقتراح ميزة / تواصل معنا'
      },
      modals: {
        closeAria: 'إغلاق',
        aboutTitle: 'عن TactikOps | تاكتيك أوبس وسجل الإصدار',
        aboutDesc: '<strong>TactikOps | تاكتيك أوبس</strong> منصة أدوات تكتيكية عربية وعالمية فائقة البساطة تبدأ بوحدة <strong>منارة النجاة (Last Beacon Survival)</strong>، مصمّمة لتقديم حسبة دقيقة 100% للجنود والتسريعات ونقاط الفعاليات وتقويم مبارزة التحالف بدون زحمة أو أي أرقام مخمّنة.',
        aboutLogTitle: 'سجل الإصدار — v1.0 (الإطلاق النظيف)',
        aboutItems: [
          'معالج حسبة موجه من 3 خطوات سريعة مع شريط تقدم قابل للنقر.',
          'حساب التدريب الجديد وترقية الجنود (T1–T10) مع منع هدف أقل من أو يساوي الحالي.',
          'جدول الفعالية الموسمية الموثّق (T1=5 حتى T10=118) + خانات مخصصة محفوظة لـ VS وملك البحار.',
          'تقويم مقاطعة بدون تخمين: اختيار مباشر ليوم مبارزة التحالف الحالي وجيل الأبطال مع تقدم تلقائي يومياً بتوقيت UTC.',
          'دعم ثنائي اللغة (العربية والإنجليزية) وحفظ ومقارنة حتى 5 خطط ليوم التدريب بملخص جاهز للنسخ.'
        ],
        privacyTitle: 'الخصوصية وشروط الاستخدام',
        p1Title: '1) الحفظ التلقائي المحلي الكامل (Local-Only)',
        p1Body: 'تُحفظ آخر إعدادات التدريب وتقويم مقاطعتك واللغة وخططك المحفوظة تلقائياً داخل متصفح جهازك فقط عبر <span class="mono-num">localStorage</span> بدون أي خادم خارجي، ويمكنك مسح خططك بأي وقت من نافذة «خططي».',
        p2Title: '2) أمان حسابك باللعبة',
        p2Body: 'لا تطلب منصة TactikOps (تاكتيك أوبس) أبداً كلمة مرور حسابك، أو بريدك الإلكتروني، أو رموز الدخول الخاصة باللعبة. أي موقع يطلب بيانات دخولك ليس تابعاً لنا.',
        p3Title: '3) إخلاء المسؤولية وحفظ الحقوق',
        p3Body: 'TactikOps (تاكتيك أوبس) مشروع مجتمعي مستقل ومجاني مصمّم لمساعدة اللاعبين، وليس تابعاً أو معتمداً رسمياً من الشركة المطوّرة للعبة منارة النجاة. جميع الأيقونات والرسومات في المنصة أصلية ومملوكة للمشروع، وجميع أسماء اللعبة والعلامات التجارية تعود ملكيتها لأصحابها الأصليين.',
        contactTitle: 'اقتراح ميزة / تواصل معنا',
        contactSub: 'عندك فكرة لأداة جديدة أو ملاحظة على الحسبة؟ اكتبها هنا وسنراجعها مباشرة.',
        contactSenderLabel: 'اسم القائد أو التحالف (اختياري)',
        contactSenderPh: 'مثلاً: أبو فهد — تحالف KSA',
        contactMsgLabel: 'اقتراحك أو ملاحظتك',
        contactMsgPh: 'اكتب الفكرة أو الملاحظة باختصار...',
        contactSubmit: 'إرسال الاقتراح',
        contactCopy: 'نسخ النص للمشاركة',
        obBadge: 'إعداد دقيق بدون تخمين',
        obTitle: 'ضبط تقويم مقاطعتك بضغطة واحدة',
        obSub: 'جداول المقاطعات تختلف حسب السيرفر — اختر يومك الحالي مرة واحدة وسنتابع تقويمك تلقائياً بتوقيت UTC.',
        obStateLabel: 'رقم المقاطعة (اختياري للتسمية فقط)',
        obDuelDayLabel: 'يوم مبارزة التحالف الحالي في مقاطعتك',
        obGenLabel: 'جيل الأبطال المفتوح حالياً',
        obSave: 'حفظ ومتابعة التقويم تلقائياً',
        obSkip: 'تخطّي للحاسبة مباشرة ←',
        obCloseNoEdit: 'إغلاق',
        obCloseAria: 'تخطّي وإغلاق'
      },
      preview: {
        summaryTitle: 'ملخص تقويم مقاطعتك (بتوقيت UTC)',
        stateLabel: 'مقاطعة #{num}',
        dayUnset: 'اختر يوم مبارزة التحالف بالأعلى لبدء المتابعة التلقائية',
        genUnset: 'اختر جيل الأبطال (G1 / G2 / G3) لتخصيص مهام الجدول',
        unlocksTitle: 'الأنظمة المفعّلة في هذا الجيل:',
        todayUtc: 'يومك المسجّل اليوم (UTC):',
        autoAdvanceNote: 'يتقدم التقويم تلقائياً كل يوم عند منتصف الليل 00:00 UTC، ويمكنك تعديله بضغطة واحدة في أي وقت.'
      },
      toasts: {
        planSaved: 'تم حفظ الخطة في «خططي» بنجاح!',
        planLoaded: 'تم تحميل إعدادات الخطة بنجاح!',
        planDeleted: 'تم حذف الخطة.',
        plansCleared: 'تم مسح جميع الخطط المحفوظة.',
        planCopied: 'تم نسخ ملخص الخطة جاهزاً للمشاركة!',
        needTwoToCompare: 'احفظ خطتين على الأقل لاستخدام المقارنة السريعة.',
        summaryCopied: 'تم نسخ ملخص الحسبة جاهزاً للصق في ديسكورد أو شات التحالف!',
        voteSaved: 'تم تسجيل صوتك بنجاح — شكراً لمشاركتك!',
        serverSaved: 'تم حفظ تقويم مقاطعتك بنجاح — سيتقدم تلقائياً بتوقيت UTC!',
        needMsg: 'اكتب اقتراحك أو ملاحظتك أولاً.',
        ideaSent: 'تم إرسال اقتراحك بنجاح — شكراً لك!',
        needCopyMsg: 'اكتب اقتراحك أولاً ثم اضغط نسخ.',
        ideaCopied: 'تم نسخ نص الاقتراح بنجاح!'
      },
      copy: {
        summaryTitle: 'ملخص حاسبة الجنود — منارة النجاة ({meta})',
        summaryTitleNoMeta: 'ملخص حاسبة الجنود — منارة النجاة',
        stateMeta: 'مقاطعة #{num}',
        opPromote: 'ترقية ({from} → {to})',
        opNew: 'تدريب جديد ({tier})',
        modeByCount: 'حسب العدد',
        modeBySpeedups: 'حسب التسريعات',
        modeByPoints: 'هدف نقاط الصندوق',
        lineOp: '• العملية: {op} | النوع: {unit}',
        lineEvent: '• الفعالية: {event} | الوضع: {mode}',
        lineCount: '• العدد: {troops} جندي ({batches} دفعة × {size})',
        lineTime: '• الوقت / التسريعات: {dur} ({mins} دقيقة)',
        linePoints: '• إجمالي النقاط: {pts}',
        ptsValue: '{pts} نقطة',
        ptsUnset: 'غير محددة',
        linePreStart: '• البدء المسبق لدفعة واحدة: قبل {dur}',
        ideaFrom: 'اقتراح لـ TactikOps من ({sender}):',
        ideaAnon: 'اقتراح لـ TactikOps:'
      },
      duration: {
        day: 'يوم',
        hour: 'س',
        min: 'د',
        sec: 'ث',
        join: ' و ',
        zero: '0 د',
        cDay: 'ي',
        cHour: 'س',
        cMin: 'د'
      },
      topup: {
        title: 'محرك مقارنة طرق الشحن الذكي',
        subtitle: 'قارن القنوات الرسمية والنظيفة 100% لبلدك وبطاقتك قبل أن تدفع — بدون تسجيل دخول وبدون طلب GPS.',
        cleanOnlyPill: 'طرق رسمية وآمنة 100% فقط',
        countryLabel: 'بلد متجر الحساب والعملة',
        countryNote: 'سعر صرف مرجعي تقديري: 1 USD ≈ {fx} {cur} (يُعتمد السعر النهائي عند الدفع)',
        deviceLabel: 'جهاز اللعب والمتجر',
        packLabel: 'فئة الباقة (USD)',
        customPackBtn: 'مخصص',
        customUsdLabel: 'مبلغ مخصص:',
        monthlyLabel: 'عدد الشحنات المتوقعة شهرياً',
        monthWord: 'شهر',
        cardLabel: 'إعداد بطاقة الدفع والكاش باك (تقديري قابل للتعديل)',
        cbPctLabel: 'نسبة الكاش باك (%)',
        cbCapLabel: 'سقف الكاش باك الشهري ({cur}، 0 = بلا سقف)',
        fxPctLabel: 'رسوم الصرف الدولي (%)',
        webBonusLabel: 'بونص مركز الشحن الرسمي على الويب (%)',
        voucherDiscLabel: 'خصم القسائم الرقمية المعتمدة (%)',
        estimatedTag: 'تقديري',
        kpiBestTitle: 'الأوفر والأفضل قيمة (#1)',
        kpiMonthlyTitle: 'التوفير الشهري المتوقع ({count} شحنات)',
        kpiAnnualTitle: 'التوفير السنوي المتوقع (12 شهراً)',
        vsBaselineNote: 'مقارنة بالمتجر الرسمي ببطاقة عادية',
        packInfoNote: 'لباقة ${usd} • بعد احتساب السقف الشهري للكاش باك',
        bestBadge: 'الأوفر لك',
        capReachedBadge: 'بلغت سقف الكاش باك الشهري',
        safetyOfficial: 'رسمي 100% — صفر دخول للحساب',
        safetyVoucher: 'كود رقمي آمن — صفر دخول للحساب',
        safetyBaseline: 'المرجع الأساسي للمقارنة',
        routeWebTitle: 'مركز الشحن الرسمي على الويب (Official Web Top-Up)',
        routeWebSub: 'شحن مباشر بالمعرّف فقط مع بونص إضافي تقديري +{bonus}% + كاش باك بطاقتك.',
        routeVoucherTitle: 'قسائم وبطاقات شحن رقمية معتمدة (Digital Gift Vouchers)',
        routeVoucherSub: 'كود رقمي آمن بدون دخول للحساب مع خصم تقديري {disc}% + كاش باك بطاقتك.',
        routeInAppTitle: 'المتجر الرسمي داخل اللعبة ({store}) ببطاقتك المختارة',
        routeInAppSub: 'شراء مباشر داخل اللعبة في متجر {country} مع احتساب رسوم وكاش باك بطاقتك.',
        routeBaselineTitle: 'المرجع الأساسي: المتجر الرسمي ({store}) ببطاقة عادية',
        routeBaselineSub: 'بطاقة عادية (0% كاش باك + 2.5% رسوم دولية) لإظهار التوفير الحقيقي بوضوح.',
        netCostLabel: 'التكلفة الفعلية الصافية',
        effectiveAfterBonus: 'التكلفة المعادلة بعد بونص +{pct}%: {val}',
        valuePerUnitLabel: 'صافي القيمة لكل 1 {cur}',
        instantSavingsLabel: 'التوفير الفوري',
        annualSavingsLabel: 'التوفير السنوي ({count}/شهر)',
        perTopup: 'لكل عملية شحن',
        monthlyTag: 'شهرياً: {val}',
        baselineZero: 'المرجع (0)',
        bkBase: 'سعر المتجر (شامل الضريبة)',
        bkFx: 'رسوم دولية',
        bkCb: 'كاش باك فعلي',
        copyBtn: 'نسخ مقارنة الشحن',
        resetBtn: 'إعادة الافتراضي',
        resetToast: 'تمت إعادة إعدادات مقارِن الشحن للقيم الافتراضية.',
        copiedToast: 'تم نسخ مقارنة الشحن جاهزة للمشاركة!',
        copyHeader: 'مقارنة طرق الشحن الذكي ({country} • {cur}) — باقة ${usd}',
        copyMeta: 'المتجر: {store} | التكرار الشهري: {count} شحنات',
        copyAnnual: 'سنوياً',
        copyNote: 'ملاحظة: الأرقام تقديرية للقنوات الرسمية الآمنة فقط — يُعتمد السعر الظاهر عند الدفع.',
        disclaimerTitle: 'إفصاح قانوني وأمني مهم (الشحن النظيف فقط)',
        disclaimerRule1: '<strong>تحذير أمني صارم:</strong> نمنع ونحذر تماماً من متاجر الدخول للحساب (Login Top-Up) أو مشاركة كلمات المرور أو استخدام VPN لتغيير دولة المتجر لما تسببه من مخاطر حظر أو سرقة الحسابات.',
        disclaimerRule2: '<strong>طبيعة تقديرية للأسعار:</strong> جميع أسعار الصرف والضرائب ونسب البونص والكاش باك المعروضة إرشادية وتقديرية، ويُعتمد دائماً السعر النهائي الظاهر في صفحة الدفع الرسمية.',
        disclaimerRule3: '<strong>إفصاح الإحالة (Affiliate):</strong> أي روابط متاجر رسمية معتمدة تُضاف مستقبلاً قد تمنح منصة TactikOps عمولة إحالة بسيطة دون أي تكلفة إضافية على اللاعب، ودون أي تأثير على ترتيب الأوفر والأرخص.',
        localOnlyNote: 'تُحفظ إعدادات مقارِن الشحن تلقائياً في جهازك فقط (localStorage) — صفر طلب GPS.'
      }
    },

    en: {
      meta: {
        title: 'TactikOps — Last Beacon Survival Troop Calculator & Tactical Tools',
        description: 'TactikOps — Tactical troop calculator, speedups & batches planner, troop promotion comparator, and zero-guess UTC Alliance Duel tracker for Last Beacon Survival.'
      },
      header: {
        gameBadge: 'Last Beacon Survival',
        plansBtn: 'My Plans'
      },
      nav: {
        aria: 'TactikOps Tools',
        troopCalc: 'Troop Calculator',
        topupCalc: 'Top-Up Optimizer'
      },
      hero: {
        title: 'Smart Troop Calculator for Last Beacon Survival',
        subtitle: 'Calculate event points, speedups, and training batches with 100% precision in 3 quick steps.'
      },
      strip: {
        editTitle: 'Click to edit your Alliance Duel day, hero generation, or district number',
        edit: 'Edit Day',
        statePrefix: 'District #',
        genUnset: 'Select Gen'
      },
      stepper: {
        aria: 'Calculator steps',
        step1: 'Goal',
        step2: 'Details',
        step3: 'Batch',
        step4: 'Result'
      },
      step1: {
        title: '1. What do you want to calculate today?',
        subtitle: 'Choose a calculation mode to jump straight to the next step.',
        cta: 'Start with this mode',
        arrow: '→'
      },
      step2: {
        title: '2. Select Operation, Tier & Event',
        modeCaption: 'Selected Goal: {title}',
        changeGoal: 'Change calculation goal',
        opNew: 'Fresh Training',
        opPromote: 'Troop Promotion',
        opPromoteNote: '(Camp Lv.10+)',
        unitLabel: 'Unit Type',
        eventTitle: 'Event Type',
        eventSub: '100% precision, zero guesswork',
        tierLabel: 'Troop Tier (T1 – T10)',
        tierSelected: 'Selected: {tier}',
        promoPath: 'Promotion Path',
        promoFrom: 'From Current Tier:',
        promoTo: 'To Target Tier:',
        promoDiffDetail: 'Promotion Delta ({from} → {to}): <strong class="mono-num text-white">{toPts} − {fromPts} = {pts} pts/troop</strong>',
        newPtsDetail: '{tier} Points: <strong class="mono-num text-white">{pts} pts/troop</strong>',
        customEventWarn: 'Zero guessed values for <strong>{title}</strong> — enter the exact points from your server event screen and they will save automatically.',
        customPromoLabel: 'Net Promotion Points per Troop ({from} → {to})',
        customNewLabel: 'Points per Troop ({tier})',
        customTroopPh: 'e.g. 118',
        customSpeedLabel: 'Points per Speedup Minute (optional)',
        customSpeedPh: '0 (for speedup days)',
        askTroopsNew: 'How many troops do you want to train?',
        askTroopsPromote: 'How many troops do you want to promote?',
        askSpeedups: 'How much speedup time do you have available?',
        askPoints: 'What is your target chest points goal?',
        days: 'Days',
        hours: 'Hours',
        mins: 'Minutes',
        day1: '1 Day',
        day3: '3 Days',
        day7: '7 Days',
        day14: '14 Days',
        clear: 'Clear',
        back: '← Back',
        editBatch: 'Edit Batch',
        fastCalc: 'Calculate with Auto-Saved Stats ⚡',
        nextBatch: 'Next: Batch Speed →'
      },
      step3: {
        title: '3. Batch Speed & Buffs',
        subtitle: 'Enter your batch capacity and duration — your stats and district calendar auto-save silently on your device for instant return.',
        campDataTitle: 'Batch Stats (2 Numbers Only)',
        speedPill: 'Speed: {sec} s/troop',
        batchSizeLabel: 'Single Batch Capacity (troops)',
        batchDurationLabel: 'Single Batch Duration',
        hours: 'Hours',
        mins: 'Minutes',
        batchSummary: 'Effective Batch: {size} troops in {dur}',
        tempBuffsLabel: 'Temporary Buffs (optional — OFF by default):',
        noBuffs: 'No temporary buffs',
        activeBuffs: 'Active: {list}',
        optionalTitle: 'District Calendar & Hero Generation (1-Click — Zero Guesswork)',
        calendarNote: 'District schedules vary by server — pick your current day once and we\'ll track your calendar automatically in UTC.',
        stateLabel: 'District Number (optional label only)',
        statePh: 'e.g. 31',
        duelDayLabel: 'Current Alliance Duel Day in Your District',
        genLabel: 'Current Open Hero Generation',
        trustNote: '🔒 Zero-friction silent auto-save on your device only — no login or game credentials ever requested.',
        backDetails: '← Back to Details',
        saveAndCalc: 'Show Results ⚡'
      },
      buffs: {
        speed10: 'Speed +10%',
        speed20: 'Speed +20%',
        speed50: 'Speed +50%',
        cap200: 'Capacity +200%',
        speedSum: 'Speed +{pct}%',
        capSum: 'Capacity +200%'
      },
      step4: {
        title: 'Calculation Results',
        editDetails: 'Edit Details',
        opPromote: 'Promote {from} → {to}',
        opNew: 'Train Fresh {tier}',
        missingPts: 'Enter <strong>Points per Troop</strong> under "{title}" in Step 2 to calculate exact event points.',
        ptsBreakdown: 'Troop Points: <span class="mono-num text-white">{troopPts}</span> + Speedups: <span class="mono-num text-accent-2">{speedPts}</span>',
        priPointsTitle: 'Estimated Total Points',
        priPointsVal: '{pts} pts',
        priPointsSub: '{troops} troops • {event}',
        priSpeedTitleNew: 'Exact Troops Trained',
        priSpeedTitlePromote: 'Exact Troops Promoted',
        priTroopsVal: '{troops} troops',
        priSpeedSubPts: 'Total Points: {pts} pts',
        priSpeedSubNeed: 'Enter event points in Step 2 to compute points',
        priGoalTitle: 'Minimum Troops Needed',
        priGoalSubOk: 'Reaches {pts} pts with zero wasted minutes',
        priGoalSubNeed: 'Enter event points in Step 2 to compute minimum troops',
        secPointsTitle: 'Points Earned',
        secTimeTitle: 'Time / Speedups Required',
        secUnused: 'Unused time: {dur}',
        secMins: '{mins} speedup mins',
        secBatchesTitle: 'Training Batches',
        secBatchesVal: '{count} batches',
        secBatchesSub: 'Exact: {exact} × {size} troops',
        preStartTitle: 'Pre-Start Timing for 1 Batch:',
        preStartBody: 'Start one batch (<span class="mono-num text-accent-2 font-bold">{size}</span> troops) exactly <strong class="mono-num text-white">{dur}</strong> before event reset so it finishes right at reset with zero speedups spent.',
        cmpTitle: 'Auto Comparison: Promotion vs Fresh Training',
        cmpTimeBadge: 'Same Time ({dur})',
        cmpPromoHead: 'Promote {from} → {to}',
        cmpFreshHead: 'Train Fresh {to}',
        cmpPtsPerHr: 'Points/hr:',
        cmpTotalPts: 'Total Points:',
        cmpPromoCount: 'Promoted Troops:',
        cmpFreshCount: 'New Troops:',
        cmpArmyGain: 'Army Size Gain:',
        cmpPromoGain: '+0',
        cmpPromoGainNote: '(tier upgrade)',
        cmpVerdictLabel: 'Verdict:',
        cmpVerdictNoPts: 'Enter event points to compare points/hour; fresh training adds +{fresh} new troops to your army.',
        cmpVerdictPromo: 'Promoting {from} → {to} yields more points per speedup hour ({pct}), while fresh {to} training expands your army by +{fresh} troops.',
        cmpVerdictFresh: 'Fresh {to} training wins in both event points and army size (+{fresh} troops).',
        timingToggle: '? Timing & Alliance Duel Reminder',
        timingShow: 'Click to expand ▾',
        planLabelPh: 'Optional quick plan name (e.g. Training Day)...',
        copySummaryBtn: 'Copy Summary for Alliance',
        savePlanBtn: 'Save Plan',
        newCalcBtn: 'New Calculation',
        topupNudge: 'Need a top-up to close the chest? Compare the cheapest & safest route for your country before paying →'
      },
      plans: {
        modalTitle: 'Saved Training Day Plans',
        modalSub: 'Compare two plans side-by-side or load any saved plan in one click — stored locally on your device.',
        stripTitle: 'Your Saved Plans ({count}/5)',
        stripOpenAll: 'View & Compare All',
        emptyTitle: 'No Saved Plans Yet',
        emptyDesc: 'After calculating a result, tap "Save Plan" to store up to 5 Training Day plans for instant comparison or 1-click reload.',
        autoTitlePromote: 'Promote {from} → {to}',
        autoTitleNew: 'Train {tier}',
        compareLatest: 'Compare Latest 2',
        clearAll: 'Clear All Plans',
        loadBtn: 'Load',
        copyBtn: 'Copy',
        deleteBtn: 'Delete',
        compareBtn: 'Compare',
        comparingBtn: 'Selected ✓',
        compareTitle: 'Quick Side-by-Side Comparison',
        compareClose: 'Close Compare',
        metricTroops: 'Troops',
        metricBatches: 'Batches',
        metricTime: 'Speedups / Time',
        metricPoints: 'Estimated Points',
        metricEff: 'Efficiency (pts/hr)',
        diffLabel: 'Difference (Plan 1 vs Plan 2):',
        diffPtsHigher: 'Plan 1 leads by +{pts} pts',
        diffPtsLower: 'Plan 2 leads by +{pts} pts',
        diffPtsEqual: 'Both plans earn equal points',
        diffEffHigher: 'and +{pct}% higher pts/hr',
        diffEffLower: 'and {pct}% lower pts/hr',
        diffNoPts: 'Troop difference: {troops} troops',
        troopsUnit: '{val} troops',
        batchesUnit: '{val} batches',
        ptsUnit: '{val} pts',
        ptsPerHrUnit: '{val} pts/h',
        unset: 'Not set',
        planA: 'Plan 1',
        planB: 'Plan 2'
      },
      duel: {
        heading: '6-Stage Schedule — Alliance Duel (VS)',
        todayBadge: 'Today (UTC)',
        scopeServer: 'District #{num} • {gen}',
        scopeGenOnly: '{gen}',
        scopeServerOnly: 'District #{num}',
        scopeUnset: 'Select your day & gen to customize',
        setupPrompt: 'Pick your current Alliance Duel day and hero generation in one click for automatic daily UTC tracking.',
        setupBtn: 'Set Day & Gen Now',
        reminderPrefix: 'Tip: You can start a long training batch on Training Day and finish it with speedups on Speedup Day',
        svsYes: ' — and after SvS Raid, Field Relief recovers up to 100% of wounded troops.',
        svsNo: ' — update your hero generation (G1 / G2 / G3) whenever a new generation unlocks in your district.',
        seasonalRef: '100% Verified Seasonal Event Points Reference:'
      },
      upcoming: {
        heading: 'Coming Soon — Vote for the Next Tool',
        subtitle: 'Your vote helps us prioritize the next Last Beacon Survival release.',
        voteBtn: 'Vote for This Tool',
        votedBtn: 'Vote Recorded ✓'
      },
      footer: {
        about: 'About & Changelog (v1.0)',
        terms: 'Terms of Service',
        privacy: 'Privacy Policy',
        refund: 'Refund Policy',
        contact: 'Suggest a Feature / Contact'
      },
      modals: {
        closeAria: 'Close',
        aboutTitle: 'About TactikOps & Changelog',
        aboutDesc: '<strong>TactikOps</strong> is a minimalist tactical tools platform starting with <strong>Last Beacon Survival</strong>, engineered for 100% accurate troop, speedup, event point, and UTC Alliance Duel tracking with zero clutter or guesswork.',
        aboutLogTitle: 'Changelog — v1.0 (Clean Launch)',
        aboutItems: [
          'Guided 3-step troop calculator wizard with clickable progress stepper.',
          'Fresh Training & Troop Promotion (T1–T10) with invalid-target protection.',
          'Verified Seasonal Event table (T1=5 to T10=118) + saved custom inputs for VS & King of the Seas.',
          'Zero-guess district calendar: 1-click Alliance Duel day and hero generation with automatic daily UTC progression.',
          'Full Arabic & English (RTL/LTR) support and up to 5 saved Training Day plans with side-by-side comparison.'
        ],
        privacyTitle: 'Privacy & Terms of Use',
        p1Title: '1) 100% Local-Only Auto-Save',
        p1Body: 'Your last training inputs, district calendar, language, and saved plans are stored automatically in your browser via <span class="mono-num">localStorage</span> with zero external servers, and can be cleared anytime from "My Plans".',
        p2Title: '2) Game Account Security',
        p2Body: 'TactikOps will never ask for your game password, email address, or login tokens. Any site requesting your game credentials is not affiliated with us.',
        p3Title: '3) Disclaimer & Trademarks',
        p3Body: 'TactikOps is an independent, free community project built to assist players and is not officially affiliated with or endorsed by the developers of Last Beacon Survival. All icons and vector artwork are 100% original, and all in-game names and trademarks belong to their respective owners.',
        contactTitle: 'Suggest a Feature / Contact Us',
        contactSub: 'Have an idea for a new tool or feedback on a calculation? Send it directly here.',
        contactSenderLabel: 'Commander or Alliance Name (optional)',
        contactSenderPh: 'e.g. Viper — KSA Alliance',
        contactMsgLabel: 'Your Suggestion or Feedback',
        contactMsgPh: 'Briefly describe your idea or note...',
        contactSubmit: 'Send Suggestion',
        contactCopy: 'Copy Text to Share',
        obBadge: 'Zero-Guess 1-Step Setup',
        obTitle: 'Set Your District Calendar in One Click',
        obSub: 'District schedules vary by server — pick your current day once and we\'ll track your calendar automatically in UTC.',
        obStateLabel: 'District Number (optional label only)',
        obDuelDayLabel: 'Current Alliance Duel Day in Your District',
        obGenLabel: 'Current Open Hero Generation',
        obSave: 'Save & Track Automatically',
        obSkip: 'Skip to Calculator →',
        obCloseNoEdit: 'Close',
        obCloseAria: 'Skip and close'
      },
      preview: {
        summaryTitle: 'Your District Calendar Summary (UTC)',
        stateLabel: 'District #{num}',
        dayUnset: 'Pick your current Alliance Duel day above to start automatic UTC tracking',
        genUnset: 'Pick your hero generation (G1 / G2 / G3) to tailor stage tasks',
        unlocksTitle: 'Active Systems for This Generation:',
        todayUtc: 'Your Tracked Day Today (UTC):',
        autoAdvanceNote: 'Your calendar advances automatically every day at 00:00 UTC and can be edited in one click anytime.'
      },
      toasts: {
        planSaved: 'Plan saved to "My Plans"!',
        planLoaded: 'Plan settings loaded!',
        planDeleted: 'Plan deleted.',
        plansCleared: 'All saved plans cleared.',
        planCopied: 'Plan summary copied — ready to share!',
        needTwoToCompare: 'Save at least 2 plans to use quick comparison.',
        summaryCopied: 'Summary copied — ready to paste in Discord or Alliance Chat!',
        voteSaved: 'Your vote has been recorded — thank you!',
        serverSaved: 'District calendar saved — tracking automatically in UTC!',
        needMsg: 'Please enter your suggestion or feedback first.',
        ideaSent: 'Suggestion sent successfully — thank you!',
        needCopyMsg: 'Write your suggestion first before copying.',
        ideaCopied: 'Suggestion text copied!'
      },
      copy: {
        summaryTitle: 'Troop Calculator Summary — Last Beacon Survival ({meta})',
        summaryTitleNoMeta: 'Troop Calculator Summary — Last Beacon Survival',
        stateMeta: 'District #{num}',
        opPromote: 'Promote ({from} → {to})',
        opNew: 'Fresh Training ({tier})',
        modeByCount: 'By Troop Count',
        modeBySpeedups: 'By Speedups',
        modeByPoints: 'Target Points',
        lineOp: '• Operation: {op} | Unit: {unit}',
        lineEvent: '• Event: {event} | Mode: {mode}',
        lineCount: '• Troops: {troops} ({batches} batches × {size})',
        lineTime: '• Time / Speedups: {dur} ({mins} mins)',
        linePoints: '• Total Points: {pts}',
        ptsValue: '{pts} pts',
        ptsUnset: 'Not set',
        linePreStart: '• Pre-Start 1 Batch: {dur} before reset',
        ideaFrom: 'Suggestion for TactikOps from ({sender}):',
        ideaAnon: 'Suggestion for TactikOps:'
      },
      duration: {
        day: 'd',
        hour: 'h',
        min: 'm',
        sec: 's',
        join: ' ',
        zero: '0m',
        cDay: 'd',
        cHour: 'h',
        cMin: 'm'
      },
      topup: {
        title: 'Smart Top-Up Optimizer',
        subtitle: 'Compare 100% official & clean top-up routes for your country and card before paying — zero login, zero GPS.',
        cleanOnlyPill: '100% Official & Clean Routes Only',
        countryLabel: 'Store Country & Currency',
        countryNote: 'Indicative reference FX: 1 USD ≈ {fx} {cur} (final checkout rate governs)',
        deviceLabel: 'Device & Store',
        packLabel: 'Pack Tier (USD)',
        customPackBtn: 'Custom',
        customUsdLabel: 'Custom amount:',
        monthlyLabel: 'Expected Monthly Top-Ups',
        monthWord: 'mo',
        cardLabel: 'Payment Card & Cashback Template (Estimated, Editable)',
        cbPctLabel: 'Cashback Rate (%)',
        cbCapLabel: 'Monthly Cashback Cap ({cur}, 0 = none)',
        fxPctLabel: 'International FX Fee (%)',
        webBonusLabel: 'Official Web Top-Up Center Bonus (%)',
        voucherDiscLabel: 'Verified Digital Voucher Discount (%)',
        estimatedTag: 'Estimated',
        kpiBestTitle: 'Best Value Route (#1)',
        kpiMonthlyTitle: 'Est. Monthly Savings ({count} top-ups)',
        kpiAnnualTitle: 'Est. Annual Savings (12 months)',
        vsBaselineNote: 'vs. Official In-App Store with standard card',
        packInfoNote: 'For ${usd} pack • monthly cashback cap applied',
        bestBadge: 'Best Value',
        capReachedBadge: 'Monthly cashback cap reached',
        safetyOfficial: '100% Official — Zero Account Login',
        safetyVoucher: 'Safe Digital Code — Zero Account Login',
        safetyBaseline: 'Baseline Comparison Reference',
        routeWebTitle: 'Official Web Top-Up Center',
        routeWebSub: 'Direct UID top-up with estimated +{bonus}% web bonus + your card cashback.',
        routeVoucherTitle: 'Verified Digital Gift Vouchers',
        routeVoucherSub: 'Safe digital code (zero login) with estimated {disc}% discount + your card cashback.',
        routeInAppTitle: 'Official In-App Store ({store}) with Your Card',
        routeInAppSub: 'Direct in-app purchase in {country} store factoring your card FX fee & cashback.',
        routeBaselineTitle: 'Baseline: Official In-App Store ({store}) + Standard Card',
        routeBaselineSub: 'Standard card (0% cashback + 2.5% FX fee) to show real net savings clearly.',
        netCostLabel: 'Net Out-of-Pocket Cost',
        effectiveAfterBonus: 'Effective cost after +{pct}% bonus: {val}',
        valuePerUnitLabel: 'Net Value per 1 {cur}',
        instantSavingsLabel: 'Instant Savings',
        annualSavingsLabel: 'Est. Annual Savings ({count}/mo)',
        perTopup: 'per top-up',
        monthlyTag: 'Monthly: {val}',
        baselineZero: 'Baseline (0)',
        bkBase: 'Store Gross (incl. tax)',
        bkFx: 'FX Fee',
        bkCb: 'Net Cashback',
        copyBtn: 'Copy Top-Up Comparison',
        resetBtn: 'Reset Defaults',
        resetToast: 'Top-Up Optimizer reset to default settings.',
        copiedToast: 'Top-Up comparison copied — ready to share!',
        copyHeader: 'Smart Top-Up Comparison ({country} • {cur}) — ${usd} Pack',
        copyMeta: 'Store: {store} | Monthly Frequency: {count} top-ups',
        copyAnnual: 'Annual',
        copyNote: 'Note: Figures are indicative estimates for official safe routes only — final checkout price applies.',
        disclaimerTitle: 'Mandatory Security & Financial Disclosure (Clean Top-Up Only)',
        disclaimerRule1: '<strong>Strict Security Warning:</strong> We strictly prohibit and warn against Login Top-Up services, password sharing, or VPN region switching due to severe account ban and theft risks.',
        disclaimerRule2: '<strong>Indicative Estimates:</strong> All FX rates, VAT/taxes, bonus percentages, and cashback rates are indicative estimates; the final price shown at official checkout always governs.',
        disclaimerRule3: '<strong>Affiliate Disclosure:</strong> Any future links to verified official stores may earn TactikOps a referral commission at zero extra cost to you and without affecting the cheapest-first ranking.',
        localOnlyNote: 'Top-Up Optimizer settings are saved locally on your device only (localStorage) — zero GPS.'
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
    // 1. Explicit URL query ?lang=ar|en (canonical stays fixed at root URL)
    try {
      const params = new URLSearchParams(window.location.search);
      const qLang = normalizeLang(params.get('lang'));
      if (qLang) {
        try { localStorage.setItem(STORAGE_LANG, qLang); } catch {}
        return qLang;
      }
    } catch {}

    // 2. Saved preference in localStorage
    try {
      const saved = normalizeLang(localStorage.getItem(STORAGE_LANG));
      if (saved) return saved;
    } catch {}

    // 3. Browser language auto-detection (Arabic -> 'ar', all others -> 'en')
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

    // Update static DOM elements annotated with data-i18n*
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

    // Update About modal changelog bullet list
    const aboutList = document.getElementById('about-changelog-list');
    if (aboutList) {
      const items = t('modals.aboutItems');
      if (Array.isArray(items)) {
        aboutList.innerHTML = items.map(line => `<li>${line}</li>`).join('');
      }
    }

    // Update compact AR | EN toggle active state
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
