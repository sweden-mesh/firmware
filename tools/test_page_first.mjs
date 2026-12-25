// The same way first for every board the page can flash (FLASH-8): its own button, then the rest.
//   node --test tools/test_page_first.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../strings.js';
import '../releases.js';

const PAGE = {sv: 'Flasha via USB', en: 'Flash via USB'};
const BOARDS = [['how.nrf.page', 'how.nrf.or'], ['how.espnew.page', 'how.espnew.or']];

for (const lang of ['sv', 'en']) for (const [step, other] of BOARDS){
  const t = (key, vars) => translate(lang, key, vars);
  const first = o => pageFirst({t, step, other, can: true, hosted: true, ...o});

  test(`${lang} ${step}: the page's button, then a heading for the other way`, () => {
    const html = first({});
    assert.ok(html.includes(t(step)) && t(step).includes(PAGE[lang]), html);
    assert.ok(html.indexOf(t(step)) < html.indexOf(`<h4>${t(other)}</h4>`), html);
    assert.doesNotMatch(html, /Chrome/);
  });

  test(`${lang} ${step}: a browser that cannot reach the port is sent to one that can`, () => {
    const html = first({can: false});
    assert.match(html, /Chrome.*Edge/);
    assert.ok(html.includes(PAGE[lang]) && !html.includes(t(step)) && html.includes(t(other)), html);
  });

  test(`${lang} ${step}: a file the page does not serve promises nothing`, () => {
    assert.equal(first({can: false, hosted: false}), '');
  });
}

test('a new install says that settings and identity are erased', () => {
  assert.match(translate('sv', 'how.espnew.page'), /raderas först.*identitet/);
  assert.match(translate('en', 'how.espnew.page'), /erased first.*identity/);
});

test('a board the page cannot flash is named', () => {
  for (const lang of ['sv', 'en']) assert.ok(translate(lang, 'how.nopage', {chip: 'STM32'}).includes('STM32'));
});
