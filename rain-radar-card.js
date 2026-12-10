// Rain Radar Lovelace card: standalone vanilla ES module, no build step.
const T = {
  en: { title: 'Rain radar', unavailable: 'Unavailable', walks: 'Walk windows', hourly: 'Next hours', feels: '', humidity: 'Humidity', wind: 'Wind', gust: 'Gust', uv: 'UV', radar: 'Radar', model: 'Model', attribution: 'IMS · Open-Meteo', now: 'Now', notFound: 'Entity not found: ', kmh: 'km/h' },
  he: { title: 'מכ״ם גשם', unavailable: 'לא זמין', walks: 'חלונות הליכה', hourly: 'שעות הקרובות', humidity: 'לחות', wind: 'רוח', gust: 'משבים', uv: 'UV', radar: 'מכ״ם', model: 'מודל', attribution: 'IMS · Open-Meteo', now: 'עכשיו', notFound: 'הישות לא נמצאה: ', kmh: 'קמ״ש' },
};

export function levelOf(rateMmH) {
  if (!(rateMmH > 0)) return 0;
  if (rateMmH < 2.5) return 1;
  if (rateMmH < 10) return 2; // same bands as runner/entities.js intensityOf
  return 3;
}

export function weatherCodeIcon(code, hour) {
  const c = Number(code);
  const night = hour < 6 || hour >= 20;
  if (c >= 1010 && c <= 1030) return night ? '🌙' : '☀️';
  if (c >= 1060 && c <= 1080) return night ? '🌛' : '⛅';
  if (c >= 1140 && c <= 1160) return '☁️';
  if (c >= 1220 && c <= 1260) return '🌦️';
  if (c >= 1270 && c <= 1290) return '🌫️';
  if (c >= 1310 && c <= 1350) return '⛈️';
  if (c >= 1510 && c <= 1590) return '🌧️';
  return night ? '🌙' : '🌡️';
}

