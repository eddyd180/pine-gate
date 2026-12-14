// Shared by the six Pine Gate pages. Keep the Google tag off the critical path.
(() => {
  'use strict';
  const id = 'G-315H2EPL0R';
  const key = 'pinegate.analytics.v1';
  const setting = document.getElementById('analytics-settings');
  const panel = document.getElementById('analytics-choice');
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
      page_location: location.origin + location.pathname,
      page_referrer: /^https?:/.test(ref) ? new URL(ref).origin : '',
      site_language: language, cookie_expires: 15552000
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }

  function show(value) {
    panel.hidden = value === 'yes' || value === 'no';
    setting.setAttribute('aria-expanded', String(!panel.hidden));
    accept.setAttribute('aria-pressed', String(value === 'yes'));
    decline.setAttribute('aria-pressed', String(value === 'no'));
    measure(value === 'yes');
  }
  function save(value) {
    try { localStorage.setItem(key, value); } catch { /* Use this page only. */ }
    show(value);
    if (editing) setting.focus();
    editing = false;
  }
  accept.onclick = () => save('yes');
  decline.onclick = () => save('no');
  setting.hidden = false;
  setting.onclick = () => {
    editing = true;
    panel.hidden = false;
    setting.setAttribute('aria-expanded', 'true');
    panel.scrollIntoView({block: 'center'});
    (enabled ? accept : decline).focus({preventScroll: true});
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
    gtag('event', 'whatsapp_click', {
      send_to: id, site_language: language,
      enquiry: action, residence: link.dataset.homeKey || 'unspecified'
    });
  });
})();
