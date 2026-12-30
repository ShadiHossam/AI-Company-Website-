-- Replaces the Arabic post /ar/blog/24h-window-and-pricing with the approved copy
-- (package ARB1): the old text had wrong WhatsApp pricing facts.
--
-- Run AFTER the branch is live. The older site code removes the tabs and checkboxes.
-- Not touched: slug, publish date, author, category, hero photo and its alt text.
-- The old row is copied to blog_posts_backup_20261230 first (private: RLS on, no
-- policies). Delete that table once the new post is confirmed.
--
-- To undo:
--   update blog_posts p set ar_title = b.ar_title, ar_description = b.ar_description,
--     ar_meta_title = b.ar_meta_title, ar_meta_description = b.ar_meta_description,
--     ar_body_markdown = b.ar_body_markdown, updated_at = b.updated_at
--   from blog_posts_backup_20261230 b where p.id = b.id;

begin;

create table if not exists blog_posts_backup_20261230 as
  select * from blog_posts where slug = '24h-window-and-pricing' and deleted_at is null;
alter table blog_posts_backup_20261230 enable row level security;

do $do$
declare n int;
begin
  update blog_posts
     set ar_title = 'نافذة 24 ساعة واتساب للأعمال: كيف تُحسب تكلفة الرسائل؟',
         ar_meta_title = 'نافذة 24 ساعة واتساب وتكلفة الرسائل | Lenoo AI',
         ar_description = 'نافذة 24 ساعة واتساب لا تعني ردوداً مجانية بلا حد: الحساب بكل رسالة مُسلَّمة، وأول 1,000 رسالة خدمة شهرياً لكل رقم مجانية. اعرفوا ما يُحسب وكيف تقللونه.',
         ar_meta_description = 'نافذة 24 ساعة واتساب لا تعني ردوداً مجانية بلا حد: الحساب بكل رسالة مُسلَّمة، وأول 1,000 رسالة خدمة شهرياً لكل رقم مجانية. اعرفوا ما يُحسب وكيف تقللونه.',
         updated_at = now(),
         ar_body_markdown = $leno$<div class="leno-summary">
<p><strong>ملخص سريع</strong> نافذة 24 ساعة واتساب هي المدة التي يمكنكم فيها الرد بحرية على العميل بعد آخر رسالة منه. لكنها لم تعد تعني ردوداً مجانية بلا حد: تحاسب Meta على كل رسالة مُسلَّمة، وتمنح كل رقم أول 1,000 رسالة خدمة مجاناً في الشهر، ثم تبدأ الرسوم.</p>
</div>
<div class="leno-btnbox"><a aria-label="احجزوا جلسة مجانية مع Lenoo AI لمراجعة رسائل واتساب" href="https://lenooai.com/ar/contact">احجزوا جلسة مجانية لمراجعة واتساب</a><a aria-label="راسلوا Lenoo AI على واتساب بخصوص تكلفة الرسائل" href="https://wa.me/971501951590" rel="noopener" target="_blank">راسلونا على واتساب</a></div>
<img alt="رسم لمحادثات مع عميل وساعة ترمز إلى نافذة 24 ساعة واتساب للأعمال" class="article-img" height="675" loading="lazy" src="https://lenooai.com/images/blog/ar-whatsapp-24h-window.webp" width="1200"/>

<h2 id="sec-1">ما هي نافذة 24 ساعة في واتساب للأعمال؟</h2>
<p>نافذة 24 ساعة هي مؤقت <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages" rel="noopener" target="_blank">يبدأ عندما يراسلكم العميل أو يتصل بكم</a> على منصة واتساب للأعمال. ما دام المؤقت يعمل، يمكنكم الرد بنص حر أو صورة أو ملف، دون قالب معتمد مسبقاً. تسميها Meta «نافذة خدمة العملاء».</p>
<p>بعد انتهاء المؤقت تتغير القاعدة: <a href="https://whatsappbusiness.com/policy/" rel="noopener" target="_blank">لا تُرسل خارج النافذة إلا القوالب المعتمدة</a>. لذلك تحدد النافذة <strong>نوع الرسالة</strong> المسموح بها، ولا تحدد وحدها إن كانت مجانية.</p>
<h3>هل تتجدد النافذة مع كل رسالة؟</h3>
<p>نعم. إذا راسلكم العميل أو اتصل مرة أخرى قبل انتهاء المؤقت، <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">يعود العدّ إلى 24 ساعة</a> من جديد. مثال: كتب العميل الأحد الساعة 10 صباحاً، ثم كتب مجدداً الساعة 6 مساءً، فتبقى النافذة مفتوحة حتى 6 مساءً يوم الاثنين. أما ردودكم أنتم فلا تمدد النافذة.</p>

