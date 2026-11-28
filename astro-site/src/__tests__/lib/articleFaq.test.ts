import { describe, it, expect } from 'vitest';
import { marked } from 'marked';
import { processArticleFaq } from '../../lib/articleFaq';

const render = async (md: string) => processArticleFaq(await marked(md));

describe('processArticleFaq', () => {
  it('numbers ### questions and builds FAQPage schema', async () => {
    const r = await render(`## Intro\n\nText.\n\n## FAQ\n\n### First question?\n\nAnswer one.\n\nMore one.\n\n### 2. Second question?\n\nAnswer two.\n`);
    expect(r.faq).toEqual([
      { question: 'First question?', answer: 'Answer one. More one.' },
      { question: 'Second question?', answer: 'Answer two.' },
    ]);
    expect(r.html).toContain('<h3 class="faq-q"><span class="faq-num" aria-hidden="true">1</span>');
    expect(r.html).toContain('<span class="faq-num" aria-hidden="true">2</span><span class="faq-q-text">Second question?</span>');
    expect(r.faqSchema).toMatchObject({ '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: 'First question?' }, {}] });
  });

  it('handles Arabic bold questions with the answer on the next line', async () => {
    const r = await render(`## الأسئلة الشائعة عن الأتمتة\n\n**ما هو السؤال الأول؟**\nالجواب الأول.\n\n**ما هو السؤال الثاني؟**\n\nالجواب الثاني.\n`);
    expect(r.faq).toEqual([
      { question: 'ما هو السؤال الأول؟', answer: 'الجواب الأول.' },
      { question: 'ما هو السؤال الثاني؟', answer: 'الجواب الثاني.' },
    ]);
    expect(r.html).toContain('<p class="faq-q"><strong><span class="faq-num" aria-hidden="true">1</span>');
  });

  it('keeps a closing CTA out of the last answer and flags it', async () => {
    const r = await render(`## FAQ: Pricing\n\n### How much?\n\nIt depends.\n\nReady? [Book a free 30-minute call](/contact).\n`);
    expect(r.faq).toEqual([{ question: 'How much?', answer: 'It depends.' }]);
    expect(r.endsWithCta).toBe(true);
  });

  it('leaves articles without an FAQ section alone', async () => {
    const md = `## The questions to ask a vendor\n\n### Who owns the data?\n\nYou do.\n`;
    const html = await marked(md);
    const r = processArticleFaq(html);
    expect(r.html).toBe(html);
    expect(r.faqSchema).toBeNull();
    expect(r.endsWithCta).toBe(false);
  });
});