function hhmm(iso) {
  const d = new Date(iso);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

export function cardModel(stateObj, nowMs = Date.now(), lang = 'en', entityId = '') {
  const t = T[lang] || T.en;
  const state = stateObj && stateObj.state;
  const a = (stateObj && stateObj.attributes) || {};
  if (!stateObj) {
    return { headline: t.notFound + entityId, detail: '', bars: [], walks: [], current: null, hourly: [], notFound: true };
  }
  if (state === 'unavailable' || state === 'unknown') {
    return { headline: t.unavailable, detail: '', bars: [], walks: [], current: null, hourly: [] };
  }
  const slots = (Array.isArray(a.slots) ? a.slots : []).filter(s => s && Number.isFinite(new Date(s.time).getTime())
    && Number.isFinite(s.mm) && Number.isFinite(s.dur) && s.dur > 0);
  let bars = [];
  if (slots.length) {
    const starts = slots.map(s => new Date(s.time).getTime());
    const t0 = Math.min(...starts);
    const t1 = Math.max(...slots.map((s, i) => starts[i] + s.dur * 60000));
    const span = t1 - t0 || 1;
    bars = slots.map((s, i) => ({
      left: (starts[i] - t0) / span * 100,
      width: s.dur * 60000 / span * 100,
      level: levelOf(s.mm * 60 / s.dur),
      src: s.src,
    }));
  }
  const ims = a.ims || null;
  const current = ims && ims.current ? { place: ims.place, ...ims.current,
    icon: weatherCodeIcon(ims.current.code, new Date(nowMs).getHours()) } : null;
  const hourly = ims && Array.isArray(ims.hourly)
    ? ims.hourly.filter(h => new Date(h.time).getTime() > nowMs - 3600000).map(h => ({
        time: hhmm(h.time), temp: h.temp, icon: weatherCodeIcon(h.code, new Date(h.time).getHours()) }))
    : [];
  return {
    headline: state,
    detail: a.detail || '',
    bars,
    walks: Array.isArray(a.walk_windows) ? a.walk_windows : [],
    current,
    hourly,
    start: slots.length ? hhmm(slots[0].time) : '',
    end: slots.length ? hhmm(new Date(new Date(slots[slots.length - 1].time).getTime() + slots[slots.length - 1].dur * 60000).toISOString()) : '',
  };
}

const STYLE = `
:host { display: block; }
ha-card { padding: 16px; overflow: hidden; box-sizing: border-box; }
.root { color: var(--primary-text-color, #212121); min-width: 0; }
.root[dir=rtl] { text-align: right; }
.bars, .axis { direction: ltr; }
bdi { unicode-bidi: isolate; }
.title { font-size: 1.1em; font-weight: 500; margin-bottom: 8px; }
.headline { font-size: 1.3em; font-weight: 500; overflow-wrap: anywhere; }
.detail { color: var(--secondary-text-color, #727272); margin-top: 2px; overflow-wrap: anywhere; }
.bars { position: relative; height: 36px; margin: 14px 0 4px; background: var(--divider-color, #e0e0e0); border-radius: 4px; overflow: hidden; }
.bar { position: absolute; bottom: 0; box-sizing: border-box; background: var(--primary-color, #03a9f4); }
.bar.l0 { height: 4%; opacity: .25; } .bar.l1 { height: 35%; } .bar.l2 { height: 65%; } .bar.l3 { height: 100%; }
.bar.model { background-image: repeating-linear-gradient(45deg, transparent 0 3px, var(--card-background-color, #fff) 3px 5px); opacity: .85; }
.axis { display: flex; justify-content: space-between; font-size: .8em; color: var(--secondary-text-color, #727272); }
.legend { font-size: .8em; color: var(--secondary-text-color, #727272); margin-top: 4px; }
.legend i { display: inline-block; width: 12px; height: 10px; vertical-align: middle; background: var(--primary-color, #03a9f4); margin-inline: 4px 2px; }
.legend i.m { background-image: repeating-linear-gradient(45deg, transparent 0 3px, var(--card-background-color, #fff) 3px 5px); }
.sec { margin-top: 12px; padding-top: 8px; border-top: 1px solid var(--divider-color, #e0e0e0); }
.sec h4 { margin: 0 0 4px; font-size: .85em; font-weight: 500; color: var(--secondary-text-color, #727272); }
.root { container-type: inline-size; }
/* Walk windows: a label column and a value column; the value wraps only between
   the time range and the duration. On narrow cards the value goes under its label. */
.walks { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 2px 12px; }
.walk { display: contents; }
.walk .k { color: var(--secondary-text-color, #727272); }
.walk .v { text-align: start; }   /* next to its label, not pushed to the far edge */
.nw { white-space: nowrap; }
@container (max-width: 320px) {
  .walks { grid-template-columns: minmax(0, 1fr); gap: 0; }
  .walk .k { font-size: .85em; margin-top: 4px; }
}
.cur { display: flex; align-items: center; gap: 4px 10px; flex-wrap: wrap; }
.cur .big { font-size: 1.6em; white-space: nowrap; }
/* Each "Humidity 61%"-style item stays whole; lines break only after a " · " */
.cur .meta { flex: 1 1 160px; min-width: 0; color: var(--secondary-text-color, #727272); font-size: .85em; }
.cur .meta > span { white-space: nowrap; }
/* Hours: always one row of equal columns (never wraps); scrolls only if there are too many */
.hourly { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(34px, 1fr); gap: 2px; overflow-x: auto; scrollbar-width: none; }
.hourly::-webkit-scrollbar { display: none; }
.hourly > div { text-align: center; font-size: .85em; white-space: nowrap; }
@container (max-width: 320px) {
  .hourly > div { font-size: .75em; }
  .cur .meta { flex-basis: 100%; }      /* conditions go under the temperature */
}
.attr { margin-top: 10px; font-size: .75em; color: var(--secondary-text-color, #727272); text-align: end; }
`;

// "tomorrow 01:15 – 08:45+ (7 h 30 min+)" → two no-wrap chunks, so a line break can only
// fall between the time range and the duration, never inside either.
// Each chunk gets an explicit direction from its own text (Hebrew → rtl), so a Hebrew
// "עכשיו – 19:40" isn't laid out left-to-right.
const dirOf = s => /[\u0590-\u05FF]/.test(s) ? 'rtl' : 'ltr';
function walkText(text) {
  const str = String(text ?? '');
  const m = /^(.*\S)\s+(\([^()]*\))$/.exec(str);
  const chunk = c => `<bdi class="nw" dir="${dirOf(c)}">${esc(c)}</bdi>`;
  return m ? `${chunk(m[1])} ${chunk(m[2])}` : `<bdi dir="${dirOf(str)}">${esc(str)}</bdi>`;
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

export function renderCard(model, cfg, lang) {
  const t = T[lang] || T.en;
  const rtl = lang === 'he';
  const p = [];
  // No title set → a heading in the HA language; title: false (or "") hides it
  const title = cfg.title === undefined || cfg.title === null ? t.title : cfg.title;
  if (title) p.push(`<div class="title">${esc(title)}</div>`);
  p.push(`<div class="headline"><bdi>${esc(model.headline)}</bdi></div>`);
  if (model.detail) p.push(`<div class="detail"><bdi>${esc(model.detail)}</bdi></div>`);
  if (cfg.show_bars !== false && model.bars.length) {
    p.push('<div class="bars">' + model.bars.map(b =>
      `<div class="bar l${b.level} ${b.src === 'model' ? 'model' : 'radar'}" style="left:${b.left.toFixed(2)}%;width:${b.width.toFixed(2)}%"></div>`).join('') + '</div>');
    p.push(`<div class="axis"><span>${esc(model.start)}</span><span>${esc(model.end)}</span></div>`);
    p.push(`<div class="legend"><i></i>${t.radar} <i class="m"></i>${t.model}</div>`);
  }
  if (model.walks.length) {
    p.push(`<div class="sec"><h4>${t.walks}</h4><div class="walks">` + model.walks.map(w =>
      `<div class="walk"><span class="k"><bdi>${esc(w.label)}</bdi></span><span class="v">${walkText(w.text)}</span></div>`).join('') + '</div></div>');
  }
  if (cfg.show_current !== false && model.current) {
    const c = model.current;
    const m = [];
    if (c.place) m.push(`<span><bdi>${esc(c.place)}</bdi></span>`);
    m.push(`<span>${t.humidity} <bdi>${esc(c.humidity)}%</bdi></span>`);
    m.push(`<span>${t.wind} <bdi>${esc(c.wind)} ${t.kmh}</bdi></span>`);
    m.push(`<span>${t.gust} <bdi>${esc(c.gust)}</bdi></span>`);
    m.push(`<span>${t.uv} <bdi>${esc(c.uv)}</bdi></span>`);
    const meta = m.map((x, i) => i < m.length - 1 ? x.replace(/<\/span>$/, ' ·</span>') : x).join(' ');
    p.push(`<div class="sec"><div class="cur"><span class="big"><bdi>${c.icon} ${esc(c.temp)}°</bdi></span><span class="meta">${meta}</span></div></div>`);
  }
  if (cfg.show_hourly !== false && model.hourly.length) {
    p.push(`<div class="sec"><h4>${t.hourly}</h4><div class="hourly">` + model.hourly.map(h =>
      `<div><div><bdi>${esc(h.time)}</bdi></div><div>${h.icon}</div><div>${esc(h.temp)}°</div></div>`).join('') + '</div></div>');
  }
  p.push(`<div class="attr">${t.attribution}</div>`);
  return `<style>${STYLE}</style><ha-card><div class="root" dir="${rtl ? 'rtl' : 'ltr'}">${p.join('')}</div></ha-card>`;
}

if (typeof HTMLElement !== 'undefined' && typeof customElements !== 'undefined') {
  class RainRadarCard extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); this._cfg = null; }
    setConfig(config) {
      if (!config || !config.entity) throw new Error('Entity required');
      this._cfg = config;
      this._render();
    }
    set hass(hass) { this._hass = hass; this._render(); }
    getCardSize() { return 4; }
    static getStubConfig(hass) { return stubConfig('nowcast', hass); }
    static getConfigElement() { return document.createElement('rain-radar-card-editor'); }
    _render() {
      if (!this._cfg || !this._hass) return;
      const loc = this._hass.locale;
      const lg = String((loc && loc.language) || this._hass.language || '');
      const lang = lg.startsWith('he') ? 'he' : 'en';
      const st = this._hass.states && this._hass.states[this._cfg.entity];
      if (this._rendered && st === this._lastSt && lang === this._lastLang && this._cfg === this._lastCfg) return;
      let html;
      try {
        html = renderCard(cardModel(st, Date.now(), lang, this._cfg.entity), this._cfg, lang);
      } catch (e) {
        html = renderCard(cardModel({ state: 'unavailable', attributes: {} }, Date.now(), lang), this._cfg, lang);
      }
      this._lastSt = st; this._lastLang = lang; this._lastCfg = this._cfg; this._rendered = true;
      this.shadowRoot.innerHTML = html;
    }
  }
  if (!customElements.get('rain-radar-card')) customElements.define('rain-radar-card', RainRadarCard);
  window.customCards = window.customCards || [];
  if (!window.customCards.some(c => c.type === 'rain-radar-card')) window.customCards.push({ type: 'rain-radar-card', name: 'Rain Radar', description: 'Rain nowcast from sensor.rain_radar_summary', preview: true, documentationURL: 'https://github.com/Amir-Yu/rain-radar-card' });
}

