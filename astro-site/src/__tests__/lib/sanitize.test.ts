import { describe, expect, it } from 'vitest';
import { sanitizeRichText } from '../../lib/sanitize';

describe('sanitizeRichText', () => {
  it('keeps the radio tabs and checklists used inside posts', () => {
    const html =
      '<div class="leno-ix" id="ix-a"><p class="leno-ix-title" id="ix-a-t">T</p>' +
      '<div aria-labelledby="ix-a-t" class="leno-ix-tabs" role="radiogroup">' +
      '<input checked="" id="ix-a-1" name="ix-a" type="radio" /><label for="ix-a-1"><span>One</span></label>' +
      '<label><input type="checkbox" /><span>Two</span></label></div></div>';
    const out = sanitizeRichText(html);
    for (const part of ['id="ix-a"', 'id="ix-a-t"', 'aria-labelledby="ix-a-t"', 'role="radiogroup"', 'id="ix-a-1"', 'name="ix-a"', 'type="radio"', 'checked', 'for="ix-a-1"', 'type="checkbox"']) {
      expect(out).toContain(part);
    }
  });

  it('drops other inputs, foreign ids and event handlers', () => {
    const out = sanitizeRichText('<input type="password" name="p"><input name="q"><div id="contactModal">x</div><input type="radio" id="nav" onclick="x()">');
    expect(out).not.toMatch(/password|name="q"|contactModal|id="nav"|onclick/);
    expect(out).toContain('type="radio"');
  });
});
