// Shared email + WhatsApp checks for every lead form (booking modal EN/AR, /contact EN/AR).
// The server (api/submit-lead.ts) re-checks the final values, so this is about catching
// typos while the visitor can still fix them, not about trust.

export type Lang = 'en' | 'ar';

export const pageLang = (): Lang => (document.documentElement.lang?.startsWith('ar') ? 'ar' : 'en');

// Mobile-number rules per dial code (WhatsApp is always a mobile). `len` is the
// national number length without the trunk 0; `start` is the leading digit(s) of
// a mobile number where that's fixed. Unknown codes fall back to 6-14 digits.
type Rule = { len: [number, number]; start?: RegExp; example: string };
const RULES: Record<string, Rule> = {
  '+971': { len: [9, 9],   start: /^5/,     example: '50 123 4567' },
  '+966': { len: [9, 9],   start: /^5/,     example: '50 123 4567' },
  '+965': { len: [8, 8],   start: /^[569]/, example: '5012 3456' },
  '+974': { len: [8, 8],   start: /^[3567]/, example: '3312 3456' },
  '+973': { len: [8, 8],   start: /^[36]/,  example: '3600 1234' },
  '+968': { len: [8, 8],   start: /^[79]/,  example: '9212 3456' },
  '+20':  { len: [10, 10], start: /^1/,     example: '10 1234 5678' },
  '+962': { len: [9, 9],   start: /^7/,     example: '79 123 4567' },
  '+961': { len: [7, 8],                    example: '71 123 456' },
  '+91':  { len: [10, 10], start: /^[6-9]/, example: '98765 43210' },
  '+92':  { len: [10, 10], start: /^3/,     example: '301 2345678' },
  '+63':  { len: [10, 10], start: /^9/,     example: '917 123 4567' },
  '+44':  { len: [10, 10], start: /^7/,     example: '7400 123456' },
  '+1':   { len: [10, 10],                  example: '201 555 0123' },
  '+33':  { len: [9, 9],   start: /^[67]/,  example: '6 12 34 56 78' },
  '+49':  { len: [10, 11], start: /^1/,     example: '151 23456789' },
  '+86':  { len: [11, 11], start: /^1/,     example: '131 2345 6789' },
  '+7':   { len: [10, 10], start: /^9/,     example: '912 345 6789' },
};
const CODES = Object.keys(RULES).sort((a, b) => b.length - a.length);

export const phoneExample = (code: string) => RULES[code]?.example ?? '';

// Someone pasted or typed a full international number ("+966 50…", "00971 50…")
// into the local field: split it into a dial code we know and the rest.
export function splitInternational(raw: string): { code: string; rest: string } | null {
  const t = raw.trim();
  if (!/^(\+|00)/.test(t)) return null;
  const digits = t.replace(/^00/, '').replace(/\D/g, '');
  const code = CODES.find(c => digits.startsWith(c.slice(1)));
  return code ? { code, rest: digits.slice(code.length - 1) } : null;
}

// Numbers inside Arabic sentences get reordered by the bidi algorithm ("4567 123 50");
// an LTR isolate keeps them reading left to right.
const ltr = (t: string) => `⁦${t}⁩`;

export type PhoneResult ={ ok: true; e164: string } | { ok: false; error: string };

const PHONE_MSG = {
  en: {
    empty: 'Enter your WhatsApp number.',
    letters: 'Use digits only.',
    short: (ex: string) => `This number looks too short. Example: ${ex}`,
    long: (ex: string) => `This number looks too long. Example: ${ex}`,
    start: (ex: string) => `This doesn't look like a mobile number for this country. Example: ${ex}`,
    generic: 'Check the number and country code.',
  },
  ar: {
    empty: 'أدخل رقم الواتساب.',
    letters: 'استخدم الأرقام فقط.',
    short: (ex: string) => `الرقم يبدو قصيراً. مثال: ${ltr(ex)}`,
    long: (ex: string) => `الرقم يبدو طويلاً. مثال: ${ltr(ex)}`,
    start: (ex: string) => `لا يبدو هذا رقم جوال لهذا البلد. مثال: ${ltr(ex)}`,
    generic: 'تحقق من الرقم وكود البلد.',
  },
};

// Arabic-Indic and Persian digits (٠-٩ / ۰-۹) are common on Arabic keyboards.
export const toLatinDigits = (s: string) =>
  s.replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
   .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0));

export function checkPhone(code: string, raw: string, lang: Lang = 'en'): PhoneResult {
  const m = PHONE_MSG[lang];
  const input = toLatinDigits(raw).trim();
  if (!input) return { ok: false, error: m.empty };
  if (/[^\d\s\-().+]/.test(input)) return { ok: false, error: m.letters };

  const intl = splitInternational(input);
  if (intl) { code = intl.code; }
  let digits = intl ? intl.rest : input.replace(/\D/g, '');
  // "971 50 123 4567" typed without the +: drop the repeated country code.
  const cc = code.slice(1);
  const rule = RULES[code];
  if (!intl && rule && digits.startsWith(cc) && digits.length - cc.length >= rule.len[0]) digits = digits.slice(cc.length);
  digits = digits.replace(/^0+/, ''); // trunk prefix: 050 → 50

  if (!rule) {
    return digits.length >= 6 && digits.length <= 14 ? { ok: true, e164: code + digits } : { ok: false, error: m.generic };
  }
  if (digits.length < rule.len[0]) return { ok: false, error: m.short(rule.example) };
  if (digits.length > rule.len[1]) return { ok: false, error: m.long(rule.example) };
  if (rule.start && !rule.start.test(digits)) return { ok: false, error: m.start(rule.example) };
  return { ok: true, e164: code + digits };
}

