/* Behavioral JS only — no DOM injection, no placeholder hydration */

// No runtime effect (both layouts already load this file via `import
// '../scripts/site'`, so Vite already treats it as a module) — this just
// makes it one as far as TypeScript is concerned too, which `declare global`
// below requires.
import {
  pageLang, checkEmail, checkPhone, wirePhoneField,
  showFieldError, clearFieldError, showEmailSuggestion,
} from './lead-validation';
import { COMPANY } from '../config/company';

function toggleServicesDropdown() {
  const btn = document.getElementById('services-btn');
  const menu = document.getElementById('services-menu');
  if (!btn || !menu) return;
  const isOpen = menu.classList.contains('open');
  menu.classList.toggle('open', !isOpen);
  btn.classList.toggle('open', !isOpen);
  btn.setAttribute('aria-expanded', String(!isOpen));
}

function toggleIndustriesDropdown() {
  const btn = document.getElementById('industries-btn');
  const menu = document.getElementById('industries-menu');
  if (!btn || !menu) return;
  const isOpen = menu.classList.contains('open');
  menu.classList.toggle('open', !isOpen);
  btn.classList.toggle('open', !isOpen);
  btn.setAttribute('aria-expanded', String(!isOpen));
}

document.addEventListener('click', function(e) {
  const sBtn = document.getElementById('services-btn');
  const sMenu = document.getElementById('services-menu');
  if (sBtn && sMenu && !sBtn.contains(e.target as Node) && !sMenu.contains(e.target as Node)) {
    sMenu.classList.remove('open');
    sBtn.classList.remove('open');
    sBtn.setAttribute('aria-expanded', 'false');
  }
  const iBtn = document.getElementById('industries-btn');
  const iMenu = document.getElementById('industries-menu');
  if (iBtn && iMenu && !iBtn.contains(e.target as Node) && !iMenu.contains(e.target as Node)) {
    iMenu.classList.remove('open');
    iBtn.classList.remove('open');
    iBtn.setAttribute('aria-expanded', 'false');
  }
});

// Escape closes whichever nav dropdown is open and returns focus to its toggle button.
document.addEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key !== 'Escape') return;
  const sBtn = document.getElementById('services-btn');
  const sMenu = document.getElementById('services-menu');
  if (sMenu?.classList.contains('open')) {
    sMenu.classList.remove('open');
    sBtn?.classList.remove('open');
    sBtn?.setAttribute('aria-expanded', 'false');
    sBtn?.focus();
    return;
  }
  const iBtn = document.getElementById('industries-btn');
  const iMenu = document.getElementById('industries-menu');
  if (iMenu?.classList.contains('open')) {
    iMenu.classList.remove('open');
    iBtn?.classList.remove('open');
    iBtn?.setAttribute('aria-expanded', 'false');
    iBtn?.focus();
  }
});

function toggleMenu() {
  const m = document.getElementById('mobile-menu');
  const btn = document.getElementById('hamburger');
  if (!m || !btn) return;
  const isOpen = m.classList.contains('open');
  m.classList.toggle('open', !isOpen);
  document.documentElement.classList.toggle('menu-open', !isOpen);
  btn.setAttribute('aria-expanded', String(!isOpen));
  document.getElementById('ham-icon')?.classList.toggle('hidden', !isOpen);
  document.getElementById('close-icon')?.classList.toggle('hidden', isOpen);
  // Collapse any expanded mobile submenus so the menu always reopens short.
  if (!isOpen) {
    m.querySelectorAll<HTMLElement>('.mobile-nav-sub.open').forEach(sub => sub.classList.remove('open'));
    m.querySelectorAll<HTMLElement>('.mobile-nav-toggle[aria-expanded="true"]').forEach(t => t.setAttribute('aria-expanded', 'false'));
  }
}

