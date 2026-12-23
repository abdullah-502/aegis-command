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
        description: 'TactikOps | تاكتيك أوبس — أدوات وحاسبة منارة النجاة (Last Beacon Survival): حاسبة الجنود والتسريعات والدفعات وترقية الجنود، تقويم السيرفرات التلقائي، ومبارزة التحالف بدقة 100% وحفظ محلي آمن.'
      },
      header: {
        gameBadge: 'منارة النجاة',
        plansBtn: 'خططي'
      },
      hero: {
        title: 'حاسبة الجنود الذكية لمنارة النجاة',
        subtitle: 'احسب نقاط الفعالية والتسريعات والدفعات بدقة 100% في 3 خطوات سريعة.'
      },
      strip: {
        editTitle: 'اضغط لتعديل رقم السيرفر',
        edit: 'تعديل',
        statePrefix: 'مقاطعة #'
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
        subtitle: 'أدخل سعة ووقت الدفعة الواحدة — تُحفظ أرقامك وسيرفرك تلقائياً بصمت على جهازك لتجدها جاهزة عند العودة.',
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
        optionalTitle: 'السيرفر والجيل (تُحفظ تلقائياً لتقويم اليوم)',
        stateLabel: 'رقم السيرفر / المقاطعة (اختياري)',
        statePh: 'مثلاً: 31',
        genLabel: 'الجيل (تلقائي)',
        genAutoDays: '{gen} • ~{days} يوم',
        genAutoDefault: '{gen} • افتراضي',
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
        timingToggle: '؟ تذكير التوقيت والفعاليات',
        timingShow: 'اضغط للعرض ▾',
        planLabelPh: 'تسمية سريعة اختيارية للخطة (مثلاً: يوم التدريب)...',
        copySummaryBtn: 'نسخ ملخص الحسبة للتحالف',
        savePlanBtn: 'حفظ الخطة',
        newCalcBtn: 'حسبة جديدة'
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
        scopeServer: 'مقاطعة #{num} ({gen} • ~{days} يوم)',
        scopeDefault: '{gen} (افتراضي — أدخل رقم سيرفرك للتخصيص)',
        reminderPrefix: 'تذكير: يمكنك بدء دفعة تدريب طويلة يوم التدريب وإنهاؤها بالتسريعات في يوم التسريعات',
        svsYes: ' — وبعد غارة SvS تعيد الإغاثة الميدانية حتى 100% من الجرحى.',
        svsNo: ' — ستُفتح مهام سفن الشحن وSvS تلقائياً في الجدول مع تقدّم عمر سيرفرك.',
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
        privacy: 'الخصوصية والشروط',
        contact: 'اقتراح ميزة / تواصل معنا'
      },
      modals: {
        closeAria: 'إغلاق',
        aboutTitle: 'عن TactikOps | تاكتيك أوبس وسجل الإصدار',
        aboutDesc: '<strong>TactikOps | تاكتيك أوبس</strong> منصة أدوات تكتيكية عربية وعالمية فائقة البساطة تبدأ بوحدة <strong>منارة النجاة (Last Beacon Survival)</strong>، مصمّمة لتقديم حسبة دقيقة 100% للجنود والتسريعات ونقاط الفعاليات وتقويم السيرفرات بدون زحمة أو أرقام تخمينية.',
        aboutLogTitle: 'سجل الإصدار — v1.0 (الإطلاق النظيف)',
        aboutItems: [
          'معالج حسبة موجه من 3 خطوات سريعة مع شريط تقدم قابل للنقر.',
          'حساب التدريب الجديد وترقية الجنود (T1–T10) مع منع هدف أقل من أو يساوي الحالي.',
          'جدول الفعالية الموسمية الموثّق (T1=5 حتى T10=118) + خانات مخصصة محفوظة لـ VS وملك البحار.',
          'حفظ تلقائي صامت لرقم السيرفر واللغة وآخر مدخلات التدريب + حفظ ومقارنة حتى 5 خطط ليوم التدريب.',
          'دعم ثنائي اللغة (العربية والإنجليزية) وملخص جاهز للنسخ المباشر لديسكورد وشات التحالف.'
        ],
        privacyTitle: 'الخصوصية وشروط الاستخدام',
        p1Title: '1) الحفظ التلقائي المحلي الكامل (Local-Only)',
        p1Body: 'تُحفظ آخر إعدادات التدريب ورقم السيرفر واللغة وخططك المحفوظة تلقائياً داخل متصفح جهازك فقط عبر <span class="mono-num">localStorage</span> بدون أي خادم خارجي، ويمكنك مسح خططك بأي وقت من نافذة «خططي».',
        p2Title: '2) أمان حسابك باللعبة',
        p2Body: 'لا تطلب منصة TactikOps (تاكتيك أوبس) أبداً كلمة مرور حسابك، أو بريدك الإلكتروني، أو رموز الدخول الخاصة باللعبة. أي موقع يطلب بيانات دخولك ليس تابعاً لنا.',
        p3Title: '3) إخلاء المسؤولية وحفظ الحقوق',
        p3Body: 'TactikOps (تاكتيك أوبس) مشروع مجتمعي مستقل ومجاني مصمّم لمساعدة اللاعبين، وليس تابعاً أو معتمداً رسمياً من الشركة المطوّرة للعبة منارة النجاة. جميع الأسماء والعلامات التجارية داخل اللعبة تعود ملكيتها لأصحابها الأصليين.',
        contactTitle: 'اقتراح ميزة / تواصل معنا',
        contactSub: 'عندك فكرة لأداة جديدة أو ملاحظة على الحسبة؟ اكتبها هنا وسنراجعها مباشرة.',
        contactSenderLabel: 'اسم القائد أو التحالف (اختياري)',
        contactSenderPh: 'مثلاً: أبو فهد — تحالف KSA',
        contactMsgLabel: 'اقتراحك أو ملاحظتك',
        contactMsgPh: 'اكتب الفكرة أو الملاحظة باختصار...',
        contactSubmit: 'إرسال الاقتراح',
        contactCopy: 'نسخ النص للمشاركة',
        obBadge: 'إعداد تلقائي سريع',
        obTitle: 'خصّص تجربتك حسب سيرفرك (اختياري)',
        obSub: 'أدخل رقم سيرفرك فقط، وسنستنتج تلقائياً الجيل والأنظمة المفتوحة ومرحلة اليوم — أو تخطَّ مباشرة.',
        obStateLabel: 'رقم السيرفر / المقاطعة (اختياري)',
        obSave: 'حفظ وتخصيص التوصيات',
        obSkip: 'تخطّي للحاسبة مباشرة ←',
        obCloseNoEdit: 'إغلاق بدون تعديل',
        obCloseAria: 'تخطّي وإغلاق'
      },
      preview: {
        emptyTitle: 'المعاينة التلقائية للسيرفر',
        emptyDefault: 'افتراضي: {gen}',
        emptyDesc: 'اكتب رقم سيرفرك بالأعلى ليعرض لك النظام تلقائياً الجيل (<span class="mono-num text-white">G1–G4</span>)، العمر التقديري، والأنظمة المفتوحة حالياً في سيرفرك.',
        stateLabel: 'مقاطعة #{num}',
        ageLabel: '~{days} يوم ({range})',
        unlocksTitle: 'الأنظمة المفتوحة حالياً في سيرفرك:',
        todayUtc: 'حالة اليوم (UTC):',
        note: 'ملاحظة: العمر والجيل تقدير مبني على نقاط الارتكاز (<span class="mono-num">S1–S72</span>) وقابل للمعايرة.'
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
        serverSaved: 'تم حفظ إعدادات سيرفرك وتخصيص التوصيات تلقائياً!',
        needMsg: 'اكتب اقتراحك أو ملاحظتك أولاً.',
        ideaSent: 'تم إرسال اقتراحك بنجاح — شكراً لك!',
        needCopyMsg: 'اكتب اقتراحك أولاً ثم اضغط نسخ.',
        ideaCopied: 'تم نسخ نص الاقتراح بنجاح!'
      },
      copy: {
        summaryTitle: 'ملخص حاسبة الجنود — منارة النجاة ({meta})',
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
      }
    },

    en: {
      meta: {
        title: 'TactikOps — Last Beacon Survival Troop Calculator & Tactical Tools',
        description: 'TactikOps — Tactical troop calculator, speedups & batches planner, troop promotion comparator, automatic server timeline, and Alliance Duel tools for Last Beacon Survival.'
      },
      header: {
        gameBadge: 'Last Beacon Survival',
        plansBtn: 'My Plans'
      },
      hero: {
        title: 'Smart Troop Calculator for Last Beacon Survival',
        subtitle: 'Calculate event points, speedups, and training batches with 100% precision in 3 quick steps.'
      },
      strip: {
        editTitle: 'Click to edit server number',
        edit: 'Edit',
        statePrefix: 'State #'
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
        subtitle: 'Enter your batch capacity and duration — your inputs and server auto-save silently on your device for instant return.',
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
        optionalTitle: 'Server & Generation (auto-saved for today\'s schedule)',
        stateLabel: 'Server / State Number (optional)',
        statePh: 'e.g. 31',
        genLabel: 'Generation (Auto)',
        genAutoDays: '{gen} • ~{days}d',
        genAutoDefault: '{gen} • Default',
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
        newCalcBtn: 'New Calculation'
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
        scopeServer: 'State #{num} ({gen} • ~{days}d)',
        scopeDefault: '{gen} (Default — enter your server # to personalize)',
        reminderPrefix: 'Tip: You can start a long training batch on Training Day and finish it with speedups on Speedup Day',
        svsYes: ' — and after SvS Raid, Field Relief recovers up to 100% of wounded troops.',
        svsNo: ' — Cargo Ships & SvS tasks unlock automatically in this table as your server ages.',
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
        privacy: 'Privacy & Terms',
        contact: 'Suggest a Feature / Contact'
      },
      modals: {
        closeAria: 'Close',
        aboutTitle: 'About TactikOps & Changelog',
        aboutDesc: '<strong>TactikOps</strong> is a minimalist tactical tools platform starting with <strong>Last Beacon Survival</strong>, engineered for 100% accurate troop, speedup, event point, and server timeline calculations with zero clutter or guesswork.',
        aboutLogTitle: 'Changelog — v1.0 (Clean Launch)',
        aboutItems: [
          'Guided 3-step troop calculator wizard with clickable progress stepper.',
          'Fresh Training & Troop Promotion (T1–T10) with invalid-target protection.',
          'Verified Seasonal Event table (T1=5 to T10=118) + saved custom inputs for VS & King of the Seas.',
          'Zero-friction silent auto-save for server, language, and training inputs + save & compare up to 5 Training Day plans.',
          'Full Arabic & English (RTL/LTR) support and one-click Discord/Alliance summary copy.'
        ],
        privacyTitle: 'Privacy & Terms of Use',
        p1Title: '1) 100% Local-Only Auto-Save',
        p1Body: 'Your last training inputs, server number, language, and saved plans are stored automatically in your browser via <span class="mono-num">localStorage</span> with zero external servers, and can be cleared anytime from "My Plans".',
        p2Title: '2) Game Account Security',
        p2Body: 'TactikOps will never ask for your game password, email address, or login tokens. Any site requesting your game credentials is not affiliated with us.',
        p3Title: '3) Disclaimer & Trademarks',
        p3Body: 'TactikOps is an independent, free community project built to assist players and is not officially affiliated with or endorsed by the developers of Last Beacon Survival. All in-game names and trademarks belong to their respective owners.',
        contactTitle: 'Suggest a Feature / Contact Us',
        contactSub: 'Have an idea for a new tool or feedback on a calculation? Send it directly here.',
        contactSenderLabel: 'Commander or Alliance Name (optional)',
        contactSenderPh: 'e.g. Viper — KSA Alliance',
        contactMsgLabel: 'Your Suggestion or Feedback',
        contactMsgPh: 'Briefly describe your idea or note...',
        contactSubmit: 'Send Suggestion',
        contactCopy: 'Copy Text to Share',
        obBadge: 'Quick Auto Setup',
        obTitle: 'Personalize for Your Server (Optional)',
        obSub: 'Enter your server number only — we auto-detect your generation, unlocked systems, and today\'s stage, or skip straight in.',
        obStateLabel: 'Server / State Number (optional)',
        obSave: 'Save & Personalize',
        obSkip: 'Skip to Calculator →',
        obCloseNoEdit: 'Close Without Changes',
        obCloseAria: 'Skip and close'
      },
      preview: {
        emptyTitle: 'Automatic Server Preview',
        emptyDefault: 'Default: {gen}',
        emptyDesc: 'Enter your server number above to automatically display your generation (<span class="mono-num text-white">G1–G4</span>), estimated age, and currently unlocked systems.',
        stateLabel: 'State #{num}',
        ageLabel: '~{days}d ({range})',
        unlocksTitle: 'Currently Unlocked on Your Server:',
        todayUtc: 'Today (UTC):',
        note: 'Note: Server age and generation are estimated from calibrated anchors (<span class="mono-num">S1–S72</span>).'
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
        serverSaved: 'Server settings saved and recommendations personalized!',
        needMsg: 'Please enter your suggestion or feedback first.',
        ideaSent: 'Suggestion sent successfully — thank you!',
        needCopyMsg: 'Write your suggestion first before copying.',
        ideaCopied: 'Suggestion text copied!'
      },
      copy: {
        summaryTitle: 'Troop Calculator Summary — Last Beacon Survival ({meta})',
        stateMeta: 'State #{num}',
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
