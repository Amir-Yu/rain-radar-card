import test from 'node:test';
import assert from 'node:assert/strict';
import { isSafeMapUrl, addonSlugOf, mapParams, mapUrl, openIngress, ingressCookie } from '../rain-radar-card.js';

const hass = (over = {}) => ({
  config: { latitude: 32.0853, longitude: 34.7818 },
  themes: { darkMode: false },
  states: { 'sensor.rain_radar_summary': { state: 'x', attributes: { addon: 'a0d7b954_israeli_weather' } } },
  ...over,
});

test('addon slug: option wins, else the summary sensor attribute, else null', () => {
  assert.equal(addonSlugOf(hass(), {}), 'a0d7b954_israeli_weather');
  assert.equal(addonSlugOf(hass(), { addon: 'local_israeli_weather' }), 'local_israeli_weather');
  assert.equal(addonSlugOf(hass({ states: {} }), {}), null);
  assert.equal(addonSlugOf(hass({ states: { 'sensor.other': { attributes: { addon: 'z' } } } }), { entity: 'sensor.other' }), 'z');
});

test('map params: viewer mode, Home centre, HA theme, defaults', () => {
  const p = mapParams(hass(), {});
  assert.equal(p.get('embed'), '1');
  assert.equal(p.get('controls'), '0');
  assert.equal(p.get('tools'), '0');
  assert.equal(p.get('theme'), 'light');
  assert.equal(p.get('play'), '1');
  assert.equal(p.get('lat'), '32.0853');
  assert.equal(p.get('lng'), '34.7818');
  assert.equal(p.get('zoom'), '8');
  assert.equal(p.get('timeline'), null);
  assert.equal(mapParams(hass({ themes: { darkMode: true } }), {}).get('theme'), 'dark');
  assert.equal(mapParams(hass({ themes: { darkMode: true } }), { theme: 'light' }).get('theme'), 'light');
});

test('map params: card options override Home and defaults', () => {
  const p = mapParams(hass(), { lat: 31.77, lng: 35.21, zoom: 10, play: false, timeline: false });
  assert.equal(p.get('lat'), '31.7700');
  assert.equal(p.get('zoom'), '10');
  assert.equal(p.get('play'), '0');
  assert.equal(p.get('timeline'), '0');
  assert.equal(mapParams(hass({ config: {} }), {}).get('lat'), null, 'no centre when Home is unknown');
  assert.equal(mapParams(hass(), { lat: 'abc' }).get('lat'), '32.0853', 'bad option falls back to Home');
});

test('map url: ingress base, and params already in url: win', () => {
  const u = mapUrl('/api/hassio_ingress/TOKEN/', hass(), {});
  assert.ok(u.startsWith('/api/hassio_ingress/TOKEN/?embed=1&'));
  const v = new URL(mapUrl('https://ha.example:8443/?zoom=11&city=3', hass(), {}));
  assert.equal(v.searchParams.get('zoom'), '11');
  assert.equal(v.searchParams.get('city'), '3');
  assert.equal(v.searchParams.get('embed'), '1');
});

test('openIngress: new per-add-on commands', async () => {
  const calls = [];
  const ws = async m => {
    calls.push(m);
    if (m.type === 'supervisor/ingress/info') return { slug: m.slug, ingress_url: '/api/hassio_ingress/T/' };
    if (m.type === 'supervisor/ingress/session') return { session: 'S1' };
    if (m.type === 'supervisor/ingress/validate_session') return null;
    throw new Error('unexpected ' + m.type);
  };
  const ing = await openIngress(ws, 'abc_israeli_weather');
  assert.equal(ing.url, '/api/hassio_ingress/T/');
  assert.equal(ing.session, 'S1');
  await ing.keep('S1');
  assert.deepEqual(calls.map(c => c.type), ['supervisor/ingress/info', 'supervisor/ingress/session', 'supervisor/ingress/validate_session']);
  assert.equal(calls[0].slug, 'abc_israeli_weather');
  assert.equal(calls[2].session, 'S1');
});