// Tapping the page behind the open mobile menu, or Escape, closes it. Captured, so
// the tap only closes the menu and doesn't also press whatever is underneath.
const mobileMenuOpen = () => !!document.getElementById('mobile-menu')?.classList.contains('open');
document.addEventListener('click', (e) => {
  if (!mobileMenuOpen() || (e.target as Element | null)?.closest?.('#navbar, #modal, #lnPopup, #cookie-consent')) return;
  e.preventDefault();
  e.stopPropagation();
  toggleMenu();
}, true);
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !mobileMenuOpen() || document.querySelector('#modal.open')) return;
  toggleMenu();
  document.getElementById('hamburger')?.focus();
});

// Mark the current page in the mobile menu, or its closest parent when the page itself
// isn't listed (an article marks Blog).
(function markCurrentPage() {
  const clean = (p: string) => p.replace(/\/+$/, '');
  const here = clean(location.pathname);
  let best: HTMLAnchorElement | null = null;
  document.querySelectorAll<HTMLAnchorElement>('#mobile-menu a[href]:not([lang])').forEach((a) => {
    const path = clean(a.pathname);
    if ((here === path || here.startsWith(path + '/')) && path.length > (best ? clean(best.pathname).length : 0)) best = a;
  });
  const link = best as HTMLAnchorElement | null;
  link?.setAttribute('aria-current', clean(link.pathname) === here ? 'page' : 'true');
})();

function toggleMobileSection(btn: HTMLElement) {
  const sub = btn.nextElementSibling as HTMLElement | null;
  if (!sub) return;
  const isOpen = sub.classList.contains('open');
  // Only one section open at a time so the menu stays short.
  if (!isOpen) {
    document.querySelectorAll<HTMLElement>('#mobile-menu .mobile-nav-sub.open').forEach(s => s.classList.remove('open'));
    document.querySelectorAll<HTMLElement>('#mobile-menu .mobile-nav-toggle[aria-expanded="true"]').forEach(t => t.setAttribute('aria-expanded', 'false'));
  }
  sub.classList.toggle('open', !isOpen);
  btn.setAttribute('aria-expanded', String(!isOpen));
}

let isArabic = false;
function toggleLang() {
  isArabic = !isArabic;
  document.body.classList.toggle('rtl', isArabic);
  document.documentElement.setAttribute('lang', isArabic ? 'ar' : 'en');
  document.documentElement.setAttribute('dir', isArabic ? 'rtl' : 'ltr');
}

// Capture UTM params into sessionStorage on page load
(function captureUTMs() {
  const params = new URLSearchParams(window.location.search);
  ['utm_source', 'utm_medium', 'utm_campaign'].forEach(k => {
    const v = params.get(k);
    if (v) sessionStorage.setItem(k, v);
  });
})();

// Calendly's widget.js boots every .calendly-inline-widget on the page as soon as
// it loads, and its booking app is ~2.8MB. The sitewide modal's widget is marked
// data-auto-load="false" and only fetched here when the modal first opens, so a
// page view no longer pays for a calendar nobody has asked to see.
let calendlyLoad: Promise<void> | null = null;

function loadCalendly(): Promise<void> {
  calendlyLoad ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://assets.calendly.com/assets/external/widget.js';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { calendlyLoad = null; reject(); };
    document.head.appendChild(s);
  });
  return calendlyLoad;
}

type CalendlyPrefill = { name?: string; email?: string; a1?: string; a2?: string; a3?: string; a4?: string };

