(function() {
  var consent = localStorage.getItem('cookie_consent');
  var narrow = window.matchMedia ? window.matchMedia('(max-width: 640px)') : null;
  if (narrow) {
    var onNarrow = function() { fitCard(document.getElementById('cookie-consent')); };
    if (narrow.addEventListener) narrow.addEventListener('change', onNarrow);
    else if (narrow.addListener) narrow.addListener(onNarrow);
  }

  var ar = (document.documentElement.lang || '').indexOf('ar') === 0;
  var T = ar ? {
    dialog: 'تفضيلات ملفات تعريف الارتباط', title: 'ملفات تعريف الارتباط',
    body: 'نستخدم ملفات تعريف الارتباط لتحليل الزيارات وتحسين تجربتك.',
    policy: 'سياسة الخصوصية', policyHref: '/ar/privacy',
    accept: 'قبول الكل', customize: 'تخصيص', decline: 'رفض الكل',
    manage: 'إدارة ملفات الارتباط', back: 'رجوع →', save: 'حفظ التفضيلات', on: 'مفعّل دائماً',
    rows: { Essential: ['أساسية', 'ضرورية لعمل الموقع.'], Analytics: ['التحليلات', 'تساعدنا على فهم كيفية استخدام الموقع.'], Marketing: ['التسويق', 'لعرض إعلانات ومحتوى يناسبك.'] }
  } : {
    dialog: 'Cookie preferences', title: 'Cookie Preferences',
    body: 'We use cookies to analyse traffic &amp; improve your experience.',
    policy: 'Privacy Policy', policyHref: '/privacy',
    accept: 'Accept All', customize: 'Customize', decline: 'Decline All',
    manage: 'Manage Cookies', back: '&#8592; Back', save: 'Save Preferences', on: 'Always on',
    rows: { Essential: ['Essential', 'Required for the site to function.'], Analytics: ['Analytics', 'Help us understand how visitors use the site.'], Marketing: ['Marketing', 'Used to show relevant ads and content.'] }
  };

  window.hasCookieConsent = function() { return localStorage.getItem('cookie_consent') === 'accepted' || localStorage.getItem('cookie_consent') === 'customized'; };
  window.getCookiePrefs = function() {
    try { return JSON.parse(localStorage.getItem('cookie_prefs') || '{}'); } catch(e) { return {}; }
  };

  window.openCookieSettings = function() {
    var existing = document.getElementById('cookie-consent');
    if (existing) { existing.remove(); }
    buildCard();
    var c = document.getElementById('cookie-consent');
    requestAnimationFrame(function() {
      c.style.opacity = '1';
      c.style.transform = 'translateY(0)';
    });
  };

  if (consent === 'accepted' || consent === 'declined' || consent === 'customized') return;

  /* ── Card ── */
  function buildCard() {
    var card = document.createElement('div');
    card.id = 'cookie-consent';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', T.dialog);
    card.style.cssText = [
      'position:fixed;bottom:24px;left:24px;width:340px;max-width:calc(100vw - 48px)',
      'background:#00253b',
      'border:1px solid rgba(0,227,253,0.25);border-radius:16px;padding:22px 22px 20px',
      'z-index:9999;box-shadow:0 24px 64px rgba(0,0,0,0.45)',
      'color:#e2e8f0;font-family:inherit',
      'transform:translateY(20px);opacity:0;transition:opacity .3s ease,transform .3s ease'
    ].join(';');

    card.innerHTML = cardHtml();

    document.body.appendChild(card);
    fitCard(card);
    bindButtons();
  }

  /* On phones the card used to span the screen and cover the WhatsApp float
     (WhatsAppButton.astro: 50px wide, 16px from the right in EN and from
     the left in AR) before the visitor had chosen. Keep it beside it. */
  function fitCard(card) {
    if (!card) return;
    if (narrow && narrow.matches) {
      card.style.left = ar ? '78px' : '12px';
      card.style.right = ar ? '12px' : '78px';
      card.style.bottom = '16px';
      card.style.width = 'auto';
      card.style.maxWidth = 'none';
      card.style.padding = '12px';
    } else {
      card.style.left = '24px';
      card.style.right = 'auto';
      card.style.bottom = '24px';
      card.style.width = '340px';
      card.style.maxWidth = 'calc(100vw - 48px)';
      card.style.padding = '22px 22px 20px';
    }
  }

  function getCard() { return document.getElementById('cookie-consent'); }

  function showCard() {
    if (getCard() || localStorage.getItem('cookie_consent')) return;
    buildCard();
    requestAnimationFrame(function() {
      var c = getCard();
      if (!c) return;
      c.style.opacity = '1';
      c.style.transform = 'translateY(0)';
    });
  }
  /* On phones the card sat on top of the first screen's main button, so there
     it waits for the first scroll, or 8 seconds. Keep the time limit: our own
     tracker (src/tracking/ln-track.js) runs until the visitor declines, so
     everyone has to be offered the choice, including people who don't scroll. */
  if (narrow && narrow.matches && window.scrollY < 200 && document.documentElement.scrollHeight > window.innerHeight + 400) {
    var onScroll = function() { if (window.scrollY >= 200) reveal(); };
    var reveal = function() {
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      showCard();
    };
    var timer = setTimeout(reveal, 8000);
    window.addEventListener('scroll', onScroll, { passive: true });
  } else {
    showCard();
  }

  /* ── Customize panel (inline, replaces card content) ── */
  function showCustomize() {
    var card = getCard();
    var prefs = window.getCookiePrefs();
    // Off until the visitor turns them on. Someone who pressed Accept All sees them on.
    var all = localStorage.getItem('cookie_consent') === 'accepted';
    var analyticsOn = all || prefs.analytics === true;
    var marketingOn = all || prefs.marketing === true;

    card.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">' +
        '<span style="font-size:0.9375rem;font-weight:700;color:#fff;">' + T.manage + '</span>' +
        '<button id="cookie-back" style="background:none;border:none;color:rgba(255,255,255,0.75);cursor:pointer;font-family:inherit;font-size:0.875rem;padding:8px 6px;line-height:1;">' + T.back + '</button>' +
      '</div>' +
      buildRow('Essential', false, true) +
      buildRow('Analytics', true, analyticsOn) +
      buildRow('Marketing', true, marketingOn) +
      '<button id="save-cookie-prefs" style="width:100%;margin-top:18px;background:linear-gradient(135deg,#00e3fd 0%,#00aacc 100%);color:#00253b;border:none;border-radius:8px;padding:10px 0;font-weight:700;cursor:pointer;font-size:0.875rem;">' + T.save + '</button>';

    /* wire up toggles */
    ['Analytics','Marketing'].forEach(function(name) {
      var lbl = getCard().querySelector('[data-toggle="' + name + '"]');
      if (!lbl) return;
      var cb = lbl.querySelector('input');
      var track = lbl.querySelector('.ck-track');
      var thumb = lbl.querySelector('.ck-thumb');
      function sync() {
        track.style.background = cb.checked ? '#00e3fd' : 'rgba(255,255,255,0.12)';
        thumb.style.transform  = cb.checked ? 'translateX(16px)' : 'none';
      }
      cb.addEventListener('change', sync);
      cb.addEventListener('focus', function() { if (cb.matches(':focus-visible')) track.style.outline = '2px solid #fff'; });
      cb.addEventListener('blur', function() { track.style.outline = ''; });
      sync();
    });

    document.getElementById('cookie-back').onclick = function() { rebuildCard(); };
    document.getElementById('save-cookie-prefs').onclick = function() {
      var aCb = getCard().querySelector('[data-toggle="Analytics"] input');
      var mCb = getCard().querySelector('[data-toggle="Marketing"] input');
      localStorage.setItem('cookie_prefs', JSON.stringify({
        analytics: aCb ? aCb.checked : false,
        marketing: mCb ? mCb.checked : false
      }));
      dismiss('customized');
    };
  }

  function buildRow(key, toggleable, checked) {
    var label = T.rows[key][0], desc = T.rows[key][1];
    return '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.08);">' +
      '<div style="flex:1;">' +
        '<div style="font-size:0.8125rem;font-weight:600;color:rgba(255,255,255,0.85);margin-bottom:2px;">' + label +
          (toggleable ? '' : ' <span style="font-size:0.68rem;background:rgba(0,227,253,0.15);color:#00e3fd;border-radius:4px;padding:1px 6px;font-weight:600;">' + T.on + '</span>') +
        '</div>' +
        '<div style="font-size:0.75rem;color:rgba(255,255,255,0.65);line-height:1.5;">' + desc + '</div>' +
      '</div>' +
      (toggleable
        ? '<label data-toggle="' + key + '" style="position:relative;display:inline-block;width:38px;height:22px;flex-shrink:0;margin-top:3px;cursor:pointer;">' +
            '<input type="checkbox" aria-label="' + label + '"' + (checked ? ' checked' : '') + ' style="opacity:0;width:0;height:0;position:absolute;">' +
            '<span class="ck-track" style="position:absolute;inset:0;background:rgba(255,255,255,0.12);border-radius:22px;transition:background .25s;"></span>' +
            '<span class="ck-thumb" style="position:absolute;top:3px;left:3px;width:16px;height:16px;background:#fff;border-radius:50%;transition:transform .25s;pointer-events:none;"></span>' +
          '</label>'
        : '<span style="width:38px;flex-shrink:0;display:inline-block;"></span>') +
    '</div>';
  }

  function rebuildCard() {
    getCard().innerHTML = cardHtml();
    bindButtons();
  }

  /* On phones: no title row and all three buttons on one line, so the card
     covers a strip at the bottom instead of a third of the first screen. */
  function cardHtml() {
    var small = !!(narrow && narrow.matches);
    var btn = 'border-radius:8px;min-height:40px;cursor:pointer;font-family:inherit;font-weight:600;white-space:nowrap;' +
      'font-size:' + (small ? '0.75rem' : '0.8125rem') + ';padding:' + (small ? '0 4px' : '9px 0') + ';';
    return (small ? '' :
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">' +
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" style="flex-shrink:0;" aria-hidden="true">' +
          '<circle cx="12" cy="12" r="10" fill="rgba(0,227,253,0.12)" stroke="#00e3fd" stroke-width="1.5"/>' +
          '<circle cx="8.5" cy="10" r="1.5" fill="#00e3fd"/><circle cx="14" cy="8" r="1" fill="#00e3fd"/>' +
          '<circle cx="15" cy="14" r="1.5" fill="#00e3fd"/><circle cx="10" cy="15" r="1" fill="#00e3fd"/>' +
        '</svg>' +
        '<span style="font-size:0.9375rem;font-weight:700;color:#fff;">' + T.title + '</span>' +
      '</div>') +
      '<p id="cookie-consent-desc" style="margin:0 0 ' + (small ? '10px' : '18px') + ';font-size:0.8rem;line-height:1.55;color:rgba(255,255,255,0.75);">' +
        T.body + ' <a href="' + T.policyHref + '" style="color:#00e3fd;text-decoration:none;border-bottom:1px solid rgba(0,227,253,0.35);">' + T.policy + '</a>' +
      '</p>' +
      '<div style="display:grid;grid-template-columns:' + (small ? '1fr 1fr 1fr' : '1fr 1fr') + ';gap:' + (small ? '6px' : '8px') + ';">' +
        '<button id="accept-cookies" style="' + btn + (small ? '' : 'grid-column:1 / -1;font-size:0.875rem;') + 'background:linear-gradient(135deg,#00e3fd 0%,#00aacc 100%);color:#00253b;border:none;font-weight:700;">' + T.accept + '</button>' +
        '<button id="customize-cookies" style="' + btn + 'background:rgba(255,255,255,0.07);color:rgba(255,255,255,0.85);border:1px solid rgba(255,255,255,0.18);">' + T.customize + '</button>' +
        '<button id="decline-cookies" style="' + btn + 'background:transparent;color:rgba(255,255,255,0.75);border:1px solid rgba(255,255,255,0.18);">' + T.decline + '</button>' +
      '</div>';
  }

  function dismiss(choice) {
    var card = getCard();
    card.style.opacity = '0';
    card.style.transform = 'translateY(12px)';
    setTimeout(function() { if (getCard()) getCard().remove(); }, 300);
    localStorage.setItem('cookie_consent', choice);
    window.dispatchEvent(new CustomEvent('cookieConsent', { detail: { accepted: choice !== 'declined' } }));
  }

  function bindButtons() {
    document.getElementById('accept-cookies').onclick = function() { dismiss('accepted'); };
    document.getElementById('decline-cookies').onclick = function() { dismiss('declined'); };
    document.getElementById('customize-cookies').onclick = showCustomize;
  }

})();