// ---------------------------------------------------------------------------------------------
// Rain Radar Map card: the add-on's radar map in a dashboard tile, through HA's own login
// (ingress). Works for non-admin users: it uses the per-add-on ingress commands, which HA
// allows for any user when the add-on's panel isn't admin-only (add-on 1.6.0+).
// ---------------------------------------------------------------------------------------------
const MT = {
  en: { title: 'Rain radar', open: 'Open full map', noAddon: 'Rain radar add-on not found. Update the Israeli Weather Radar add-on to 1.6.0 or newer, or set "addon:" in the card.',
        noAccess: 'Cannot open the rain radar map', hint: 'Update the add-on to 1.6.0 or newer (it allows non-admin users), or set "url:" in the card.' },
  he: { title: 'מכ״ם גשם', open: 'פתח מפה מלאה', noAddon: 'התוסף של מכ״ם הגשם לא נמצא. עדכן את Israeli Weather Radar לגרסה 1.6.0 ומעלה, או הגדר "addon:" בכרטיס.',
        noAccess: 'לא ניתן לפתוח את מפת המכ״ם', hint: 'עדכן את התוסף לגרסה 1.6.0 ומעלה (היא מאפשרת גישה למשתמשים שאינם מנהלים), או הגדר "url:" בכרטיס.' },
};

