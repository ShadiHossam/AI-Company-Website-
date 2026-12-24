/**
 * Topic groups for the Abu Dhabi hub. Every post there carries the same
 * category, so the topic comes from the slug (first matching rule wins).
 * A new post that matches nothing lands in the last group.
 */
export const HUB_TOPICS = [
  { id: 'arabic', en: 'Arabic and bilingual service', ar: 'العربية والخدمة ثنائية اللغة' },
  { id: 'data', en: 'Data rules and security', ar: 'قواعد البيانات والأمان' },
  { id: 'channels', en: 'Channels and integrations', ar: 'القنوات والتكاملات' },
  { id: 'sector', en: 'By sector', ar: 'حسب القطاع' },
  { id: 'running', en: 'Planning, cost and daily running', ar: 'التخطيط والتكلفة والتشغيل' },
] as const;

export type HubTopicId = (typeof HUB_TOPICS)[number]['id'];

const RULES: [HubTopicId, RegExp][] = [
  ['channels', /^(sms|live-chat|unified-inbox|instagram|google-business|email-|click-to-whatsapp|whatsapp|self-service-portal|payment-collection|replace-ivr|arabic-voice-agent|ai-booking|ticketing-crm|field-service)|integration/],
  ['arabic', /arabic|bilingual/],
  ['data', /^(sso|sovereign|pdpl|on-premise|n8n|ai-security|doh-|ai-disclosure|records-retention|adgm|accessibility)/],
  ['sector', /^(adipec|ai-assistant-contractors|ai-government|chatbot-(recruitment|restaurant|real-estate|university|pharmacy|travel|school|salon|museum|law-firm|insurance|hotel|logistics|home-services|gym|events|energy|construction|clinic|car-dealership|bank|accounting|hospital|utilities))/],
];

export function hubTopic(slug: string): HubTopicId {
  const s = slug.split('/').pop() ?? slug;
  return RULES.find(([, re]) => re.test(s))?.[0] ?? 'running';
}
