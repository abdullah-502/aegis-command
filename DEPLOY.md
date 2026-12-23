# النشر النظيف — Beacon Tactik | بيكون تاكتيك

المشروع ساكن بالكامل (Static HTML/CSS/JS بدون مرحلة بناء)، ويعمل مباشرة على **GitHub Pages** دون أي تعديل، كما يدعم النشر الفوري على نطاق نظيف عبر **Vercel** أو **Cloudflare Pages**:

## 1. Vercel (جاهز عبر `vercel.json`)
- عبر الواجهة: اربط المستودع في Vercel (Framework Preset: `Other`، Build Command: فارغ، Output Directory: `.`) واختر اسم المشروع مثل `beacon-tactik`.
- أو عبر CLI بعد التثبيت (`npm i -g vercel`):
  ```bash
  vercel --prod
  ```

## 2. Cloudflare Pages
- اربط المستودع في Cloudflare Dashboard ← **Workers & Pages** ← **Pages**.
- الإعدادات:
  - **Framework preset**: `None`
  - **Build command**: *(اتركه فارغاً)*
  - **Build output directory**: `.`
- اختر اسم المشروع `beacon-tactik` للحصول على نطاق `beacon-tactik.pages.dev` (أو اربط نطاقك المخصص).

> ملاحظة: بعد النشر على أي نطاق جديد (مثل `beacon-tactik.vercel.app` أو `beacon-tactik.pages.dev`)، أرسل تصويتاً تجريبياً واحداً لتصلك رسالة تفعيل **FormSubmit** الخاصة بذلك النطاق لمرة واحدة فقط.