export const DEFAULT_SUMMARY = 'sensor.rain_radar_summary';

// The add-on slug: the card's `addon:` option, else the `addon` attribute the add-on puts on its summary sensor.
// A slug is used in an API path and in history.pushState: letters, digits, "_", "-", "." only (no "/" or "..").
const SLUG = /^(?!\.)[\w.-]+$/;
export function addonSlugOf(hass, cfg = {}) {
  let a = cfg.addon;
  if (!a) {
    const st = hass && hass.states && hass.states[cfg.entity || DEFAULT_SUMMARY];
    a = st && st.attributes && st.attributes.addon;
  }
  a = a ? String(a) : null;
  return a && SLUG.test(a) ? a : null;
}

// The `url:` option goes into an iframe and window.open: only http(s) or a path on this server
// (never javascript:, data:, or "//host").
export function isSafeMapUrl(u) {
  const s = String(u).trim();
  return /^https?:\/\/[^\s/]/i.test(s) || /^\/(?![/\\])/.test(s);
}

export const TL_LAYOUTS = ['compact', 'stacked', 'row', 'minimal'];
export const TIME_FORMATS = ['relative', 'time', 'date'];

// URL parameters for the map page: a pure viewer, centred on Home, following HA's theme.
export function mapParams(hass, cfg = {}) {
  const c = (hass && hass.config) || {};
  const num = v => (v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
  const lat = num(cfg.lat) ?? num(c.latitude);
  const lng = num(cfg.lng) ?? num(c.longitude);
  const dark = cfg.theme === 'dark' || (cfg.theme !== 'light' && !!(hass && hass.themes && hass.themes.darkMode));
  const p = new URLSearchParams({ embed: '1', controls: '0', tools: '0', theme: dark ? 'dark' : 'light', play: cfg.play === false ? '0' : '1' });
  if (lat !== null && lng !== null) { p.set('lat', lat.toFixed(4)); p.set('lng', lng.toFixed(4)); }
  p.set('zoom', String(num(cfg.zoom) ?? 8));
  if (cfg.timeline === false) p.set('timeline', '0');
  if (TL_LAYOUTS.includes(cfg.timeline_layout)) p.set('tl', cfg.timeline_layout);
  if (TIME_FORMATS.includes(cfg.time_format)) p.set('time', cfg.time_format);
  return p;
}

// base: the add-on's ingress_url ("/api/hassio_ingress/<token>/") or the card's `url:`.
export function mapUrl(base, hass, cfg = {}) {
  const b = String(base);
  const [path, query = ''] = b.split('?');
  const p = mapParams(hass, cfg);
  for (const [k, v] of new URLSearchParams(query)) p.set(k, v);   // the user's own url params win
  return `${path}?${p}`;
}

// Opens an ingress session for `slug` and returns { url, session, keep } where keep(session) revalidates.
// New HA: supervisor/ingress/* (any user, if the add-on panel isn't admin-only).
// Older HA: the supervisor/api passthrough (admins; on some versions non-admins too).
export async function openIngress(callWS, slug) {
  try {
    const info = await callWS({ type: 'supervisor/ingress/info', slug });
    const s = await callWS({ type: 'supervisor/ingress/session', slug });
    return { url: info.ingress_url, session: s.session,
             keep: session => callWS({ type: 'supervisor/ingress/validate_session', session }) };
  } catch (e) {
    let info, s;
    try {
      info = await callWS({ type: 'supervisor/api', endpoint: `/addons/${slug}/info`, method: 'get' });
      s = await callWS({ type: 'supervisor/api', endpoint: '/ingress/session', method: 'post' });
    } catch (e2) { throw e; }   // report the first error: the new path is the one that should work
    return { url: info.ingress_url, session: s.session,
             keep: session => callWS({ type: 'supervisor/api', endpoint: '/ingress/validate_session', method: 'post', data: { session } }) };
  }
}

export function ingressCookie(session, https) {
  return `ingress_session=${session};path=/api/hassio_ingress/;SameSite=Strict${https ? ';Secure' : ''}`;
}

const MAP_STYLE = `
:host { display: block; height: 100%; }
ha-card { height: 100%; display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box; }
.head { display: flex; align-items: center; gap: 8px; padding: 12px 12px 8px 16px; color: var(--primary-text-color, #212121); }
.head .t { flex: 1; font-size: 1.1em; font-weight: 500; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.open { border: 0; background: none; cursor: pointer; padding: 4px; border-radius: 50%; color: var(--secondary-text-color, #727272); line-height: 0; }
.open:hover { background: var(--secondary-background-color, rgba(127,127,127,.15)); }
.open svg { width: 22px; height: 22px; fill: currentColor; }
.map { position: relative; flex: 1; min-height: var(--rrm-h, 240px); background: var(--secondary-background-color, #e5e5e5); }
iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.float { position: absolute; top: 8px; inset-inline-end: 8px; z-index: 1; background: var(--card-background-color, #fff); box-shadow: 0 1px 4px rgba(0,0,0,.3); }
.msg { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; gap: 6px; padding: 16px; text-align: center; color: var(--secondary-text-color, #727272); font-size: .9em; }
.msg b { color: var(--primary-text-color, #212121); font-weight: 500; }
`;
const EXPAND_ICON = '<svg viewBox="0 0 24 24"><path d="M10,21V19H6.41L10.91,14.5L9.5,13.09L5,17.59V14H3V21H10M14.5,10.91L19,6.41V10H21V3H14V5H17.59L13.09,9.5L14.5,10.91Z"/></svg>';

if (typeof HTMLElement !== 'undefined' && typeof customElements !== 'undefined') {
  class RainRadarMapCard extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); this._cfg = null; }
    static getStubConfig(hass) { return stubConfig('map', hass); }
    static getConfigElement() { return document.createElement('rain-radar-map-card-editor'); }
    setConfig(config) {
      this._cfg = { ...(config || {}) };
      if (this._cfg.url && !isSafeMapUrl(this._cfg.url)) throw new Error('url must start with http://, https:// or /');
      clearInterval(this._timer); this._timer = null;
      this._src = null; this._base = null; this._slug = null; this._error = null; this._built = false;
      this._render();
    }
    set hass(hass) {
      const first = !this._hass;
      this._hass = hass;
      if (first || !this._built) this._render();
      if (this._base) {   // e.g. HA switched light/dark: reload the map in the new theme
        const src = mapUrl(this._base, hass, this._cfg);
        if (src !== this._src) { this._src = src; this._showFrame(src); }
      }
      this._maybeLoad();
    }
    getCardSize() { return Math.ceil((Number(this._cfg && this._cfg.height) || 240) / 50) + 1; }
    getGridOptions() { return { columns: 12, rows: 5, min_rows: 3, min_columns: 4 }; }
    connectedCallback() { this._maybeLoad(); }
    disconnectedCallback() {
      clearInterval(this._timer); this._timer = null;
      this._src = null; this._base = null; this._loading = null;   // reopen the session when shown again
      const f = this.shadowRoot.querySelector('iframe'); if (f) f.remove();
    }
    _lang() {
      const loc = this._hass && this._hass.locale;
      const lg = String((loc && loc.language) || (this._hass && this._hass.language) || '');
      return lg.startsWith('he') ? 'he' : 'en';
    }
    _render() {
      if (!this._cfg || !this._hass) return;
      const lang = this._lang(), t = MT[lang];
      const title = this._cfg.title === undefined || this._cfg.title === null ? t.title : this._cfg.title;
      const h = Number(this._cfg.height) || 240;
      const btn = `<button class="open${title ? '' : ' float'}" title="${esc(t.open)}" aria-label="${esc(t.open)}">${EXPAND_ICON}</button>`;
      this.shadowRoot.innerHTML = `<style>${MAP_STYLE}</style><ha-card dir="${lang === 'he' ? 'rtl' : 'ltr'}">`
        + (title ? `<div class="head"><span class="t">${esc(title)}</span>${btn}</div>` : '')
        + `<div class="map" style="--rrm-h:${h}px">${title ? '' : btn}</div></ha-card>`;
      this.shadowRoot.querySelector('.open').addEventListener('click', () => this._openPanel());
      this._built = true;
      if (this._error) this._showError(this._error); else if (this._src) this._showFrame(this._src);
    }
    _openPanel() {
      if (this._cfg.url && !this._slug) { window.open(mapUrl(this._cfg.url, this._hass, { ...this._cfg, timeline: true }), '_blank', 'noopener,noreferrer'); return; }
      const slug = this._slug || addonSlugOf(this._hass, this._cfg);
      if (!slug) return;
      history.pushState(null, '', `/${slug}`);   // the add-on's sidebar panel
      window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
    }
    async _maybeLoad() {
      if (!this._hass || !this._cfg || !this.isConnected || this._src || this._loading || this._error) return;
      if (this._cfg.url) { this._base = this._cfg.url; this._src = mapUrl(this._base, this._hass, this._cfg); this._showFrame(this._src); return; }
      const slug = addonSlugOf(this._hass, this._cfg);
      if (!slug) { this._showNoAddon(); return; }   // not sticky: the sensor may show up later
      this._slug = slug;
      this._loading = (async () => {
        try {
          const ing = await openIngress(m => this._hass.callWS(m), slug);
          this._session = ing.session;
          this._setCookie();
          clearInterval(this._timer);
          // Keep the session alive (HA's own ingress panel does the same every minute).
          this._timer = setInterval(async () => {
            try { await ing.keep(this._session); this._setCookie(); }
            catch (e) { clearInterval(this._timer); this._src = null; this._base = null; this._loading = null; this._maybeLoad(); }
          }, 60000);
          this._base = ing.url;
          this._src = mapUrl(ing.url, this._hass, this._cfg);
          this._showFrame(this._src);
        } catch (e) {
          this._showError({ message: (e && (e.message || e.code)) || String(e) });
        } finally { this._loading = null; }
      })();
    }
    _setCookie() { document.cookie = ingressCookie(this._session, location.protocol === 'https:'); }
    _showFrame(src) {
      const box = this.shadowRoot.querySelector('.map'); if (!box) return;
      box.querySelectorAll('.msg').forEach(m => m.remove());
      let f = box.querySelector('iframe');
      if (!f) {
        f = document.createElement('iframe');
        f.title = MT[this._lang()].title;
        f.setAttribute('allow', 'geolocation');
        f.setAttribute('loading', 'lazy');   // the map page loads only when the card scrolls into view
        box.appendChild(f);
      }
      if (f.getAttribute('src') !== src) f.setAttribute('src', src);
    }
    _showMsg(html) {
      const box = this.shadowRoot.querySelector('.map'); if (!box) return;
      const old = box.querySelector('.msg');
      if (old && old.dataset.key === html) return;   // unchanged: don't rebuild on every hass update
      box.querySelectorAll('iframe,.msg').forEach(m => m.remove());
      const d = document.createElement('div'); d.className = 'msg'; d.innerHTML = html; d.dataset.key = html;
      box.appendChild(d);
    }
    _showNoAddon() { this._showMsg(`<span>${esc(MT[this._lang()].noAddon)}</span>`); }
    _showError(err) {
      this._error = err;
      const t = MT[this._lang()];
      this._showMsg(`<b>${esc(t.noAccess)}</b><span>${esc(err.message)}</span><span>${esc(t.hint)}</span>`);
    }
  }
  if (!customElements.get('rain-radar-map-card')) customElements.define('rain-radar-map-card', RainRadarMapCard);
  window.customCards = window.customCards || [];
  if (!window.customCards.some(c => c.type === 'rain-radar-map-card')) window.customCards.push({ type: 'rain-radar-map-card', name: 'Rain Radar Map', description: 'Live rain radar map from the Israeli Weather Radar add-on', preview: true, documentationURL: 'https://github.com/Amir-Yu/rain-radar-card' });
}