<h2 id="sec-2">كيف تُحسب تكلفة رسائل واتساب للأعمال اليوم؟</h2>
<p>تُحسب التكلفة لكل رسالة مُسلَّمة من الشركة إلى العميل. هذا هو النظام <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">منذ 1 يوليو 2025</a>، وقد حل محل الحساب القديم بالمحادثة. الرسالة التي لم تصل لا تُحسب، والرسائل التي يرسلها العميل إليكم بلا رسوم.</p>
<p>يحدد سعر الرسالة عاملان: فئتها، و<a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">رمز الدولة في رقم المستلم</a>. فالشركة الموجودة في دبي تدفع سعر السعودية عندما تراسل رقماً سعودياً.</p>
<h3>ما الذي تغيّر في أكتوبر 2026؟</h3>
<p>عادت Meta إلى احتساب رسائل كانت مجانية داخل النافذة. يلخص الجدول التغيير كما ورد في <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">سجل تحديثات التسعير لدى Meta</a>:</p>
<div class="leno-scroll"><table>
<thead><tr><th>نوع الرسالة داخل نافذة 24 ساعة</th><th>حتى 30 سبتمبر 2026</th><th>منذ 1 أكتوبر 2026</th></tr></thead>
<tbody>
<tr><td>رد حر على العميل (Service)</td><td>مجاني</td><td>أول 1,000 رسالة شهرياً لكل رقم مجانية، ثم محسوبة</td></tr>
<tr><td>قالب معاملات (Utility)</td><td>مجاني داخل النافذة</td><td>محسوب</td></tr>
<tr><td>قالب تسويقي (Marketing)</td><td>محسوب</td><td>محسوب</td></tr>
<tr><td>قالب رمز تحقق (Authentication)</td><td>محسوب</td><td>محسوب</td></tr>
</tbody></table></div>
<p>لا يشمل الجدول نافذة إعلانات واتساب المجانية المشروحة أدناه. وهناك فئة خامسة هي وكيل الأعمال من Meta (Meta Business Agent)، و<a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">تُحاسب حسب استهلاك الذكاء الاصطناعي</a> لا بسعر ثابت للرسالة، ولا تشملها الرسائل المجانية.</p>