// Boots (or re-boots) a data-auto-load="false" widget with the details the visitor
// already typed, so Calendly's own form opens filled in and booking is one click.
// Prefill goes on the URL (name/email/a1 are Calendly's documented params); the
// widget's `prefill` option didn't reach the iframe. Re-booting matters when
// someone goes Back and edits their details.
function initCalendly(el: HTMLElement | null, prefill: CalendlyPrefill = {}) {
  if (!el?.dataset.url) return;
  // Built by hand: URLSearchParams writes spaces as "+", which Calendly re-encodes and
  // then shows literally ("Ahmed+Al+Mansouri").
  const base = el.dataset.url.replace(/&(name|email|a\d)=[^&]*/g, '');
  const extra = Object.entries(prefill).filter(([, v]) => v).map(([k, v]) => `&${k}=${encodeURIComponent(v!)}`).join('');
  const url = base + (base.includes('?') ? '' : '?') + extra;
  // A blocked or very slow Calendly used to leave this space blank. If it does arrive
  // after the message is up, the calendar replaces the message.
  const fail = () => showCalendlyFallback(el, prefill);
  const timer = window.setTimeout(fail, 12000);
  loadCalendly().then(() => {
    clearTimeout(timer);
    const cal = (window as unknown as { Calendly?: { initInlineWidget(o: { url: string; parentElement: HTMLElement }): void } }).Calendly;
    if (!cal) { fail(); return; }
    el.classList.remove('calendly-failed');
    el.innerHTML = '';
    el.dataset.processed = 'true';
    cal.initInlineWidget({ url, parentElement: el });
  }).catch(() => { clearTimeout(timer); fail(); });
}

const CALENDLY_FALLBACK = {
  en: {
    title: 'The calendar did not load',
    text: 'Try again, or send us a WhatsApp message and we will book the call for you.',
    retry: 'Try again', wa: 'Message us on WhatsApp', msg: "Hi Lenoo AI, I'd like to book a free consultation.",
  },
  ar: {
    title: 'لم يتم تحميل التقويم',
    text: 'حاول مرة أخرى، أو راسلنا على واتساب وسنحجز لك المكالمة.',
    retry: 'حاول مرة أخرى', wa: 'راسلنا على واتساب', msg: 'مرحباً Lenoo AI، أريد حجز استشارة مجانية.',
  },
};

const LEAD_UNSAVED = {
  en: {
    title: 'We could not save your details',
    text: 'Try again, or send us a WhatsApp message.',
    retry: 'Try again', wa: 'WhatsApp', saved: 'Your details are saved. Pick a time below.',
    msg: (name: string, company: string) => `Hi Lenoo AI, I'm ${name} from ${company}. I'd like to book a free consultation.`,
  },
  ar: {
    title: 'لم نتمكن من حفظ بياناتكم',
    text: 'أعيدوا المحاولة، أو راسلونا على واتساب.',
    retry: 'إعادة المحاولة', wa: 'واتساب', saved: 'تم حفظ بياناتكم. اختاروا موعداً بالأسفل.',
    msg: (name: string, company: string) => `مرحباً Lenoo AI، أنا ${name} من ${company}. أريد حجز استشارة مجانية.`,
  },
};

// Runs `save` (resolves true once the server has stored the lead). If it fails, a notice
// above the calendar says so and offers a retry and WhatsApp; the calendar stays usable.
// Shared by the modal and both /contact pages.
let leadSaveRun = 0;
async function saveLeadOrWarn(widget: HTMLElement | null, save: () => Promise<boolean>, who: { name: string; company: string }) {
  const run = ++leadSaveRun;
  widget?.parentElement?.querySelector('.lead-unsaved')?.remove();
  if (await save() || !widget || run !== leadSaveRun) return;

  const t = LEAD_UNSAVED[pageLang()];
  const p = (text: string, cls = '') => {
    const n = document.createElement('p');
    n.className = cls;
    n.textContent = text;
    return n;
  };
  const box = document.createElement('div');
  box.className = 'lead-unsaved';
  box.setAttribute('role', 'alert');
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'btn-primary';
  retry.textContent = t.retry;
  retry.addEventListener('click', async () => {
    retry.disabled = true;
    if (await save()) {
      box.classList.add('is-saved');
      box.replaceChildren(p(t.saved, 'lead-unsaved-title'));
    } else {
      retry.disabled = false;
    }
  });
  const wa = document.createElement('a');
  wa.href = `https://wa.me/${COMPANY.whatsapp}?text=${encodeURIComponent(t.msg(who.name, who.company))}`;
  wa.target = '_blank';
  wa.rel = 'noopener';
  wa.textContent = t.wa;
  const actions = document.createElement('div');
  actions.className = 'lead-unsaved-actions';
  actions.append(retry, wa);
  box.append(p(t.title, 'lead-unsaved-title'), p(t.text), actions);
  widget.insertAdjacentElement('beforebegin', box);
}