// ---------------------------------------------------------------------------------------------
// Visual editors (HA's own ha-form) and the starting config both cards get from the card picker.
// ---------------------------------------------------------------------------------------------
const ED = {
  en: { entity: 'Summary sensor', title: 'Title', hide_title: 'Hide title', show_bars: 'Rain bars (6 hours)',
        show_current: 'Current conditions', show_hourly: 'Next hours', height: 'Height (px)', zoom: 'Zoom',
        theme: 'Theme', play: 'Play the loop on load', timeline: 'Show the timeline', advanced: 'Advanced',
        lat: 'Latitude', lng: 'Longitude', addon: 'Add-on slug', url: 'Map URL',
        auto: 'Follow Home Assistant', light: 'Light', dark: 'Dark',
        timeline_layout: 'Timeline layout (small tiles)', time_format: 'Time label',
        tl_compact: 'Compact: time beside the strip, buttons below', tl_stacked: 'Stacked: time and layers on top',
        tl_row: 'Single row: buttons, time and layers together', tl_minimal: 'Minimal: only ‹ ▶ ›',
        tf_relative: 'Relative (−10 min)', tf_time: 'Time (19:40)', tf_date: 'Date and time (Dec 8, 19:40)',
        h_title: 'Empty: "Rain radar" in the HA language', h_height: 'Masonry dashboards. In a sections dashboard, resize the card instead',
        h_latlng: 'Empty: your Home location', h_addon: 'Empty: read from the summary sensor', h_url: 'Skips ingress, e.g. the add-on\'s port 8443 page' },
  he: { entity: 'חיישן סיכום', title: 'כותרת', hide_title: 'הסתר כותרת', show_bars: 'עמודות גשם (6 שעות)',
        show_current: 'תנאים נוכחיים', show_hourly: 'השעות הקרובות', height: 'גובה (פיקסלים)', zoom: 'זום',
        theme: 'ערכת נושא', play: 'הפעל את האנימציה בטעינה', timeline: 'הצג את ציר הזמן', advanced: 'מתקדם',
        lat: 'קו רוחב', lng: 'קו אורך', addon: 'מזהה התוסף', url: 'כתובת המפה',
        auto: 'לפי Home Assistant', light: 'בהיר', dark: 'כהה',
        timeline_layout: 'פריסת ציר הזמן (כרטיסים קטנים)', time_format: 'תצוגת הזמן',
        tl_compact: 'קומפקטי: הזמן ליד הפס, הכפתורים מתחת', tl_stacked: 'מוערם: הזמן והשכבות למעלה',
        tl_row: 'שורה אחת: כפתורים, זמן ושכבות יחד', tl_minimal: 'מינימלי: רק ‹ ▶ ›',
        tf_relative: 'יחסי (‎−10 דק׳)', tf_time: 'שעה (19:40)', tf_date: 'תאריך ושעה (Dec 8, 19:40)',
        h_title: 'ריק: "מכ״ם גשם" בשפת HA', h_height: 'בלוחות masonry. בלוח sections משנים את גודל הכרטיס',
        h_latlng: 'ריק: מיקום הבית', h_addon: 'ריק: נקרא מחיישן הסיכום', h_url: 'עוקף את ingress, למשל עמוד התוסף בפורט 8443' },
};