// For fields with no country picker (the article sidebar form): accept "+<code>…", "00<code>…", or a
// local UAE number, since the site targets the UAE.
export function checkPhoneFree(raw: string, lang: Lang = 'en'): PhoneResult {
  const intl = splitInternational(toLatinDigits(raw));
  if (intl) return checkPhone(intl.code, intl.rest, lang);
  const t = toLatinDigits(raw).trim();
  if (/^(\+|00)/.test(t)) {
    const d = t.replace(/^00/, '').replace(/\D/g, '');
    return d.length >= 8 && d.length <= 15 ? { ok: true, e164: '+' + d } : { ok: false, error: PHONE_MSG[lang].generic };
  }
  return checkPhone('+971', raw, lang);
}

export const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i;

const DOMAIN_TYPOS: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.co': 'gmail.com',
  'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gnail.com': 'gmail.com', 'gmaill.com': 'gmail.com',
  'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'hotmail.con': 'hotmail.com',
  'yahooo.com': 'yahoo.com', 'yaho.com': 'yahoo.com', 'yahoo.con': 'yahoo.com',
  'outlok.com': 'outlook.com', 'outlook.co': 'outlook.com', 'outlook.con': 'outlook.com',
  'icloud.co': 'icloud.com', 'iclod.com': 'icloud.com',
};

export type EmailResult = { ok: boolean; error?: string; suggestion?: string };

export function checkEmail(raw: string, lang: Lang = 'en'): EmailResult {
  const v = raw.trim();
  const ar = lang === 'ar';
  if (!v) return { ok: false, error: ar ? 'أدخل بريدك الإلكتروني.' : 'Enter your email.' };
  if (!EMAIL_RE.test(v) || v.includes('..')) {
    return { ok: false, error: ar ? `تحقق من البريد الإلكتروني، مثال: ${ltr('name@company.ae')}` : 'Check your email. Example: name@company.ae' };
  }
  const [user, domain] = v.split('@');
  const fix = DOMAIN_TYPOS[domain.toLowerCase()];
  return fix ? { ok: true, suggestion: `${user}@${fix}` } : { ok: true };
}

// ── Inline error UI (shared look: .field-invalid + .field-error-msg in global.css) ──

// Ties a country-code <select> to its phone field: the example follows the country,
// letters never make it in, and a pasted "+966 50…" picks the country by itself.
export function wirePhoneField(select: HTMLSelectElement | null, phone: HTMLInputElement | null, recheck: () => void) {
  if (!phone) return;
  const syncHint = () => { if (select) phone.placeholder = phoneExample(select.value) || phone.placeholder; };
  syncHint();
  phone.addEventListener('input', () => {
    let v = toLatinDigits(phone.value);
    const intl = select ? splitInternational(v) : null;
    if (intl && select && [...select.options].some(o => o.value === intl.code)) {
      select.value = intl.code;
      syncHint();
      v = intl.rest;
    }
    // Digits plus the spacing people naturally type.
    const cleaned = v.replace(/[^\d\s\-()+]/g, '');
    if (cleaned !== phone.value) phone.value = cleaned;
    recheck();
  });
  select?.addEventListener('change', () => { syncHint(); recheck(); });
}

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

// `anchor` is where the message goes (after it); defaults to the field itself.
export function showFieldError(field: Field, message: string, anchor: Element = field) {
  field.classList.add('field-invalid');
  field.setAttribute('aria-invalid', 'true');
  const id = field.id + '-error';
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('p');
    el.id = id;
    el.className = 'field-error-msg';
    el.setAttribute('role', 'alert');
    anchor.insertAdjacentElement('afterend', el);
  }
  el.textContent = message;
  field.setAttribute('aria-describedby', id);
}

export function clearFieldError(field: Field) {
  field.classList.remove('field-invalid');
  field.removeAttribute('aria-invalid');
  field.removeAttribute('aria-describedby');
  document.getElementById(field.id + '-error')?.remove();
}

// Shows "Did you mean x@gmail.com?" under an email field; clicking it applies the fix.
export function showEmailSuggestion(field: HTMLInputElement, suggestion: string | undefined, lang: Lang = 'en') {
  const id = field.id + '-suggest';
  document.getElementById(id)?.remove();
  if (!suggestion) return;
  const p = document.createElement('p');
  p.id = id;
  p.className = 'field-hint-msg';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'field-hint-fix';
  btn.textContent = suggestion;
  btn.dir = 'ltr';
  btn.addEventListener('click', () => { field.value = suggestion; p.remove(); field.focus(); });
  p.append(lang === 'ar' ? 'هل تقصد ' : 'Did you mean ', btn, '?');
  field.insertAdjacentElement('afterend', p);
}