<h2 id="sec-3">هل الرد داخل نافذة 24 ساعة مجاني؟</h2>
<p>مجاني حتى حد معين فقط. تمنح Meta <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">أول 1,000 رسالة خدمة مُسلَّمة في الشهر لكل رقم</a> دون رسوم، وتبدأ المحاسبة من الرسالة رقم 1,001. ينطبق الحد على رد الموظف وعلى رد البوت الذي يعمل بحل من خارج Meta. أما ردود وكيل الأعمال من Meta فتُحاسب ولا تدخل في الرصيد المجاني.</p>
<div class="leno-ix" id="ix-ar-24h-charged">
<p class="leno-ix-title" id="ix-ar-24h-charged-t">هل تُحسب هذه الرسالة؟</p>
<div aria-labelledby="ix-ar-24h-charged-t" class="leno-ix-tabs" role="radiogroup">
<input checked="" id="ix-ar-24h-charged-1" name="ix-ar-24h-charged" type="radio"/><label for="ix-ar-24h-charged-1"><span>رد حر على العميل</span></label>
<div class="leno-ix-panel"><p>الفئة: خدمة (Service)، وتُرسل داخل النافذة فقط.</p><p>مجانية ضمن أول 1,000 رسالة خدمة في الشهر لكل رقم، ومحسوبة بعدها.</p></div>
<input id="ix-ar-24h-charged-2" name="ix-ar-24h-charged" type="radio"/><label for="ix-ar-24h-charged-2"><span>قالب تأكيد طلب</span></label>
<div class="leno-ix-panel"><p>الفئة: معاملات (Utility).</p><p>محسوب داخل النافذة وخارجها. كان مجانياً داخلها حتى 30 سبتمبر 2026.</p><p>الاستثناء: نافذة الإعلان المجانية.</p></div>
<input id="ix-ar-24h-charged-3" name="ix-ar-24h-charged" type="radio"/><label for="ix-ar-24h-charged-3"><span>قالب عرض ترويجي</span></label>
<div class="leno-ix-panel"><p>الفئة: تسويق (Marketing).</p><p>محسوب داخل نافذة 24 ساعة وخارجها، ما لم تكن نافذة الإعلان المجانية مفتوحة.</p></div>
<input id="ix-ar-24h-charged-4" name="ix-ar-24h-charged" type="radio"/><label for="ix-ar-24h-charged-4"><span>رد على عميل من إعلان</span></label>
<div class="leno-ix-panel"><p>العميل ضغط من هاتفه إعلاناً يفتح واتساب، ورددتم عليه خلال 24 ساعة.</p><p>ردكم مجاني، ويفتح نافذة دخول مجانية قد تمتد إلى 7 أيام، ما لم يكن الرد من وكيل Meta.</p></div>
<input id="ix-ar-24h-charged-5" name="ix-ar-24h-charged" type="radio"/><label for="ix-ar-24h-charged-5"><span>رسالة من العميل</span></label>
<div class="leno-ix-panel"><p>لا رسوم عليكم مقابل ما يرسله العميل.</p><p>كل رسالة منه تعيد عدّ نافذة 24 ساعة من البداية.</p></div>
</div>
<p class="leno-ix-src">المصدر: صفحة التسعير في توثيق Meta للمطورين، كما كانت في 30 ديسمبر 2026.</p>
</div>
<h3>ثلاثة تفاصيل تؤثر في فاتورتكم</h3>
<p>هذه الشروط مذكورة في <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">قواعد الرسائل المجانية الشهرية</a>:</p>
<ul>
<li><strong>الرصيد لا يُرحَّل.</strong> ما لم تستخدموه هذا الشهر لا يُضاف إلى الشهر التالي.</li>
<li><strong>الحد لكل رقم.</strong> إذا كان لديكم رقمان، فلكل رقم 1,000 رسالة خاصة به.</li>
<li><strong>وسيلة الدفع ضرورية.</strong> من دون وسيلة دفع مسجلة على الحساب تتوقف Meta عن تسليم ردودكم بعد استهلاك الرصيد المجاني.</li>
</ul>
<div class="leno-btnbox"><a aria-label="اطلبوا من Lenoo AI مراجعة عدد رسائل واتساب المحسوبة" href="https://lenooai.com/ar/contact">اعرفوا كم رسالة تُحسب عليكم</a><a aria-label="أرسلوا إلى Lenoo AI على واتساب عدد رسائلكم الشهري" href="https://wa.me/971501951590" rel="noopener" target="_blank">أرسلوا لنا عدد رسائلكم الشهري</a></div>