const DEFAULTS = {
  nowcast: { show_bars: true, show_current: true, show_hourly: true },
  map: { height: 240, zoom: 8, theme: 'auto', play: true, timeline: true, timeline_layout: 'compact', time_format: 'relative' },
};

// The summary sensor in this HA: the default name, else any sensor carrying the add-on's `addon` attribute.
export function findSummary(hass) {
  const st = (hass && hass.states) || {};
  if (st[DEFAULT_SUMMARY]) return DEFAULT_SUMMARY;
  return Object.keys(st).find(id => id.startsWith('sensor.') && st[id] && st[id].attributes && st[id].attributes.addon) || DEFAULT_SUMMARY;
}

// What a new card starts with: every option at its default, so the YAML shows what can be set.
export function stubConfig(kind, hass) {
  return { entity: findSummary(hass), ...DEFAULTS[kind] };
}

export function editorSchema(kind, lang = 'en') {
  const t = ED[lang] || ED.en;
  const titleRow = { type: 'grid', name: '', schema: [{ name: 'title', selector: { text: {} } }, { name: 'hide_title', selector: { boolean: {} } }] };
  if (kind === 'nowcast') {
    return [
      { name: 'entity', required: true, selector: { entity: { domain: 'sensor' } } },
      titleRow,
      { type: 'grid', name: '', schema: ['show_bars', 'show_current', 'show_hourly'].map(name => ({ name, selector: { boolean: {} } })) },
    ];
  }
  return [
    { name: 'entity', selector: { entity: { domain: 'sensor' } } },
    titleRow,
    { type: 'grid', name: '', schema: [
      { name: 'height', selector: { number: { min: 120, max: 1000, step: 10, mode: 'box', unit_of_measurement: 'px' } } },
      { name: 'zoom', selector: { number: { min: 4, max: 14, step: 1, mode: 'slider' } } },
    ] },
    { name: 'theme', selector: { select: { mode: 'dropdown', options: ['auto', 'light', 'dark'].map(value => ({ value, label: t[value] })) } } },
    { type: 'grid', name: '', schema: [{ name: 'play', selector: { boolean: {} } }, { name: 'timeline', selector: { boolean: {} } }] },
    { name: 'timeline_layout', selector: { select: { mode: 'dropdown', options: TL_LAYOUTS.map(value => ({ value, label: t['tl_' + value] })) } } },
    { name: 'time_format', selector: { select: { mode: 'dropdown', options: TIME_FORMATS.map(value => ({ value, label: t['tf_' + value] })) } } },
    { type: 'expandable', name: '', flatten: true, title: t.advanced, schema: [
      { type: 'grid', name: '', schema: [
        { name: 'lat', selector: { number: { mode: 'box', step: 'any', min: -90, max: 90 } } },
        { name: 'lng', selector: { number: { mode: 'box', step: 'any', min: -180, max: 180 } } },
      ] },
      { name: 'addon', selector: { text: {} } },
      { name: 'url', selector: { text: {} } },
    ] },
  ];
}