function showCalendlyFallback(el: HTMLElement, prefill: CalendlyPrefill) {
  const t = CALENDLY_FALLBACK[pageLang()];
  const add = (tag: string, cls: string, text: string) => {
    const n = document.createElement(tag);
    n.className = cls;
    n.textContent = text;
    return n;
  };
  const box = add('div', 'calendly-fallback', '');
  box.setAttribute('role', 'alert');
  const retry = add('button', 'btn-primary', t.retry) as HTMLButtonElement;
  retry.type = 'button';
  retry.addEventListener('click', () => {
    retry.disabled = true;
    initCalendly(el, prefill);
  });
  const wa = add('a', 'calendly-fallback-wa', t.wa) as HTMLAnchorElement;
  wa.href = `https://wa.me/${COMPANY.whatsapp}?text=${encodeURIComponent(t.msg)}`;
  wa.target = '_blank';
  wa.rel = 'noopener';
  box.append(add('p', 'calendly-fallback-title', t.title), add('p', 'calendly-fallback-text', t.text), retry, wa);
  el.classList.add('calendly-failed');
  el.replaceChildren(box);
}

// Lead tracking: GA4 events for every contact action, and UTM tags on the
// Calendly widgets so Calendly's booking email says which site/page it came from.
// Must run before loadCalendly() below, which boots the widgets from data-url.
// Events that are an actual lead (not just a click), mirrored to the Meta pixel
// as its standard Lead event so ad campaigns can optimise on them.
const META_LEAD_EVENTS = new Set(['lead_form_submit', 'generate_lead']);

function trackLead(name: string, params: Record<string, string> = {}) {
  window.gtag?.('event', name, { page_path: location.pathname, ...params });
  if (META_LEAD_EVENTS.has(name)) window.fbq?.('track', 'Lead', { content_name: params.form ?? params.method ?? name });
}

document.querySelectorAll<HTMLElement>('.calendly-inline-widget[data-url]').forEach(el => {
  const url = new URL(el.dataset.url!);
  url.searchParams.set('utm_source', 'lenooai.com');
  url.searchParams.set('utm_medium', 'website');
  url.searchParams.set('utm_campaign', location.pathname);
  // The site has its own cookie banner; Calendly's second one ate a third of the widget.
  url.searchParams.set('hide_gdpr_banner', '1');
  // In the popup, our header already says what the call is, so drop Calendly's
  // host/event panel and give the calendar the room.
  if (el.closest('#modal')) {
    url.searchParams.set('hide_event_type_details', '1');
    url.searchParams.set('hide_landing_page_details', '1');
  }
  el.dataset.url = url.toString();
});

document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a) return;
  if (a.href.startsWith('mailto:')) trackLead('email_click');
  else if (a.href.startsWith('tel:')) trackLead('phone_click');
  else if (/wa\.me|whatsapp\.com/.test(a.href)) trackLead('whatsapp_click');
  else if (/calendly\.com/.test(a.href)) trackLead('calendly_open');
});

window.addEventListener('message', (e: MessageEvent) => {
  if (!(e.origin ?? '').includes('calendly.com')) return;
  if ((e.data as { event?: string })?.event !== 'calendly.event_scheduled') return;
  trackLead('generate_lead', { method: 'calendly' });
});

(window as unknown as { trackLead: typeof trackLead }).trackLead = trackLead;

// Pages with their own calendar (/contact) fetch widget.js up front so it's ready by
// the scheduling step; the widget itself boots later via initCalendly() with prefill.
if (document.querySelector('.calendly-inline-widget:not(#modal *)')) loadCalendly().catch(() => {});

