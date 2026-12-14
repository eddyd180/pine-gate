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
    both.setAttribute('aria-pressed', String(value === 'both'));
    panel.hidden = ['yes', 'no', 'both'].includes(value);
    setting.setAttribute('aria-expanded', String(!panel.hidden));
    accept.setAttribute('aria-pressed', String(value === 'yes'));
    decline.setAttribute('aria-pressed', String(value === 'no'));
    measure(value === 'yes' || value === 'both');
    advertising(value === 'both');
  }
  function save(value) {
    try { localStorage.setItem(key, value); } catch { /* Use this page only. */ }
    show(value);
    if (editing) setting.focus();
    editing = false;
  }
  both.onclick = () => save('both');
  accept.onclick = () => save('yes');
  decline.onclick = () => save('no');
  setting.hidden = false;
  setting.onclick = () => {
    editing = true;
    panel.hidden = false;
    setting.setAttribute('aria-expanded', 'true');
    panel.scrollIntoView({block: 'center'});
    (read() === 'both' ? both : enabled ? accept : decline).focus({preventScroll: true});
  };
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) show(read());
  });
  window.addEventListener('pageshow', e => { if (e.persisted) show(read()); });
  show(read());

  // Track intent only. Never pass the phone number, link URL or message content.
  document.addEventListener('click', event => {
    if (!enabled || event.defaultPrevented) return;
    const link = event.target.closest('a[href^="https://wa.me/"]');
    if (!link) return;
    const action = link.dataset.kind || link.id || (link.hasAttribute('data-visit') ? 'visit' : 'location');
    const details = {site_language: language, enquiry: action, residence: link.dataset.homeKey || 'unspecified'};
    gtag('event', 'whatsapp_click', {send_to: id, ...details});
    if (metaOn) window.fbq('trackSingleCustom', pixel, 'WhatsAppClick', details);
  });
})();