<h2 id="sec-4">كم تمتد نافذة إعلانات واتساب المجانية؟</h2>
<p>قد تمتد <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">حتى 7 أيام</a>، وتبدأ من لحظة ردكم على العميل لا من لحظة ضغطه على الإعلان. اسمها لدى Meta «نافذة نقطة الدخول المجانية»، وتشترط ثلاثة أمور:</p>
<ol>
<li>أن يراسلكم العميل من إعلان يفتح واتساب مباشرة (Click to WhatsApp).</li>
<li>أن يستخدم تطبيق واتساب على هاتف أندرويد أو آيفون، لا نسخة الكمبيوتر أو الويب.</li>
<li>أن تردوا وهو ما زال داخل نافذة 24 ساعة.</li>
</ol>
<p>خلالها <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">لا تحاسبكم Meta على رسائل التسويق والمعاملات والتحقق والخدمة</a>، وتبقى ردود وكيل Meta محسوبة. وإذا مرت 24 ساعة على آخر رسالة من العميل، فأرسلوا قالباً معتمداً، وهو بلا رسوم ما دامت نافذة الإعلان مفتوحة.</p>
<p><strong>لماذا تقرؤون «72 ساعة» في أماكن أخرى؟</strong> لأنها المدة السابقة. وما زالت <a href="https://whatsappbusiness.com/products/platform-pricing/" rel="noopener" target="_blank">صفحة الأسعار التعريفية على موقع واتساب للأعمال</a> تذكرها عند مراجعتنا في 30 ديسمبر 2026، وتذكر أيضاً أن ردود الخدمة مجانية. اعتمدنا هنا على <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">توثيق Meta للمطورين</a> لأنه يحدد تاريخ سريان كل تغيير.</p>
<p>ولربط الإعلان بمحادثة تنتهي بطلب ودفع، اقرؤوا <a href="https://lenooai.com/ar/blog/whatsapp-commerce">البيع عبر واتساب من الاستفسار إلى الفاتورة</a>.</p>

<h2 id="sec-5">ما الرسوم التي يضيفها مزوّد الخدمة؟</h2>
<p>رسوم Meta ليست الفاتورة كلها. قد يضيف المزوّد اشتراكاً في منصته، أو رسوم إعداد ودعم، أو زيادة على سعر الرسالة، وهذه تختلف من مزوّد إلى آخر. اسألوا أولاً عن نوع المزوّد، لأنه يحدد من يرسل إليكم فاتورة الرسائل:</p>
<div class="leno-scroll"><table>
<thead><tr><th>نوع المزوّد لدى Meta</th><th>من يصدر فاتورة رسائل واتساب؟</th><th>ما تنتبهون له</th></tr></thead>
<tbody>
<tr><td>شريك حلول (Solution Partner)</td><td><a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/overview" rel="noopener" target="_blank">يمكنه إصدار الفاتورة لكم مباشرة</a></td><td>اطلبوا فصل سعر Meta عن زيادة المزوّد</td></tr>
<tr><td>مزوّد تقني (Tech Provider)</td><td><a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/overview" rel="noopener" target="_blank">تحاسبكم Meta، ويحاسبكم المزوّد على خدماته</a></td><td>أضيفوا وسيلة دفع خاصة بكم لدى Meta</td></tr>
</tbody></table></div>
<p>والفرق بين التطبيق المجاني والمنصة، وخطوات التسجيل واعتماد القوالب، مشروحة في صفحة <a href="https://lenooai.com/ar/services/whatsapp-ai-automation/business-api">واجهة واتساب للأعمال في الإمارات</a>.</p>

<h2 id="sec-6">أربعة سيناريوهات: ما الذي يُحسب فعلاً؟</h2>
<p>يتغير الحساب بحسب من بدأ المحادثة، ومتى رددتم، وكم رسالة أرسلتم. الأمثلة التالية توضيحية، ومبنية على <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">قواعد التسعير لدى Meta</a>:</p>
<div class="leno-scroll"><table>
<thead><tr><th>السيناريو</th><th>ما يحدث</th><th>ما يُحسب</th></tr></thead>
<tbody>
<tr><td>متجر يعلن على إنستغرام</td><td>ضغط العميل الإعلان من هاتفه، ورد المتجر في اليوم نفسه</td><td>لا رسوم ما دامت نافذة الإعلان مفتوحة، إلا إذا كان الرد من وكيل Meta</td></tr>
<tr><td>عيادة ترد على 3,000 رسالة خدمة في شهر من رقمها</td><td>كل الردود داخل نافذة 24 ساعة</td><td>2,000 رسالة، بعد خصم 1,000 مجانية</td></tr>
<tr><td>شركة تتابع عميلاً صامتاً منذ أسبوع</td><td>النافذة مغلقة، فأرسلت قالباً معتمداً</td><td>القالب، حسب فئته ورقم المستلم</td></tr>
<tr><td>فريق دعم رد بعد يومين</td><td>انتهت النافذة قبل الرد</td><td>قالب لإعادة فتح الحديث، ثم رسائل الخدمة بعد رد العميل</td></tr>
</tbody></table></div>

