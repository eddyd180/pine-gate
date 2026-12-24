// Shared by the six Pine Gate pages. Keep third-party tags off the critical path.
(() => {
  'use strict';
  const id = 'G-315H2EPL0R';
  const key = 'pinegate.analytics.v1';
  const setting = document.getElementById('analytics-settings');
  const panel = document.getElementById('analytics-choice');
  const both = panel.querySelector('[data-both]');
  const accept = panel.querySelector('[data-allow]');
  const decline = panel.querySelector('[data-decline]');
  const language = document.documentElement.lang;
  const live = location.origin === 'https://pinegatebroumana.com';
  const disabled = 'ga-disable-' + id;
  let enabled = false, loaded = false, editing = false;
  // Visitors on European time zones (or an unknown one) are asked before any
  // measurement. Everyone else is measured from the first page, with a notice
  // bar and an opt-out. Set askEveryone to true to ask every visitor first.
  const askEveryone = false;
  const zone = (() => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; }
  })();
  const askFirst = askEveryone || !zone || /^Europe\//.test(zone) ||
    /^Atlantic\/(Azores|Canary|Faroe|Madeira|Reykjavik)$/.test(zone);
  const arabic = language === 'ar';
  const notice = arabic
    ? 'نستخدم ملفات تعريف الارتباط من Google Analytics وMeta Pixel لعدّ الزيارات والنقرات على واتساب وقياس إعلاناتنا. لا نشارك نصّ الرسالة. يمكنك إيقافها هنا. '
    : 'We use cookies from Google Analytics and Meta Pixel to count visits and WhatsApp taps and to measure our ads. We exclude your message text. You can turn them off here. ';
  const text = panel.querySelector('p').firstChild;
  function read() {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function gtag() { window.dataLayer.push(arguments); }

  // Accept named campaign labels only. Drop free-form URL fields and click IDs.
  const landing = new URL(location.origin + location.pathname);
  const input = new URLSearchParams(location.search);
  const campaign = {};
  for (const field of ['source', 'medium', 'campaign', 'content', 'term', 'id']) {
    const name = 'utm_' + field;
    const value = (input.get(name) || '').trim();
    if (!/^[a-zA-Z0-9_\u0621-\u064a][a-zA-Z0-9._ \u0621-\u064a-]{0,79}$/.test(value)) continue;
    if (/\d(?:[ .-]*\d){6,}/.test(value) && field !== 'id') continue;
    landing.searchParams.set(name, value);
    campaign['campaign_' + (field === 'campaign' ? 'name' : field)] = value;
  }
  // Keep the landing campaign across language or guide changes before a choice.
  // After opt-in, Analytics handles attribution for the rest of that session.
  if (landing.search) document.addEventListener('click', event => {
    if (enabled || read() === 'no' || event.defaultPrevented) return;
    const link = event.target.closest('a[href]');
    if (!link || !link.href || link.getAttribute('href').startsWith('#')) return;
    const dest = new URL(link.href, location.href);
    if (dest.origin !== location.origin || !/^\/(ar\/)?((gardens|duplexes)\/)?$/.test(dest.pathname)) return;
    for (const [key, value] of landing.searchParams) dest.searchParams.set(key, value);
    const original = link.href;
    link.href = dest.href;
    setTimeout(() => { if (link.href === dest.href) link.href = original; }, 0);
  });

  function measure(allow) {
    if (!live || enabled === allow) return;
    enabled = allow;
    window[disabled] = !allow;
    if (!allow) {
      gtag('consent', 'update', {analytics_storage: 'denied'});
      for (const name of ['_ga', '_ga_' + id.slice(2)]) {
        document.cookie = name + '=; Max-Age=0; path=/; Secure';
        document.cookie = name + '=; Max-Age=0; path=/; domain=pinegatebroumana.com; Secure';
      }
      return;
    }
    if (loaded) {
      gtag('consent', 'update', {analytics_storage: 'granted'});
      return;
    }
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('js', new Date());
    const ref = document.referrer;
    gtag('config', id, {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      page_location: landing.href, ...campaign,
      page_referrer: /^https?:/.test(ref) ? new URL(ref).origin : '',
      site_language: language, cookie_expires: 15552000
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }

  // Only the explicit "both" choice permits advertising measurement. Earlier
  // Google-only permissions cannot activate the Pine Gate Meta Pixel.
  const pixel = '1826122331771697';
  let metaOn = false, metaLoaded = false;
  function advertising(allow) {
    if (!live || allow === metaOn) return;
    if (!allow) {
      metaOn = false;
      window.fbq('consent', 'revoke');
      for (const name of ['_fbp', '_fbc']) {
        document.cookie = name + '=; Max-Age=0; path=/; Secure';
        document.cookie = name + '=; Max-Age=0; path=/; domain=pinegatebroumana.com; Secure';
      }
      return;
    }
    // Meta includes the page URL. Skip requests when a URL includes unknown fields.
    for (const [k, v] of input) {
      if (landing.searchParams.get(k) === v ||
          (k === 'home' && /^(garden|ground|first|duplex)-[ab]$/.test(v)) ||
          (k === 'plan' && /^[AB]$/.test(v)) ||
          (k === 'fbclid' && /^[A-Za-z0-9_.-]{1,500}$/.test(v))) continue;
      return;
    }
    if (metaLoaded) {
      window.fbq('consent', 'grant');
      metaOn = true;
      return;
    }
    if (window.fbq) return;
    function fbq() {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
      else fbq.queue.push(arguments);
    }
    window.fbq = window._fbq = fbq;
    fbq.queue = [];
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq('consent', 'grant');
    fbq('set', 'autoConfig', false, pixel);
    fbq('init', pixel);
    fbq('trackSingle', pixel, 'PageView');
    metaLoaded = metaOn = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.append(script);
  }

  function show(value) {
    const saved = ['yes', 'no', 'both'].includes(value);
    const choice = saved ? value : askFirst ? null : 'both';
    if (!saved && !askFirst) {
      text.textContent = notice;
      both.textContent = arabic ? 'موافق' : 'OK';
    } else both.textContent = arabic ? 'السماح بالاثنين' : 'Allow both';
    both.setAttribute('aria-pressed', String(saved && value === 'both'));
    panel.hidden = saved && !editing;
    document.body.style.paddingBottom = panel.hidden ? '' : panel.offsetHeight + 'px';
    setting.setAttribute('aria-expanded', String(!panel.hidden));
    accept.setAttribute('aria-pressed', String(value === 'yes'));
    decline.setAttribute('aria-pressed', String(value === 'no'));
    measure(choice === 'yes' || choice === 'both');
    advertising(choice === 'both');
  }
  function save(value) {
    try { localStorage.setItem(key, value); } catch { /* Use this page only. */ }
    const refocus = editing;
    editing = false;
    show(value);
    if (refocus) setting.focus();
  }
  both.onclick = () => save('both');
  accept.onclick = () => save('yes');
  decline.onclick = () => save('no');
  setting.hidden = false;
  setting.onclick = () => {
    editing = true;
    panel.hidden = false;
    document.body.style.paddingBottom = panel.offsetHeight + 'px';
    setting.setAttribute('aria-expanded', 'true');
    (metaOn ? both : enabled ? accept : decline).focus({preventScroll: true});
  };
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) show(read());
  });
  window.addEventListener('pageshow', e => { if (e.persisted) show(read()); });
  show(read());

  // Track intent only. Never pass the phone number, link URL or message content.
  function send(google, meta, details, standard) {
    if (!enabled) return;
    gtag('event', google, {send_to: id, site_language: language, ...details});
    if (!metaOn || !meta) return;
    if (standard) window.fbq('trackSingle', pixel, meta, {site_language: language, ...details});
    else window.fbq('trackSingleCustom', pixel, meta, {site_language: language, ...details});
  }
  const sent = new Set();
  function once(name, ...args) {
    if (!enabled || sent.has(name)) return;
    sent.add(name);
    send(...args);
  }
  document.addEventListener('click', event => {
    if (!enabled) return;
    const link = event.target.closest('a[href^="https://wa.me/"]');
    if (link) {
      if (event.defaultPrevented) return;
      const action = link.dataset.kind || link.id || (link.hasAttribute('data-visit') ? 'visit' : 'location');
      const details = {enquiry: action, residence: link.dataset.homeKey || 'unspecified'};
      send('whatsapp_click', 'WhatsAppClick', details);
      if (metaOn) window.fbq('trackSingle', pixel, 'Contact', {site_language: language, ...details});
      return;
    }
    // A home-type card or "Compare all" opens the comparison, not a plan: Google only.
    const filter = event.target.closest('[data-filter]');
    if (filter) {
      once('browse-' + filter.dataset.filter, 'browse_homes', null, {home_type: filter.dataset.filter});
      return;
    }
    // Enlarging a plan is not a second plan view.
    if (event.target.closest('#enlarge')) {
      once('enlarge', 'plan_enlarge', null, {plan: planShown()});
      return;
    }
    // Opening the photos counts once per page.
    if (event.target.closest('[data-group],[data-album],.unit-photo,.room-photo,.gallery-link'))
      once('photos', 'view_photos', 'ViewContent', {content_name: 'photos'}, true);
  });

  // A plan view counts once per page, when the floor plan has been on screen, at
  // least half of it, loaded, for a second. This covers scrolling, links that open
  // the plans and the A/B switch, and never a filter tap.
  const drawing = document.querySelector('.drawing');
  function planShown() {
    return document.querySelector('[data-home][aria-pressed="true"]')?.dataset.home || '';
  }
  if (drawing && 'IntersectionObserver' in window) {
    let inView = false, timer = 0;
    const check = () => {
      if (!inView) return;
      const image = drawing.querySelector('img');
      if (enabled && document.visibilityState === 'visible' && image?.complete && image.naturalWidth) {
        once('plans', 'view_plans', 'ViewContent', {content_name: 'plans', plan: planShown()}, true);
        watch.disconnect();
        return;
      }
      timer = setTimeout(check, 1000);
    };
    const watch = new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      const visible = entry.isIntersecting && (entry.intersectionRatio >= 0.5 ||
        entry.intersectionRect.height >= innerHeight * 0.5);
      if (visible === inView) return;
      inView = visible;
      clearTimeout(timer);
      if (inView) timer = setTimeout(check, 1000);
    }, {threshold: [0, 0.25, 0.5, 0.75, 1]});
    watch.observe(drawing);
  }
  document.addEventListener('playing', event => {
    if (event.target.tagName === 'VIDEO') once('film', 'film_play', 'FilmPlay', {});
  }, true);

  // An engaged visit: 30 seconds with the page in view, and scrolled past the first screen.
  let seen = 0, scrolled = false;
  const scroll = () => { if (scrollY > innerHeight * 0.6) scrolled = true; };
  addEventListener('scroll', scroll, {passive: true});
  const clock = setInterval(() => {
    if (document.visibilityState === 'visible') seen++;
    if (seen >= 30 && scrolled && enabled) {
      clearInterval(clock);
      removeEventListener('scroll', scroll);
      once('engaged', 'engaged_visit', 'EngagedVisit', {});
    }
  }, 1000);
})();
