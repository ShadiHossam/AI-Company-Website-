import { describe, expect, it } from 'vitest';
import { hubTopic } from './abuDhabiTopics';

describe('hubTopic', () => {
  it.each([
    ['abu-dhabi/chatbot-hotel', 'sector'],
    ['abu-dhabi/arabic-chatbot', 'arabic'],
    ['abu-dhabi/bilingual-service', 'arabic'],
    ['abu-dhabi/pdpl-chatbot', 'data'],
    ['abu-dhabi/malaffi-integration-ai-chat-clinics', 'channels'],
    ['abu-dhabi/sms-automation', 'channels'],
    ['abu-dhabi/chatbot-tco', 'running'],
    ['abu-dhabi/something-new', 'running'],
  ])('%s -> %s', (slug, topic) => expect(hubTopic(slug)).toBe(topic));
});
