# صفحات الخدمات ومقال واتساب (30 ديسمبر 2026): الحاجات اللي لسه ناقصة

الفرع `claude/blissful-fermat-uianei` فيه 8 صفحات بالنصوص المعتمدة:

- إنجليزي: `/services/ai-agents`، `/services/ai-agents/dubai`، `/services/ai-training`
- عربي: `/ar/services/ai-automation`، `/ar/services/whatsapp-ai-automation`، `/ar/services/ai-agents`، `/ar/services/ai-chatbot-development`، `/ar/services/ai-training`

## قبل النشر

- [ ] تأكيد الوعود المكتوبة في الصفحات العربي:
  - استرداد كامل خلال 14 يوم من اكتمال المشروع، من غير رسوم الأطراف الخارجية والخدمات المستمرة.
  - متابعة 90 يوم بعد الإطلاق ضمن المشروع.
  - مراجعة بعد 30 يوم من التدريب.
  - مسار واتساب الواحد من أسبوعين لأربعة، والإعداد متعدد المسارات من 6 لـ 8 أسابيع.
- [ ] دمج الفرع في `master`. الصفحات مش منشورة على lenooai.com لحد ما ده يحصل.

## بعد النشر

- [ ] تشغيل `docs/migrations/2026-12-30-ar-blog-links.sql` مرة واحدة في Supabase SQL Editor. بيضيف 4 روابط في 3 مقالات عربي (L49 وL50 وL52 وL53). المقالات في قاعدة البيانات، فالروابط مش هتظهر من غير الخطوة دي. الملف اتجرب على قاعدة تجريبية بس. آخره المفروض يطلع 4 صفوف كلها `true`.
- [ ] تشغيل `docs/migrations/2026-12-30-ar-blog-24h-window.sql` مرة واحدة في Supabase SQL Editor. بيستبدل مقال `/ar/blog/24h-window-and-pricing` بالنص المعتمد.
  - لازم يتشغل بعد نشر الكود، لأن الكود القديم بيشيل التبويبات وخانات الاختيار من المقال.
  - بياخد نسخة من المقال القديم في جدول `blog_posts_backup_20261230` قبل التعديل. طريقة الرجوع مكتوبة أول الملف، والجدول يتمسح بعد التأكد من المقال.
  - تاريخ التحديث بيبقى يوم التشغيل. المقال ممكن ياخد لحد نص ساعة أو أكتر شوية عشان يظهر، بسبب الكاش.
  - بعدها يتشغل `node checks/verify.mjs https://lenooai.com/ar/blog/24h-window-and-pricing` من ملف ARB1، والنتيجة تتبعت لفريق السيو.
- [ ] تشغيل `docs/migrations/2026-12-30-blog-whatsapp-pricing.sql` مرة واحدة، بعد ملف الـ 24 ساعة. بيصلح 490 جملة عن تسعير واتساب في 100 مقال (169 صفحة عربي وإنجليزي).
  - آخر نتيجة المفروض تطلع فاضية. أي صف فيها هو جملة ماتلقتش، وتتبعت لفريق السيو.
  - بياخد نسخة من المقالات القديمة في جدول `blog_posts_backup_wa_20261230`. طريقة الرجوع أول الملف.
  - الملف اتجرب على قاعدة تجريبية مبنية من صفحات الموقع الحي، مش على قاعدة البيانات الحقيقية.
  - بعدها يتشغل `node checks/verify.mjs https://lenooai.com` من ملف الـ 172 صفحة. بياخد حوالي ربع ساعة، وآخر سطور فيه تتبعت لفريق السيو.
- [ ] تشغيل `checks/verify.mjs` من كل ملف zip على الموقع الحي. الفحص ده اتعمل على نسخة محلية بس، وروابط الصفحات التانية فيه محتاجة الموقع الحي.
- [ ] التأكد إن العناوين القديمة بتحوّل على الموقع الحي:
  - `/services/claude-agent-builds` إلى `/services/ai-agents`
  - `/ar/services/claude-agent-builds` إلى `/ar/services/ai-agents`
  - `/ar/services/ai-automation/business` إلى `/ar/services/ai-automation`
- [ ] نظرة على صور الهيدر. ماتغيرتش، بس ماظهرتش في الفحص المحلي لأن بيئة الشغل كانت بتمنع المواقع الخارجية.

## تسعير واتساب القديم

الـ 172 صفحة اللي في ملف السيو اتغطت: 3 في الكود، و169 في ملف الـ SQL `docs/migrations/2026-12-30-blog-whatsapp-pricing.sql`. صفحة `/services/whatsapp-ai-automation` اتعدلت في الكود كمان.

- جملة واحدة مش في ملف السيو ومحتاجة رأيهم: `/abu-dhabi/chatbot-utilities` فيها "never freeze a per-conversation figure into a proposal".

## مشاكل قديمة في الكود، مش من الشغل ده

`npx astro check` بيطلع خطأين في ملفات ماتلمستش. البناء بينجح عادي:

- `astro-site/src/components/SectionHub.astro:64`: نوع `enPath` و`arPath` مش متوافق مع الـ Layout.
- `astro-site/src/pages/admin/blog/index.astro:34`: المتغير `p` من غير نوع محدد.