// Config → form values: defaults filled in, and `title: false` shown as the "Hide title" switch.
export function editorData(kind, cfg = {}) {
  const d = { ...DEFAULTS[kind], ...cfg };
  if (kind === 'map' && !d.entity) d.entity = DEFAULT_SUMMARY;
  d.hide_title = cfg.title === false;
  d.title = typeof cfg.title === 'string' ? cfg.title : '';
  return d;
}

// Form values → config. An empty title means the translated default; empty optional fields are dropped.
export function editorConfig(kind, cfg = {}, value = {}) {
  const out = { ...cfg, ...value };
  delete out.hide_title;
  if (value.hide_title) out.title = false;
  else if (typeof value.title === 'string' && value.title.trim()) out.title = value.title;
  else delete out.title;
  for (const k of ['lat', 'lng', 'addon', 'url']) {
    if (out[k] === '' || out[k] === null || out[k] === undefined || (typeof out[k] === 'number' && !Number.isFinite(out[k]))) delete out[k];
  }
  return out;
}

// ha-form is HA's lazy-loaded element: a built-in card's editor pulls it in.
async function loadHaForm() {
  if (customElements.get('ha-form')) return true;
  try {
    const helpers = await window.loadCardHelpers();
    const c = await helpers.createCardElement({ type: 'entities', entities: [] });
    if (c && c.constructor && c.constructor.getConfigElement) await c.constructor.getConfigElement();
  } catch (e) { /* fall through to waiting */ }
  return Promise.race([customElements.whenDefined('ha-form').then(() => true), new Promise(r => setTimeout(() => r(false), 5000))]);
}