// Element that had focus before the modal opened — restored on close so keyboard
// users land back where they were instead of at the top of the page.
let modalTriggerEl: HTMLElement | null = null;

function getModalFocusable(): HTMLElement[] {
  const box = document.querySelector('#modal .modal-box');
  if (!box) return [];
  return Array.from(
    box.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter(elFocusable => elFocusable.offsetParent !== null);
}

function openModal(el?: HTMLElement | Event) {
  const modal = document.getElementById('modal');
  if (!modal) return;
  // Resolve source from data-source attribute or calling element
  let source = 'unknown';
  if (el instanceof HTMLElement) {
    source = el.dataset.source ?? el.closest('[data-source]')?.getAttribute('data-source') ?? 'unknown';
  }
  const sourceField = document.getElementById('modal-source-field') as HTMLInputElement | null;
  if (sourceField) sourceField.value = source;
  modalTriggerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  // Fetch widget.js while they fill in step 1; the widget itself boots on Continue, with prefill.
  loadCalendly().catch(() => {});
  // Move keyboard focus into the dialog — aria-modal="true" only holds up if focus
  // actually goes there instead of staying on the trigger behind the overlay.
  getModalFocusable()[0]?.focus();
}

function closeModal() {
  const modal = document.getElementById('modal');
  if (!modal) return;
  modal.classList.remove('open');
  document.body.style.overflow = '';
  // Undo the success-screen swap from the Calendly listener so reopening starts clean on step 1.
  modal.querySelector('#step-success')?.classList.add('hidden');
  const ind = modal.querySelector('#step-indicator') as HTMLElement | null;
  if (ind) ind.style.display = '';
  goToStep(1);
  modalTriggerEl?.focus();
  modalTriggerEl = null;
}

function handleOverlayClick(e: MouseEvent) {
  if (e.target === document.getElementById('modal')) closeModal();
}

document.addEventListener('keydown', (e: KeyboardEvent) => {
  const modal = document.getElementById('modal');
  if (!modal || !modal.classList.contains('open')) return;
  if (e.key === 'Escape') { closeModal(); return; }
  // Step 1 isn't a real <form>, so Enter does nothing by default.
  if (e.key === 'Enter' && (e.target as HTMLElement).closest?.('#modal #step-1 input')) {
    e.preventDefault();
    continueToSchedule();
    return;
  }
  // Trap Tab focus inside the open modal so keyboard users can't tab into the page behind it.
  if (e.key === 'Tab') {
    const focusable = getModalFocusable();
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
});

// The modal's step divs aren't a real <form>, so nothing validates on its own.
// Each field gets a friendly inline message (EN or AR, from the page's lang)
// instead of the browser's tooltip, and the phone is normalised to +<code><digits>.
const REQUIRED_MSG = {
  en: { 'full-name': 'Enter your name.', company: 'Enter your company name.' },
  ar: { 'full-name': 'أدخل اسمك.', company: 'أدخل اسم شركتك.' },
} as const;

const modalField = (id: string) => document.querySelector<HTMLInputElement>('#modal #' + id);

function phoneAnchor(input: HTMLInputElement) { return input.parentElement ?? input; }

function validateModalField(id: string): boolean {
  const lang = pageLang();
  const field = modalField(id);
  if (!field) return true;
  if (id === 'email') {
    const r = checkEmail(field.value, lang);
    if (!r.ok) { showFieldError(field, r.error!); showEmailSuggestion(field, undefined); return false; }
    clearFieldError(field);
    showEmailSuggestion(field, r.suggestion, lang);
    return true;
  }
  if (id === 'whatsapp') {
    const code = document.querySelector<HTMLSelectElement>('#modal #country-code')?.value ?? '+971';
    const r = checkPhone(code, field.value, lang);
    if (!r.ok) { showFieldError(field, r.error, phoneAnchor(field)); return false; }
    clearFieldError(field);
    return true;
  }
  if (id in REQUIRED_MSG.en) {
    if (!field.value.trim()) { showFieldError(field, REQUIRED_MSG[lang][id as 'company']); return false; }
    clearFieldError(field);
  }
  return true;
}

function validateStep(n: number): boolean {
  if (n !== 1) return true;
  let first: HTMLInputElement | null = null;
  for (const id of ['full-name', 'email', 'company', 'whatsapp']) {
    if (!validateModalField(id) && !first) first = modalField(id);
  }
  first?.focus();
  return !first;
}

// Live behaviour on step 1: check a field when the visitor leaves it, re-check as they
// fix it, keep the phone digits-only, and pick the country when a full +code is pasted.
(function wireModalFields() {
  const modal = document.getElementById('modal');
  if (!modal) return;
  const select = modal.querySelector<HTMLSelectElement>('#country-code');
  const phone = modal.querySelector<HTMLInputElement>('#whatsapp');
  wirePhoneField(select, phone, () => { if (phone?.classList.contains('field-invalid')) validateModalField('whatsapp'); });

  modal.querySelectorAll<HTMLInputElement>('#step-1 input:not([type=hidden])').forEach(input => {
    input.addEventListener('blur', () => { if (input.value.trim()) validateModalField(input.id); });
    input.addEventListener('input', () => {
      if (input.classList.contains('field-invalid')) validateModalField(input.id);
    });
  });
})();

let currentStep = 1;
function goToStep(n: number) {
  if (n > currentStep && !validateStep(currentStep)) return;
  document.querySelector('#modal #step-' + currentStep)?.classList.add('hidden');
  [1, 2].forEach(i => {
    const dot = document.getElementById('dot-' + i);
    if (!dot) return;
    dot.classList.remove('active', 'done', 'inactive');
    if (i < n) dot.classList.add('done');
    else if (i === n) dot.classList.add('active');
    else dot.classList.add('inactive');
  });
  document.getElementById('line-1')?.classList.toggle('done', 1 < n);
  currentStep = n;
  document.querySelector('#modal #step-' + n)?.classList.remove('hidden');
  document.querySelector('#modal .modal-box')?.classList.toggle('modal-box--wide', n === 2);
}

// Calendly custom-question answers, by position in the 30min event's question list:
// a1 Company Name, a2 Company Website, a3 Request Details (text), a4 WhatsApp
// (a "Phone Number" type question). Reorder the questions in Calendly and these shift.
// The phone goes in as +<code><digits> so Calendly stores a real number, not text.
function calendlyAnswers(company: string, details: string, phone: string): CalendlyPrefill {
  return { a1: company, a3: details, a4: phone };
}

// Saves the contact data from step 1 and shows the calendar in step 2 straight away.
// The lead write runs in the background (keepalive survives the page closing) so a
// slow or failed CRM call never makes the visitor wait for the calendar.
function continueToSchedule() {
  if (!validateStep(1)) return;

  const val = (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.value?.trim() ?? '';
  const countryCode = (document.getElementById('country-code') as HTMLSelectElement)?.value ?? '+971';
  const phone = checkPhone(countryCode, val('whatsapp'));
  if (!phone.ok) return; // validateStep already showed why
  const payload = {
    full_name:      val('full-name'),
    company_name:   val('company'),
    work_email:     val('email'),
    whatsapp:       phone.e164,
    main_challenge: (document.getElementById('project-details') as HTMLTextAreaElement | null)?.value?.trim() ?? '',
    source:         'modal',
    page_source:    val('modal-source-field') || 'unknown',
    utm_source:     sessionStorage.getItem('utm_source') ?? '',
    utm_medium:     sessionStorage.getItem('utm_medium') ?? '',
    utm_campaign:   sessionStorage.getItem('utm_campaign') ?? '',
    website:        (document.getElementById('modal-honeypot') as HTMLInputElement)?.value ?? '',
  };

  // Only count the GA/ads conversion once the server has stored the lead: a
  // 403/429/500 used to be tracked as a conversion while the lead itself was
  // lost. One retry covers a brief 5xx blip; a 4xx isn't retried.
  const sendLead = () => fetch('/api/submit-lead', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  });
  const onSaved = () => {
    trackLead('lead_form_submit', { form: 'modal', page_source: payload.page_source });
    // First-party tracker (src/tracking/ln-track.js) records the lead with the
    // visit; the button that opened the modal (data-source) names it. Only sent
    // after a successful save, like lead_form_submit.
    document.dispatchEvent(new CustomEvent('ln:lead', { detail: {
      form: payload.page_source && payload.page_source !== 'unknown' ? payload.page_source : 'modal',
      data: { name: payload.full_name, company: payload.company_name, email: payload.work_email, phone: payload.whatsapp },
    } }));
  };
  const save = async () => {
    try {
      let res = await sendLead();
      if (res.status >= 500) {
        await new Promise((r) => setTimeout(r, 2000));
        res = await sendLead();
      }
      if (!res.ok) throw new Error(`submit-lead ${res.status}`);
    } catch (err) {
      console.error('Lead was not saved', err);
      return false;
    }
    onSaved();
    return true;
  };
  const widget = document.querySelector<HTMLElement>('#modal .calendly-inline-widget');
  saveLeadOrWarn(widget, save, { name: payload.full_name, company: payload.company_name });
  const summary = document.getElementById('modal-summary-text');
  // Each part isolated (<bdi>) so an Arabic name next to an email and +number
  // keeps a sane order on the RTL site.
  summary?.replaceChildren(...[payload.full_name, payload.work_email, payload.whatsapp].flatMap((t, i) => {
    const b = document.createElement('bdi');
    b.textContent = t;
    return i ? [' · ', b] : [b];
  }));
  goToStep(2);
  initCalendly(widget, {
    name: payload.full_name,
    email: payload.work_email,
    ...calendlyAnswers(payload.company_name, payload.main_challenge, payload.whatsapp),
  });
}

// Calendly posts this message to the parent window once a slot is actually booked.
// Scoped to the sitewide modal only — the /contact page's own embedded widget listens
// for the same event independently, guarding on whether the modal is open so the two
// success screens (which share DOM ids on that page) don't both fire at once.
window.addEventListener('message', (e: MessageEvent) => {
  if (!e.origin.includes('calendly.com')) return;
  if ((e.data as { event?: string })?.event !== 'calendly.event_scheduled') return;
  const modal = document.getElementById('modal');
  if (!modal?.classList.contains('open')) return;
  modal.querySelector('#step-2')?.classList.add('hidden');
  modal.querySelector('#step-success')?.classList.remove('hidden');
  const ind = modal.querySelector('#step-indicator') as HTMLElement | null;
  if (ind) ind.style.display = 'none';
});

window.addEventListener('scroll', () => {
  document.getElementById('navbar')?.classList.toggle('scrolled', window.scrollY > 20);
});

if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('[data-aos]').forEach(el => el.removeAttribute('data-aos'));
}

// Progressive-enhancement scroll reveal: tags common content blocks with
// .js-reveal (CSS-only fade/rise) and flips .is-visible as they enter view.
// No-op under prefers-reduced-motion; never hides content if JS fails
// because the reveal class is only ever added here, not in markup.
(function initScrollReveal() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia('(max-width: 767px)').matches) return; // phones: show content immediately
  if (!('IntersectionObserver' in window)) return;

  const selectors = [
    '.section-header', '.service-card', '.pain-card', '.industry-card',
    '.process-step', '.testimonial-card', '.faq-item', '.compare-wrap',
    '.cta-band', '.card', '.surface-card'
  ];
  const targets = document.querySelectorAll<HTMLElement>(selectors.join(','));
  if (!targets.length) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (!entry.isIntersecting) return;
      const el = entry.target as HTMLElement;
      el.style.transitionDelay = `${Math.min(i % 3, 2) * 80}ms`;
      requestAnimationFrame(() => el.classList.add('is-visible'));
      io.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  targets.forEach((el) => { el.classList.add('js-reveal'); io.observe(el); });
})();

