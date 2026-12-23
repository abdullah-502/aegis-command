# النشر والإنتاج — TactikOps | تاكتيك أوبس

المشروع ساكن بالكامل (Static HTML/CSS/JS بدون مرحلة بناء)، جاهز للنشر الفوري مع رؤوس الأمان والكاش عبر ملف `_headers`، وملفات SEO (`robots.txt` و`sitemap.xml`).

## 1. Cloudflare Pages (الخيار الأول الموصى به)
يدعم الاستخدام التجاري وباندويث غير محدود مجاناً مع توزيع عالمي سريع.

### النشر عبر لوحة التحكم (Cloudflare Dashboard):
1. افتح **Cloudflare Dashboard** ← **Workers & Pages** ← **Create** ← **Pages** ← **Connect to Git**.
2. اختر المستودع واضبط الإعدادات كالتالي:
   - **Project name**: `tactikops` (يمنحك الرابط `https://tactikops.pages.dev`)
   - **Production branch**: `main`
   - **Framework preset**: `None`
   - **Build command**: *(اتركه فارغاً)*
   - **Build output directory**: `.`
3. اضغط **Save and Deploy** — سيُطبّق ملف `_headers` تلقائياً لتأمين رؤوس الأمان (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) والكاش.

### أو النشر المباشر عبر CLI (Wrangler):
```bash
npx wrangler pages deploy . --project-name=tactikops
```

## 2. Vercel (خيار بديل عبر `vercel.json`)
- اربط المستودع في Vercel (Framework Preset: `Other`، Build Command: فارغ، Output Directory: `.`) باسم مشروع `tactikops`.
- أو عبر CLI:
  ```bash
  vercel --prod
  ```

> ملاحظة: بعد النشر لأول مرة على `https://tactikops.pages.dev`، أرسل تصويتاً تجريبياً واحداً لتصلك رسالة تفعيل **FormSubmit** الخاصة بذلك النطاق لمرة واحدة فقط.