if (typeof HTMLElement !== 'undefined' && typeof customElements !== 'undefined') {
  class RainRadarEditor extends HTMLElement {
    setConfig(config) { this._cfg = { ...(config || {}) }; this._update(); }
    set hass(hass) { this._hass = hass; this._update(); }
    connectedCallback() { this._update(); }
    _lang() {
      const loc = this._hass && this._hass.locale;
      return String((loc && loc.language) || (this._hass && this._hass.language) || '').startsWith('he') ? 'he' : 'en';
    }
    async _update() {
      if (!this._cfg) return;
      if (!this._form) {
        if (this._building) return;
        this._building = true;
        const ok = await loadHaForm();
        this._building = false;
        if (!ok) { this.textContent = 'Use the code editor (YAML) for this card.'; return; }
        this._form = document.createElement('ha-form');
        this._form.addEventListener('value-changed', e => {
          e.stopPropagation();
          this._cfg = editorConfig(this.constructor.kind, this._cfg, e.detail.value);
          this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this._cfg }, bubbles: true, composed: true }));
        });
        this.textContent = '';
        this.appendChild(this._form);
      }
      const lang = this._lang(), t = ED[lang], kind = this.constructor.kind;
      this._form.hass = this._hass;
      this._form.schema = editorSchema(kind, lang);
      this._form.data = editorData(kind, this._cfg);
      this._form.computeLabel = s => t[s.name] || s.name;
      this._form.computeHelper = s => ({ title: t.h_title, height: t.h_height, lat: t.h_latlng, lng: t.h_latlng, addon: t.h_addon, url: t.h_url })[s.name];
    }
  }
  class NowcastEditor extends RainRadarEditor { static get kind() { return 'nowcast'; } }
  class MapEditor extends RainRadarEditor { static get kind() { return 'map'; } }
  if (!customElements.get('rain-radar-card-editor')) customElements.define('rain-radar-card-editor', NowcastEditor);
  if (!customElements.get('rain-radar-map-card-editor')) customElements.define('rain-radar-map-card-editor', MapEditor);
}
