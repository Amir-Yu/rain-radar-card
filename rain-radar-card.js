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
    static getStubConfig() { return { entity: 'sensor.rain_radar_summary' }; }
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
  if (!window.customCards.some(c => c.type === 'rain-radar-card')) window.customCards.push({ type: 'rain-radar-card', name: 'Rain Radar', description: 'Rain nowcast from sensor.rain_radar_summary', documentationURL: 'https://github.com/Amir-Yu/rain-radar-card' });
}