<h2 id="sec-7">كيف تقللون التكلفة دون إبطاء الرد؟</h2>
<p>قللوا عدد الرسائل في كل محادثة، لا سرعة الرد. فالمحاسبة على <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">كل رسالة من الشركة إلى العميل</a>، والبوت الذي يعمل بحل من خارج Meta ويقسم إجابة واحدة إلى 3 رسائل قصيرة يستهلك 3 من رصيد الشهر.</p>
<ul>
<li><strong>اجمعوا الإجابة في رسالة واحدة.</strong> السعر والموعد والعنوان في رد واحد أوضح للعميل وأقل عدداً.</li>
<li><strong>اطلبوا كل المعلومات الناقصة دفعة واحدة.</strong> «ما الخدمة، وفي أي يوم؟» بدلاً من سؤالين متتاليين.</li>
<li><strong>احذفوا الرسائل التي لا تضيف شيئاً،</strong> مثل «جارٍ التحقق» ثم «شكراً لانتظاركم».</li>
<li><strong>أرسلوا التأكيد بصيغة رد حر</strong> إذا كانت النافذة مفتوحة ورصيد الرقم المجاني لم ينتهِ، بدلاً من قالب معاملات محسوب.</li>
<li><strong>ردوا على عملاء الإعلانات أولاً،</strong> لأن ردكم خلال 24 ساعة هو ما يفتح النافذة المجانية.</li>
</ul>
<p>ولا تستخدموا الرسائل الجماعية بديلاً عن الرد: كل قالب تسويقي يُسلَّم يُحسب وحده. المقارنة كاملة في <a href="https://lenooai.com/ar/blog/broadcast-vs-bot">الرسائل الجماعية أم المحادثة الذكية</a>. وإذا كان عدة موظفين يردون على الرقم نفسه، فإن <a href="https://lenooai.com/ar/blog/shared-inbox">صندوق واتساب مشترك بين الفريق والوكيل الذكي</a> يمنع تكرار الرد على العميل.</p>
<p>تبني Lenoo AI <a href="https://lenooai.com/ar/services/whatsapp-ai-automation">شات بوت واتساب للشركات</a> الذي يجيب ويحجز ويسجل الطلب، ويمكن تصميم المسار ليصل إلى النتيجة بأقل عدد من الرسائل.</p>

<h2 id="sec-8">ماذا تسألون المزوّد قبل التوقيع؟</h2>
<p>ابدؤوا بسؤال واحد: «هل تحسبون بالرسالة أم بالمحادثة؟». الحساب لدى Meta <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">بالرسالة</a>، فإذا جاء العرض بسعر «للمحادثة»، فاطلبوا شرحاً مكتوباً لما يشمله هذا السعر.</p>
<div class="leno-ix" id="ix-ar-24h-contract">
<p class="leno-ix-title" id="ix-ar-24h-contract-t">راجعوا هذه النقاط مع المزوّد قبل التوقيع</p>
<div aria-labelledby="ix-ar-24h-contract-t" class="leno-ix-list" role="group">
<p class="leno-ix-group">رسوم Meta</p>
<label><input type="checkbox"/><span>العرض يحسب الرسائل المُسلَّمة، لا «المحادثات».</span></label>
<label><input type="checkbox"/><span>العرض يذكر حد 1,000 رسالة خدمة لكل رقم وما يحدث بعده.</span></label>
<label><input type="checkbox"/><span>قوالب المعاملات داخل النافذة محسوبة في التقدير.</span></label>
<p class="leno-ix-group">رسوم المزوّد</p>
<label><input type="checkbox"/><span>كل بند منفصل: الاشتراك، والإعداد، والدعم، وأي زيادة على سعر الرسالة.</span></label>
<label><input type="checkbox"/><span>مكتوب من يصدر فاتورة الرسائل: Meta أم المزوّد.</span></label>
<p class="leno-ix-group">المتابعة</p>
<label><input type="checkbox"/><span>تصلكم أعداد الرسائل حسب الفئة كل شهر.</span></label>
<label><input type="checkbox"/><span>رسائل الإعلانات المجانية تظهر منفصلة عن الرسائل المحسوبة.</span></label>
<p class="leno-ix-count">7</p>
</div>
<p class="leno-ix-src">أي خانة فارغة هي سؤال للمزوّد قبل التوقيع.</p>
</div>
<p>وإن أردتم رأياً ثانياً، يراجع فريق Lenoo AI العرض معكم في جلسة مجانية قبل التوقيع.</p>
<p>ولاختيار نوع البوت نفسه قبل مقارنة العروض، راجعوا دليل <a href="https://lenooai.com/ar/blog/whatsapp-business-bot-gulf">بوت واتساب للأعمال من الرد الآلي إلى الوكيل الذكي</a>.</p>

