-- Adds four internal links to three Arabic blog posts (SEO items L49, L50, L52, L53).
-- Run once in the Supabase SQL editor. Safe to run again: a post that already has
-- the link is skipped. Each new paragraph goes right after the paragraph named in the
-- package. The check at the end should show link_present = true on all four rows.

begin;

-- L49
update blog_posts
   set ar_body_markdown = regexp_replace(
         ar_body_markdown,
         '((?:^|\n)نقطة التحوّل واضحة عملياً[.][^\n]*)',
         E'\\1\n\nوإذا كنتم تريدون من يصمم البوت ويربطه بأنظمتكم على رقم شركتكم، فاطلعوا على خدمة [شات بوت واتساب للشركات](/ar/services/whatsapp-ai-automation).')
 where slug = 'whatsapp-business-bot-gulf'
   and deleted_at is null
   and position('[شات بوت واتساب للشركات](/ar/services/whatsapp-ai-automation)' in ar_body_markdown) = 0;

-- L50
update blog_posts
   set ar_body_markdown = regexp_replace(
         ar_body_markdown,
         '((?:^|\n)ثلاثة نماذج تحكم السوق:[^\n]*)',
         E'\\1\n\nولمعرفة ما يشمله البناء ومراحله قبل طلب عرض السعر، راجعوا صفحة [شات بوت خدمة العملاء](/ar/services/ai-chatbot-development).')
 where slug = 'ai-chatbot-cost'
   and deleted_at is null
   and position('[شات بوت خدمة العملاء](/ar/services/ai-chatbot-development)' in ar_body_markdown) = 0;

-- L52
update blog_posts
   set ar_body_markdown = regexp_replace(
         ar_body_markdown,
         '((?:^|\n)لذلك التدريب ليس خطوة تُضاف[^\n]*)',
         E'\\1\n\nولتدريب كل قسم على مهامه الفعلية، تقدم Lenoo AI برامج [تدريب على الذكاء الاصطناعي للشركات](/ar/services/ai-training) في دبي والإمارات.')
 where slug = 'ai-for-business-dubai'
   and deleted_at is null
   and position('[تدريب على الذكاء الاصطناعي للشركات](/ar/services/ai-training)' in ar_body_markdown) = 0;

-- L53
update blog_posts
   set ar_body_markdown = regexp_replace(
         ar_body_markdown,
         '((?:^|\n)المعيار الأول: هل تبني الشركة[^\n]*)',
         E'\\1\n\nويمكنكم الاطلاع على برامج [تدريب الموظفين على الذكاء الاصطناعي](/ar/services/ai-training) حسب الوظيفة.')
 where slug = 'ai-chatbot-cost'
   and deleted_at is null
   and position('[تدريب الموظفين على الذكاء الاصطناعي](/ar/services/ai-training)' in ar_body_markdown) = 0;

commit;

select 'L49' as item, slug, position('[شات بوت واتساب للشركات](/ar/services/whatsapp-ai-automation)' in ar_body_markdown) > 0 as link_present from blog_posts where slug = 'whatsapp-business-bot-gulf' and deleted_at is null
union all
select 'L50' as item, slug, position('[شات بوت خدمة العملاء](/ar/services/ai-chatbot-development)' in ar_body_markdown) > 0 as link_present from blog_posts where slug = 'ai-chatbot-cost' and deleted_at is null
union all
select 'L52' as item, slug, position('[تدريب على الذكاء الاصطناعي للشركات](/ar/services/ai-training)' in ar_body_markdown) > 0 as link_present from blog_posts where slug = 'ai-for-business-dubai' and deleted_at is null
union all
select 'L53' as item, slug, position('[تدريب الموظفين على الذكاء الاصطناعي](/ar/services/ai-training)' in ar_body_markdown) > 0 as link_present from blog_posts where slug = 'ai-chatbot-cost' and deleted_at is null;
