/* Lenoo AI — سياق الصفحة لأحداث GA4 + الأحداث الناقصة (قاعدة 27، 2026-12-14).
   الموقع بيبعت لوحده (gtag بعد موافقة الكوكيز): whatsapp_click و phone_click و email_click و generate_lead (method=calendly) و lead_form_submit (بعد حفظ الفورم) — اتأكد بحقن 2026-12-14.
   التاج ده: (1) gtag('set') = entity_name + page_type + page_lang على كل الأحداث اللي بعده
   (2) قبل أي ضغطة تواصل/حجز: gtag('set', {button_source}) — مستمع على window في الـ capture علشان يسبق مستمعات الموقع
   (3) حدث مش موجود في الموقع بس: book_click (زراير الحجز اللي بتفتح Calendly).
   مفيش config ولا page_view ولا تكرار لأحداث الموقع. ES5، مبيلمسش كود الموقع. */
(function () {
  try {
    if (window.__lnGa4) return;
    window.__lnGa4 = true;
    var g = function () { if (typeof window.gtag === 'function') window.gtag.apply(window, arguments); };
    var path = (location.pathname || '/').replace(/\/+$/, '') || '/';
    var lang = /^\/ar(\/|$)/.test(path) ? 'ar' : 'en';
    var p = path.replace(/^\/ar(?=\/|$)/, '') || '/';
    var type = p === '/' ? 'home'
      : /^\/services(\/|$)/.test(p) ? (p === '/services' ? 'services_hub' : 'service')
      : /^\/industries(\/|$)/.test(p) ? (p === '/industries' ? 'industries_hub' : 'industry')
      : /^\/abu-dhabi(\/|$)/.test(p) ? 'abu_dhabi'
      : /^\/blog(\/|$)/.test(p) ? (p === '/blog' ? 'blog_hub' : 'blog')
      : /^\/contact(\/|$)/.test(p) ? 'contact'
      : /^\/about(\/|$)/.test(p) ? 'about'
      : /^\/pricing(\/|$)/.test(p) ? 'pricing'
      : /^\/careers(\/|$)/.test(p) ? 'careers'
      : 'other';
    var h = document.querySelector('h1');
    var entity = h ? (h.textContent || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '').slice(0, 100) : '';
    window.__lnPageType = type;
    window.__lnEntity = entity;
    window.__lnLang = lang;
    g('set', { entity_name: entity, page_type: type, page_lang: lang });

    var closest = function (el, sel) {
      while (el && el.nodeType === 1) {
        var m = el.matches || el.webkitMatchesSelector || el.msMatchesSelector;
        if (m && m.call(el, sel)) return el;
        el = el.parentNode;
      }
      return null;
    };
    var source = function (el) {
      var d = closest(el, '[data-source]');
      if (d) return (d.getAttribute('data-source') || '').slice(0, 30);
      return closest(el, '#whatsapp-float') ? 'float'
        : closest(el, '#modal') ? 'modal'
        : closest(el, 'nav,header,#mobile-menu') ? 'nav'
        : closest(el, 'footer') ? 'footer'
        : closest(el, '#article-body') ? 'blog_body'
        : closest(el, '.cta-band') ? 'cta_band'
        : closest(el, '.hero,[class*="page-hero"],[class*="-hero"]') ? 'hero'
        : 'inline';
    };
    var text = function (el) {
      return ((el.textContent || el.getAttribute('aria-label') || '') + '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '').slice(0, 60);
    };
    var lastKey = '', lastAt = 0;
    var once = function (key) {
      var now = new Date().getTime();
      if (key === lastKey && now - lastAt < 1500) return false;
      lastKey = key; lastAt = now; return true;
    };
    var BOOK = /(book|strategy call|consultation|pick a time|schedule|احجز|استشارة|موعد)/i;

    window.addEventListener('click', function (ev) {
      try {
        var t = ev.target;
        var a = closest(t, 'a[href]');
        var href = a ? (a.getAttribute('href') || '') : '';
        var contact = /wa\.me\/|api\.whatsapp\.com|whatsapp\.com\/send|^tel:|^mailto:/i.test(href);
        var b = contact ? a : (/calendly\.com/i.test(href) ? a : closest(t, 'button,a,[role=button]'));
        if (!b) return;
        var isBook = !contact && (/calendly\.com/i.test(href) || BOOK.test(text(b)));
        if (!contact && !isBook) return;
        var src = source(b);
        g('set', { button_source: src });
        if (isBook) {
          if (once('book' + text(b))) g('event', 'book_click', { method: /calendly\.com/i.test(href) ? 'calendly' : 'button', button_source: src, link_text: text(b) });
        }
      } catch (e) {}
    }, true);
  } catch (err) {}
})();
