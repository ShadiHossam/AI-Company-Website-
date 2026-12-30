# صفحات الخدمات (30 ديسمبر 2026): الحاجات اللي لسه ناقصة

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
- [ ] تشغيل `checks/verify.mjs` من كل ملف zip على الموقع الحي. الفحص ده اتعمل على نسخة محلية بس، وروابط الصفحات التانية فيه محتاجة الموقع الحي.
- [ ] التأكد إن العناوين القديمة بتحوّل على الموقع الحي:
  - `/services/claude-agent-builds` إلى `/services/ai-agents`
  - `/ar/services/claude-agent-builds` إلى `/ar/services/ai-agents`
  - `/ar/services/ai-automation/business` إلى `/ar/services/ai-automation`
- [ ] نظرة على صور الهيدر. ماتغيرتش، بس ماظهرتش في الفحص المحلي لأن بيئة الشغل كانت بتمنع المواقع الخارجية.

## مشاكل قديمة في الكود، مش من الشغل ده

`npx astro check` بيطلع خطأين في ملفات ماتلمستش. البناء بينجح عادي:

- `astro-site/src/components/SectionHub.astro:64`: نوع `enPath` و`arPath` مش متوافق مع الـ Layout.
- `astro-site/src/pages/admin/blog/index.astro:34`: المتغير `p` من غير نوع محدد.