test('openIngress: older HA falls back to the supervisor/api passthrough', async () => {
  const calls = [];
  const ws = async m => {
    calls.push(m);
    if (m.type !== 'supervisor/api') throw { code: 'unknown_command', message: 'Unknown command.' };
    if (m.endpoint === '/addons/abc/info') return { ingress_url: '/api/hassio_ingress/T/' };
    if (m.endpoint === '/ingress/session') return { session: 'S2' };
    if (m.endpoint === '/ingress/validate_session') return null;
    throw new Error('unexpected ' + m.endpoint);
  };
  const ing = await openIngress(ws, 'abc');
  assert.equal(ing.session, 'S2');
  await ing.keep('S2');
  assert.deepEqual(calls.at(-1), { type: 'supervisor/api', endpoint: '/ingress/validate_session', method: 'post', data: { session: 'S2' } });
});

test('openIngress: both routes refused reports the first error', async () => {
  const ws = async m => { throw m.type === 'supervisor/api' ? { code: 'unauthorized', message: 'admin' } : { code: 'unauthorized', message: 'panel is admin-only' }; };
  await assert.rejects(openIngress(ws, 'abc'), e => e.message === 'panel is admin-only');
});

test('ingress cookie', () => {
  assert.equal(ingressCookie('S', true), 'ingress_session=S;path=/api/hassio_ingress/;SameSite=Strict;Secure');
  assert.equal(ingressCookie('S', false), 'ingress_session=S;path=/api/hassio_ingress/;SameSite=Strict');
});

test('map card registers and needs no entity', async () => {
  globalThis.HTMLElement = class { attachShadow() { this.shadowRoot = { innerHTML: '', querySelector: () => null }; return this.shadowRoot; } };
  const reg = {};
  globalThis.customElements = { get: n => reg[n], define: (n, c) => { reg[n] = c; } };
  globalThis.window = {};
  await import('../rain-radar-card.js?mapreg');
  const El = reg['rain-radar-map-card'];
  assert.ok(El);
  assert.ok(reg['rain-radar-card'], 'the nowcast card is still there');
  const el = new El();
  el.setConfig({});
  assert.deepEqual(El.getStubConfig({ states: {} }),
    { entity: 'sensor.rain_radar_summary', height: 240, zoom: 8, theme: 'auto', play: true, timeline: true,
      timeline_layout: 'compact', time_format: 'relative' });
  assert.ok(reg['rain-radar-map-card-editor'] && reg['rain-radar-card-editor'], 'both editors registered');
  assert.equal(typeof El.getConfigElement, 'function');
  assert.ok(window.customCards.every(c => c.preview === true), 'card picker shows a live preview');
  assert.equal(el.getCardSize(), 6);
  assert.ok(window.customCards.some(c => c.type === 'rain-radar-map-card'));
});

test('map params: timeline layout and time label pass through, unknown values dropped', () => {
  const p = mapParams(hass(), { timeline_layout: 'stacked', time_format: 'time' });
  assert.equal(p.get('tl'), 'stacked'); assert.equal(p.get('time'), 'time');
  const q = mapParams(hass(), { timeline_layout: 'huge', time_format: 'x' });
  assert.equal(q.has('tl'), false); assert.equal(q.has('time'), false);
});

test('addon slug: anything that is not a plain slug is refused', () => {
  for (const bad of ['../x', 'a/b', '.hidden', 'a b', 'x?y=1'])
    assert.equal(addonSlugOf(hass(), { addon: bad }), null, bad);
  assert.equal(addonSlugOf(hass({ states: { 'sensor.rain_radar_summary': { attributes: { addon: '../evil' } } } }), {}), null);
});

test('map url option: only http(s) or a local path', () => {
  for (const ok of ['https://ha.example:8443/', 'http://192.168.1.5:8002/', '/api/hassio_ingress/T/', '/local/map.html'])
    assert.equal(isSafeMapUrl(ok), true, ok);
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', '//evil.com/', '/\\evil.com', 'ftp://x', 'https://', ' javascript:x', ''])
    assert.equal(isSafeMapUrl(bad), false, bad);
});