<h2>الأسئلة الشائعة</h2>
<p><strong>هل نافذة الـ 24 ساعة تبدأ من أول رسالة يُرسلها العميل أم تتجدد مع كل رسالة جديدة؟</strong></p>
<p>تبدأ من رسالة العميل الأولى أو مكالمته، ثم تتجدد مع كل رسالة أو مكالمة جديدة منه. لذلك تُحسب المدة دائماً من آخر تواصل من العميل، لا من أول رسالة ولا من آخر رد أرسله فريقكم.</p>
<p><strong>ماذا يحدث إذا أراد فريقي متابعة العميل بعد انتهاء نافذة الـ 24 ساعة؟</strong></p>
<p>لا يمكن إرسال رد حر بعد انتهاء النافذة. أرسلوا قالباً معتمداً مسبقاً، ويُحسب عند تسليمه حسب فئته ورمز دولة المستلم، إلا إذا كانت نافذة الإعلان المجانية مفتوحة. وعندما يرد العميل تُفتح نافذة جديدة.</p>
<p><strong>ما الفرق بين نافذة الـ 24 ساعة ونافذة إعلانات واتساب؟</strong></p>
<p>نافذة الـ 24 ساعة تُفتح بأي رسالة من العميل، وتسمح بالرد الحر، ورسائل الخدمة فيها مجانية حتى 1,000 رسالة شهرياً لكل رقم. نافذة الإعلانات تُفتح عندما تردون على عميل جاء من إعلان يفتح واتساب، وقد تمتد إلى 7 أيام، ولا رسوم فيها على القوالب ورسائل الخدمة.</p>
<p><strong>هل تختلف تكلفة رسائل واتساب للأعمال بين الإمارات والسعودية ومصر؟</strong></p>
<p>نعم. لكل من الإمارات والسعودية ومصر سعرها لرسائل التسويق والمعاملات والتحقق والخدمة، والمعتمد هو رمز الدولة في رقم المستلم لا مقر شركتكم. ويمكن أن يكون حسابكم لدى Meta بالدرهم الإماراتي.</p>
<p><strong>هل يمكن الجمع بين الرد الآلي والبشري داخل نافذة واحدة دون رسوم إضافية؟</strong></p>
<p>نعم، فالتحويل من البوت إلى الموظف لا يضيف في ذاته رسوماً من Meta. وإذا كان البوت يعمل بحل من خارج Meta، فرسائله ورسائل الموظف تُحسب معاً ضمن أول 1,000 رسالة خدمة مجانية شهرياً لكل رقم، ثم تُحسب كل رسالة بعدها. ويختلف الأمر إذا كان البوت هو وكيل Meta نفسه، لأن له محاسبة مستقلة.</p>
<p><strong>كيف أعرف هل يُحاسبني المزوّد على رسوم إضافية فوق رسوم واتساب الرسمية؟</strong></p>
<p>اطلبوا عرضاً يفصل رسوم Meta عن رسوم المزوّد: الاشتراك، والإعداد، والدعم، وأي زيادة على سعر الرسالة. ثم قارنوا سعر الرسالة في العرض ببطاقة أسعار Meta المنشورة للفئة والدولة نفسها.</p>
<p><strong>هل جميع الرسائل داخل نافذة الـ 24 ساعة مجانية أم فقط رسائل الخدمة؟</strong></p>
<p>رسائل الخدمة فقط، وحتى 1,000 رسالة شهرياً لكل رقم. قوالب التسويق والمعاملات والتحقق محسوبة حتى داخل النافذة. والاستثناء هو نافذة الدخول المجانية القادمة من إعلان يفتح واتساب.</p>
<p><strong>هل واتساب الأعمال مجاني؟</strong></p>
<p>تطبيق واتساب للأعمال على الهاتف مجاني. أما منصة واتساب للأعمال، التي تحتاجونها لتشغيل بوت أو ربط أنظمتكم، فتحاسب على الرسائل المُسلَّمة: قوالب التسويق والمعاملات والتحقق محسوبة، ورسائل الخدمة محسوبة بعد أول 1,000 رسالة شهرياً لكل رقم. ولا رسوم على هذه الرسائل داخل نافذة الإعلان المجانية.</p>

