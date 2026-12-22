// Testy przekierowania starych linków do aplikacji (src/scripts/app-redirect.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../src/scripts/app-redirect.js', import.meta.url), 'utf8');
const ctx = {};
vm.runInNewContext(code, ctx);
const APP = 'https://app.potentiostat.wavecross.eu';
const target = (pathname, search = '', hash = '') => ctx.appRedirectTarget({ pathname, search, hash }, APP);

test('?demo idzie do aplikacji z tym samym parametrem', () => {
  assert.equal(target('/', '?demo'), `${APP}/?demo`);
});

test('inne parametry aplikacji i kotwica zostają zachowane', () => {
  assert.equal(target('/', '?demo&lang=pl', '#x'), `${APP}/?demo&lang=pl#x`);
  assert.equal(target('/', '?foo=1'), `${APP}/?foo=1`);
});

test('#licenses idzie do aplikacji', () => {
  assert.equal(target('/', '', '#licenses'), `${APP}/#licenses`);
});

test('/en/?demo też idzie do głównej strony aplikacji', () => {
  assert.equal(target('/en/', '?demo'), `${APP}/?demo`);
});

test('stare pliki aplikacji (404) idą pod ten sam adres w aplikacji', () => {
  assert.equal(target('/firmware/latest.json'), `${APP}/firmware/latest.json`);
  assert.equal(target('/assets/index-abc.js'), `${APP}/assets/index-abc.js`);
});

test('strona produktu bez parametrów zostaje', () => {
  assert.equal(target('/'), null);
  assert.equal(target('/en/'), null);
  assert.equal(target('/', '?'), null);
});

test('kotwice strony produktu zostają', () => {
  assert.equal(target('/', '', '#faq'), null);
  assert.equal(target('/en/', '', '#price'), null);
});

test('parametry reklam i mediów społecznościowych nie przekierowują', () => {
  for (const q of ['?fbclid=abc', '?utm_source=x&utm_medium=y', '?gclid=1', '?srsltid=z', '?ref=hn']) {
    assert.equal(target('/', q), null, q);
  }
});

test('parametry kampanii i źródła wejścia z GoatCountera nie przekierowują', () => {
  for (const q of ['?utm_campaign=zima&utm_source=newsletter', '?campaign=zima', '?source=forum', '?src=qr', '?ref=hn&utm_medium=post']) {
    assert.equal(target('/', q), null, q);
    assert.equal(target('/en/', q), null, `/en/${q}`);
  }
});

test('parametr aplikacji obok parametru reklamy nadal przekierowuje', () => {
  assert.equal(target('/', '?utm_source=x&demo'), `${APP}/?utm_source=x&demo`);
});

test('zepsute kodowanie nie wywraca skryptu', () => {
  assert.equal(target('/', '?%E0%A4%A=1'), `${APP}/?%E0%A4%A=1`);
});

test('nieznana ścieżka bez parametrów zostaje na 404 strony produktu', () => {
  assert.equal(target('/nie-ma-takiej'), null);
});
