// Articles that get HowTo or ItemList JSON-LD, chosen by reading each one.
// Key: `<lang>:<slug>`. `heading` is the exact section heading on the page;
// the steps or items are read from the list or table under it (lib/articleLists).
//
// source: 'ol' = first numbered list in the section, 'section-ol' = every
// numbered list in the section, 'table' = first column of the first table,
// 'h2s' = the headings matching `heading` (a regex) are the items.

export interface ArticleListEntry {
  type: 'howto' | 'itemlist';
  source: 'ol' | 'section-ol' | 'table' | 'h2s';
  heading: string;
  /** ItemList name when the items are headings and no single section heading names them (the article title). */
  name?: string;
}

export const ARTICLE_LISTS: Record<string, ArticleListEntry> = {
  'en:ai-answering-service-uae': { type: 'howto', source: 'ol', heading: "The Pre-Launch Checklist Before You Switch Your Main Number" },
  'en:uae-ai-charter-business': { type: 'howto', source: 'ol', heading: "Practical Steps UAE Private Companies Should Take Now" },
  'en:business-analytics-before-ai': { type: 'howto', source: 'ol', heading: "How to Document Your Baseline Without a Data Science Team" },
  'en:tdra-telemarketing-rules': { type: 'howto', source: 'ol', heading: "A Pre-Launch Compliance Checklist Before Your Voice Agent Dials" },
  'en:llm-evals-for-business': { type: 'howto', source: 'ol', heading: "How to Sample Your Agent's Output Without Writing a Line of Code" },
  'en:abu-dhabi/arabic-chatbot': { type: 'howto', source: 'ol', heading: "Rollout Order: What to Set Up First" },
  'en:abu-dhabi/adipec-support-scaling': { type: 'howto', source: 'ol', heading: "An ADIPEC support scaling checklist for the next spike" },
  'en:abu-dhabi/chatbot-bank': { type: 'howto', source: 'ol', heading: "Pre-launch checklist for a compliant Abu Dhabi bank chatbot" },
  'en:abu-dhabi/bilingual-service': { type: 'howto', source: 'ol', heading: "Building and Publishing the Standard: A Practical Checklist" },
  'en:abu-dhabi/email-automation': { type: 'howto', source: 'ol', heading: "How the Build Works: Mapping, Writing, Scheduling, Tracking" },
  'en:abu-dhabi/shared-services-ai': { type: 'howto', source: 'ol', heading: "How to Decide: A Checklist for Abu Dhabi Group Owners" },
  'en:abu-dhabi/sovereign-hosting-cost-uae': { type: 'howto', source: 'ol', heading: "A cost checklist before you sign" },
  'ar:abu-dhabi/government-portal-integration': { type: 'howto', source: 'ol', heading: "خطوات تنفيذ ربط البوابات الحكومية أبوظبي خطوة خطوة" },
  'ar:human-handoff': { type: 'howto', source: 'ol', heading: "متى يكون الموظف متاحاً؟ إدارة التحويل خارج ساعات العمل في الإمارات" },
  'ar:training-on-data': { type: 'howto', source: 'ol', heading: "محادثات واتساب كمصدر تدريب: الأداة التي يتجاهلها الجميع" },
  'ar:arabic-support-bot-schools': { type: 'howto', source: 'ol', heading: "خطوات عملية لتطبيق روبوت خدمة عملاء عربي في مدرستكم أو حضانتكم" },
  'ar:arabic-support-bot-car-dealerships': { type: 'howto', source: 'ol', heading: "ربط الروبوت بأنظمة DMS وCRM: مراحل التطبيق" },
  'ar:whatsapp-automation-dental-clinics': { type: 'howto', source: 'ol', heading: "كيف تبدأ تشغيل تدفقات واتساب دون إعادة بناء نظامك بالكامل" },
  'ar:abu-dhabi/whatsapp-automation': { type: 'howto', source: 'ol', heading: "رسم الإجراء الحالي قبل أتمتة أي محادثة واتساب" },
  'ar:ai-for-training-institutes': { type: 'howto', source: 'ol', heading: "من أين تبدأون: خارطة طريق عملية لمعهدكم" },
  'ar:genai-use-cases': { type: 'itemlist', source: 'ol', heading: "عشر استخدامات واقعية: من أول رسالة في الصباح حتى آخر تقرير في المساء" },
  'ar:choose-ai-company': { type: 'itemlist', source: 'section-ol', heading: 'الأسئلة الاثنا عشر التي يجب طرحها في الاجتماع الأول' },
  'en:chatbot-types': { type: 'itemlist', source: 'table', heading: 'The Six Types of Business Chatbots, Mapped' },
  'ar:vendor-red-flags': { type: 'itemlist', source: 'h2s', heading: '^العلامة (الأولى|الثانية|الثالثة|الرابعة|الخامسة):', name: 'كيف أختار شركة ذكاء اصطناعي؟ خمس علامات تحذيرية تكشفها قبل التوقيع' },
};