<h2 id="sec-9">نصائح وتحذيرات من الخبراء</h2>
<p>راجعوا أسعار الرسائل مع بداية كل ربع سنة، لأن Meta <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">تغيّر الأسعار في أول يوم من الربع فقط</a>، وتعلن التغيير مسبقاً. وعند تحديث هذا المقال، كانت آخر بطاقة معلنة تسري من 1 يناير 2027.</p>
<ul>
<li><strong>نصيحة:</strong> سجلوا عدد رسائل الخدمة لكل رقم أسبوعياً، حتى تعرفوا متى تقتربون من الرسالة رقم 1,000.</li>
<li><strong>نصيحة:</strong> جربوا مسار البوت على عشر محادثات حقيقية، وعدّوا رسائله في كل محادثة.</li>
<li><strong>تحذير:</strong> لا تضعوا عرضاً ترويجياً داخل قالب معاملات. لكل فئة غرض محدد وسعر مختلف.</li>
<li><strong>تحذير:</strong> لا ترسلوا قوالب إلى من لم يوافق. <a href="https://whatsappbusiness.com/policy/" rel="noopener" target="_blank">تشترط سياسة واتساب موافقة المستلم</a>، والتفاصيل في دليل <a href="https://lenooai.com/ar/blog/opt-in-and-pdpl">موافقة العميل على رسائل واتساب</a>.</li>
</ul>

<h2 id="sec-10">المراجع</h2>
<ul>
<li><a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" rel="noopener" target="_blank">Meta للمطورين: التسعير على منصة واتساب للأعمال</a></li>
<li><a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages" rel="noopener" target="_blank">Meta للمطورين: إرسال الرسائل ونافذة خدمة العملاء</a></li>
<li><a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/overview" rel="noopener" target="_blank">Meta للمطورين: أنواع مزوّدي الحلول</a></li>
<li><a href="https://whatsappbusiness.com/products/platform-pricing/" rel="noopener" target="_blank">واتساب للأعمال: صفحة أسعار المنصة</a></li>
<li><a href="https://whatsappbusiness.com/policy/" rel="noopener" target="_blank">سياسة رسائل واتساب للأعمال</a></li>
</ul>
<div class="leno-cta">
<p class="leno-cta-title"><strong>كم رسالة واتساب ستُحسب عليكم الشهر القادم؟</strong></p>
<p class="leno-cta-text">في جلسة مجانية مدتها 30 دقيقة، تراجع Lenoo AI معكم مسار الردود الحالي وتحدد أين يمكن تقليل عدد الرسائل.</p>
<div class="leno-btnbox"><a aria-label="احجزوا جلسة مجانية مدتها 30 دقيقة مع Lenoo AI" href="https://lenooai.com/ar/contact">احجزوا الجلسة المجانية</a><a aria-label="راسلوا Lenoo AI على واتساب الآن" href="https://wa.me/971501951590" rel="noopener" target="_blank">راسلونا على واتساب</a></div>
</div>
$leno$
   where slug = '24h-window-and-pricing'
     and deleted_at is null;
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'expected 1 post, found %. Nothing was changed.', n;
  end if;
end
$do$;

commit;

-- Should show the new title, today's date, and new_body = true.
select slug, ar_title, pub_date, updated_at,
       position('ix-ar-24h-charged' in ar_body_markdown) > 0 as new_body
  from blog_posts
 where slug = '24h-window-and-pricing' and deleted_at is null;
