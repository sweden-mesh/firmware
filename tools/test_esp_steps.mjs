// The written steps for updating an ESP32 board: the page's own flasher first, the esptool
// commands folded, on the page and in the FAQ, in both languages.
//   node --test tools/test_esp_steps.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../strings.js';
import '../releases.js';
import '../faq.js';

const FLASHER = 'https://meshcore.io/flasher';
const PAGE = {sv: 'Flasha via USB', en: 'Flash via USB'};
const STARTS = {sv: 'Sidan ser till att den nya versionen startar, och dina inställningar finns kvar.',
                en: 'The page makes sure the new version starts, and your settings are kept.'};
const unfolded = html => html.replace(/<details class="esptool">.*?<\/details>/gs, '');

for (const lang of ['sv', 'en']){
  const t = (key, vars) => translate(lang, key, vars);
  const steps = o => espUpdateSteps({t, flasher: FLASHER, hosted: true, serial: true, observer: false, ...o});
  const first = html => /<li>(.*?)<\/li>/s.exec(html)[1];

  test(`${lang}: the first step is the page's flasher, with no command or address`, () => {
    for (const serial of [true, false]) for (const observer of [true, false]){
      const li = first(steps({serial, observer}));
      assert.ok(li.includes(PAGE[lang]) && li.includes(STARTS[lang]), li);
      assert.doesNotMatch(li, /esptool|0x|<a /);
    }
    assert.match(first(steps({serial: false})), /Chrome/);
    assert.doesNotMatch(first(steps({})), /Chrome/);
  });

  test(`${lang}: a file the page does not serve gets a way that works without the button`, () => {
    const li = first(steps({hosted: false}));
    assert.ok(li.includes(FLASHER) && li.includes('0x10000') && !li.includes(PAGE[lang]), li);
    assert.ok(li.includes(t('how.esptool.h')), 'names the folded part');
  });

  test(`${lang}: Wi-Fi update only for an Observer`, () => {
    assert.ok(steps({observer: true}).includes('ota update'));
    assert.ok(!steps({}).includes('ota update'));
  });

  test(`${lang}: the file without extras is reached by ota switch, never by ota update from a full one`, () => {
    assert.ok(steps({observer: true, base: true}).includes('ota switch base'));
    assert.ok(!steps({observer: true}).includes('ota switch'));
    assert.ok(!steps({base: true}).includes('ota '), 'only an Observer updates over Wi-Fi');
  });

  test(`${lang}: the esptool part is folded and holds both commands`, () => {
    const html = espToolPart({t, file: 'a-lou.bin'});
    assert.match(html, /^<details class="esptool"><summary>/);
    assert.equal(unfolded(html), '');
    assert.ok(html.includes('write_flash 0x10000 a-lou.bin\nesptool.py erase_region 0xe000 0x2000<'));
  });

  test(`${lang}: the FAQ says the same, with the command folded`, () => {
    const items = Object.fromEntries(FAQ[lang].flatMap(g => g.items).map(i => [i.id, i.a]));
    const a = items['ud-5'];
    assert.ok(unfolded(a).includes(PAGE[lang]) && unfolded(a).includes(STARTS[lang]));
    assert.ok(a.includes('erase_region 0xe000 0x2000'));
    for (const [id, text] of Object.entries(items)) assert.doesNotMatch(unfolded(text), /erase_region/, id);
  });
}
