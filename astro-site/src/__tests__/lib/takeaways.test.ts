import { describe, it, expect } from 'vitest';
import { marked } from 'marked';
import { splitTakeaways } from '../../lib/takeaways';

const md = (s: string) => marked(s) as string;

describe('splitTakeaways', () => {
  it('lifts a Key Takeaways list with bold lead-ins out of the body', () => {
    const html = md(`Intro para.\n\n## Key Takeaways\n\n- **Check first:** 95% of pilots fail.\n- **Budget by band**: AED 10,000.\n\n## Next Section\n\nBody.`);
    const { takeaways, html: rest } = splitTakeaways(html);
    expect(takeaways?.heading).toBe('Key Takeaways');
    expect(takeaways?.items).toEqual([
      { title: 'Check first', body: '95% of pilots fail.' },
      { title: 'Budget by band', body: 'AED 10,000.' },
    ]);
    expect(rest).toContain('<p>Intro para.</p>');
    expect(rest).toContain('<h2>Next Section</h2>');
    expect(rest).not.toContain('Key Takeaways');
  });

  it('keeps plain bullets as body-only items', () => {
    const { takeaways } = splitTakeaways(md(`## أهم النقاط\n\n- نقطة أولى.\n- **عنوان:** نص.`));
    expect(takeaways?.items).toEqual([{ body: 'نقطة أولى.' }, { title: 'عنوان', body: 'نص.' }]);
  });

  it('keeps a period inside the bold as part of the title', () => {
    const { takeaways } = splitTakeaways(md(`## Key Takeaways\n\n- **A vague idea isn't a scope.** Objectives make it buildable.`));
    expect(takeaways?.items[0]).toEqual({ title: "A vague idea isn&#39;t a scope.", body: 'Objectives make it buildable.' });
  });

  it('leaves the body alone when the first h2 is not a takeaway section', () => {
    const html = md(`Intro.\n\n## Something Else\n\n- a\n\n## Key Takeaways\n\n- b`);
    expect(splitTakeaways(html)).toEqual({ takeaways: null, html });
  });

  it('leaves the body alone when no list follows the heading', () => {
    const html = md(`## Key Takeaways\n\nJust a paragraph.`);
    expect(splitTakeaways(html).takeaways).toBeNull();
  });
});
