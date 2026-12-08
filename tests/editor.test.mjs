import test from 'node:test';
import assert from 'node:assert/strict';
import { findSummary, stubConfig, editorSchema, editorData, editorConfig } from '../rain-radar-card.js';

test('summary sensor: default name, else a sensor with the add-on attribute', () => {
  assert.equal(findSummary({ states: { 'sensor.rain_radar_summary': {} } }), 'sensor.rain_radar_summary');
  assert.equal(findSummary({ states: { 'sensor.home_rain': { attributes: { addon: 'x' } } } }), 'sensor.home_rain');
  assert.equal(findSummary(undefined), 'sensor.rain_radar_summary');
});

test('stub configs list every option at its default', () => {
  assert.deepEqual(stubConfig('nowcast', {}), { entity: 'sensor.rain_radar_summary', show_bars: true, show_current: true, show_hourly: true });
  assert.deepEqual(Object.keys(stubConfig('map', {})), ['entity', 'height', 'zoom', 'theme', 'play', 'timeline', 'timeline_layout', 'time_format']);
});

const names = schema => schema.flatMap(s => s.schema ? names(s.schema) : [s.name]);
test('schemas cover the documented options, labels localized', () => {
  assert.deepEqual(names(editorSchema('nowcast')), ['entity', 'title', 'hide_title', 'show_bars', 'show_current', 'show_hourly']);
  assert.deepEqual(names(editorSchema('map')), ['entity', 'title', 'hide_title', 'height', 'zoom', 'theme', 'play', 'timeline', 'timeline_layout', 'time_format', 'lat', 'lng', 'addon', 'url']);
  const theme = editorSchema('map', 'he').find(s => s.name === 'theme');
  assert.equal(theme.selector.select.options[2].label, 'כהה');
});

test('form data: defaults filled, title false shown as the hide switch', () => {
  const d = editorData('nowcast', { entity: 'sensor.x', show_bars: false, title: false });
  assert.equal(d.show_bars, false); assert.equal(d.show_hourly, true);
  assert.equal(d.hide_title, true); assert.equal(d.title, '');
  assert.equal(editorData('map', {}).entity, 'sensor.rain_radar_summary');
  assert.equal(editorData('map', { title: 'Radar' }).title, 'Radar');
});

test('form values back to config', () => {
  const base = { type: 'custom:rain-radar-map-card', zoom: 8 };
  assert.deepEqual(editorConfig('map', base, { ...editorData('map', base), hide_title: true }).title, false);
  const cleared = editorConfig('map', { ...base, title: 'X' }, { title: '', hide_title: false, lat: undefined, url: '' });
  assert.ok(!('title' in cleared) && !('lat' in cleared) && !('url' in cleared) && !('hide_title' in cleared));
  assert.equal(cleared.type, 'custom:rain-radar-map-card');
  assert.equal(editorConfig('map', base, { title: 'Home', lat: 31.9 }).lat, 31.9);
});