function toggleFaq(btn: HTMLElement) {
  const body = btn.nextElementSibling as HTMLElement | null;
  const icon = btn.querySelector('.faq-icon');
  if (!body) return;
  const open = body.classList.toggle('open');
  icon?.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', String(open));
}

/* Expose to inline onclick handlers */
declare global {
  interface Window {
    toggleServicesDropdown: typeof toggleServicesDropdown;
    toggleIndustriesDropdown: typeof toggleIndustriesDropdown;
    toggleMenu: typeof toggleMenu;
    toggleMobileSection: typeof toggleMobileSection;
    toggleLang: typeof toggleLang;
    openModal: typeof openModal;
    closeModal: typeof closeModal;
    handleOverlayClick: typeof handleOverlayClick;
    goToStep: typeof goToStep;
    continueToSchedule: typeof continueToSchedule;
    initCalendly: typeof initCalendly;
    saveLeadOrWarn: typeof saveLeadOrWarn;
    calendlyAnswers: typeof calendlyAnswers;
    toggleFaq: typeof toggleFaq;
  }
}

// ── Long card grids start folded, with a "Show more" button ──
// Phones: any grid of 5+ cards on a page shows the first three. Grids marked
// data-fold (the Abu Dhabi hub) fold at every width. Everything stays in the
// HTML, so search engines and in-page links still reach the hidden cards.
const FOLD_GRIDS = '.apps-grid, .builds-grid, .bento-grid-4, .bento-grid-3, .bento-grid-2, .fold-list, .industry-groups';
function foldGrids() {
  const arabic = document.documentElement.lang.startsWith('ar');
  const add = (grid: HTMLElement, always: boolean) => {
    const total = grid.children.length;
    if (total < 5 || grid.classList.contains('is-folded') || grid.closest('[hidden]')) return;
    // A link to a card (or something inside one) must land on it, not on a gap.
    if (location.hash.length > 1 && grid.querySelector(`#${CSS.escape(decodeURIComponent(location.hash.slice(1)))}`)) return;
    grid.classList.add('is-folded');
    if (always) grid.classList.add('is-folded-always');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fold-btn' + (always ? ' fold-btn-always' : '');
    const n = (total - 3).toLocaleString(arabic ? 'ar-AE' : 'en-AE');
    btn.textContent = grid.dataset.foldAll ?? (arabic ? `عرض المزيد (${n})` : `Show ${n} more`);
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', () => {
      const firstNew = grid.children[3] as HTMLElement;
      grid.classList.remove('is-folded', 'is-folded-always');
      btn.remove();
      firstNew.tabIndex = -1;
      firstNew.focus({ preventScroll: true });
    });
    grid.insertAdjacentElement('afterend', btn);
  };
  document.querySelectorAll<HTMLElement>('[data-fold]').forEach((g) => add(g, true));
  document.querySelectorAll<HTMLElement>(FOLD_GRIDS).forEach((g) => add(g, false));
  // Source lists at the end of long guides.
  document.querySelectorAll<HTMLElement>('main h2').forEach((h) => {
    if (!/^(References|Sources|المراجع|المصادر)$/.test(h.textContent?.trim() ?? '')) return;
    const list = h.nextElementSibling;
    if (list instanceof HTMLElement && /^(OL|UL)$/.test(list.tagName)) add(list, false);
  });
}
foldGrids();

Object.assign(window, {
  toggleServicesDropdown,
  toggleIndustriesDropdown,
  toggleMenu,
  toggleMobileSection,
  toggleLang,
  openModal,
  closeModal,
  handleOverlayClick,
  goToStep,
  continueToSchedule,
  initCalendly,
  saveLeadOrWarn,
  calendlyAnswers,
  toggleFaq,
});
