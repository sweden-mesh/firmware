// Which releases the page offers.
//   node --test tools/test_releases.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../releases.js';
import {readFileSync} from 'node:fs';

const {offered, imageCode, boardCodes, lineageOf, lineageImages, repeaterLineages, notesUrl, hostedUrl} = globalThis;
const rel = (tag, published, more = {}) => ({tag, published, prerelease: false, images: [], ...more});
const pre = (tag, published) => rel(tag, published, {prerelease: true});
const tags = list => list.map(r => r.tag);

// A pre-release above two full releases and an old pre-release, as index.json lists them.
const LIST = [
  pre('v1.18.0-lou-20rc', '2026-11-24T10:00:00Z'),
  rel('v1.18.0-lou-18', '2026-11-16T16:18:05Z'),
  rel('v1.18.0-lou-17', '2026-11-15T19:31:55Z'),
  pre('v1.17.1-lou-14', '2026-10-12T06:26:01Z'),
];

test('a pre-release or a draft is never offered', () => {
  assert.deepEqual(tags(offered(LIST)), ['v1.18.0-lou-18', 'v1.18.0-lou-17']);
  const draft = rel('v1.18.0-lou-19', '2026-11-26T10:00:00Z', {draft: true});
  assert.deepEqual(tags(offered([draft, ...LIST])), ['v1.18.0-lou-18', 'v1.18.0-lou-17']);
  assert.deepEqual(offered([pre('v1.18.0-lou-20rc', '2026-11-24T10:00:00Z')]), []);
  assert.deepEqual(offered([]), []);
});

test('the newest full release comes first, whatever the order of the list', () => {
  assert.equal(offered([...LIST].reverse())[0].tag, 'v1.18.0-lou-18');
  assert.equal(LIST[0].tag, 'v1.18.0-lou-20rc');   // the list given is left as it was
});

test('an Observer board is offered the full image when the release has no exact one', () => {
  const img = (base, features) => ({base, features, hw: 'Board'});
  const lou20 = [img('observer', 'ar'), img('observer', 'rc'), img('observer', 'arrc'), img('core', 'ar'), img('core', 'rc'), img('core', 'arrc')];
  const lou21 = [img('observer', 'arrc'), img('core', 'ar'), img('core', 'rc'), img('core', 'arrc')];
  for (const code of ['ar', 'rc', 'arrc']) assert.equal(imageCode(lou20, 'observer', code), code);   // three images: the exact one
  for (const code of ['ar', 'rc', 'arrc']) assert.equal(imageCode(lou21, 'observer', code), 'arrc'); // one image: the full one
  for (const code of ['ar', 'rc', 'arrc']) assert.equal(imageCode(lou21, 'core', code), code);       // no Wi-Fi: always the exact one
  assert.equal(imageCode(lou21, 'observer', ''), '');                  // nothing ticked: no image of ours, as before
  assert.equal(imageCode([img('core', 'ar')], 'observer', 'ar'), 'ar'); // a release with no Observer image at all: nothing is invented
  assert.equal(imageCode(undefined, 'observer', 'rc'), 'rc');
});

test('from lou-22 every board is offered the one image that holds what is ticked', () => {
  const img = (base, features) => ({base, features, hw: 'Board'});
  const lou22 = [img('observer', 'asarrc'), img('core', 'asarrc')];
  for (const base of ['observer', 'core'])
    for (const code of ['as', 'ar', 'rc', 'asar', 'asrc', 'arrc', 'asarrc'])
      assert.equal(imageCode(lou22, base, code), 'asarrc');
  // The STM32WLE5 boards: 'asar' and 'asrc' only; the smaller image that holds the ticked ones.
  const small = [img('core', 'asar'), img('core', 'asrc')];
  assert.equal(imageCode(small, 'core', 'ar'), 'asar');
  assert.equal(imageCode(small, 'core', 'rc'), 'asrc');
  assert.equal(imageCode(small, 'core', 'as'), 'asar');               // both hold it: the first by name
  assert.equal(imageCode(small, 'core', 'arrc'), 'arrc');             // none holds both: nothing invented
  // Fewest features first: a release with 'arrc' and 'asarrc' offers 'arrc' for 'ar'.
  assert.equal(imageCode([img('core', 'asarrc'), img('core', 'arrc')], 'core', 'ar'), 'arrc');
  // The other base's images never count.
  assert.equal(imageCode([img('core', 'asarrc')], 'observer', 'ar'), 'ar');
});


test('lou-22: each board is offered its own image, the STM32WLE5 boards included', () => {
  const img = (hw, features) => ({hw, base: 'core', features});
  const lou22 = [img('wio-e5', 'asar'), img('wio-e5', 'asrc'), img('wio-e5-mini', 'asar'),
                 img('RAK_4631', 'asarrc'), img('Xiao_nrf52', 'asarrc')];
  const map = code => Object.fromEntries(boardCodes(lou22, 'core', code));
  assert.deepEqual(map('ar'), {'wio-e5': 'asar', 'wio-e5-mini': 'asar', RAK_4631: 'asarrc', Xiao_nrf52: 'asarrc'});
  assert.deepEqual(map('rc'), {'wio-e5': 'asrc', RAK_4631: 'asarrc', Xiao_nrf52: 'asarrc'});   // the mini has no rc
  assert.deepEqual(map('arrc'), {RAK_4631: 'asarrc', Xiao_nrf52: 'asarrc'});                  // no STM32WLE5 image holds both
  assert.deepEqual(map(''), {});
});

test('lou-21 boards keep the image they had', () => {
  const lou21 = [{hw: 'Heltec_v3', base: 'observer', features: 'arrc'}, {hw: 'RAK_4631', base: 'core', features: 'ar'},
                 {hw: 'RAK_4631', base: 'core', features: 'rc'}, {hw: 'RAK_4631', base: 'core', features: 'arrc'}];
  assert.deepEqual(Object.fromEntries(boardCodes(lou21, 'observer', 'ar')), {Heltec_v3: 'arrc'});
  assert.deepEqual(Object.fromEntries(boardCodes(lou21, 'core', 'ar')), {RAK_4631: 'ar'});
});

// L24-46: the lineage choice. A fixture index with a lou-24 row over the three repositories
// (core, Observer, gdpr) and the old lou-22 from MeshCore-lou without lineage-specific rows.
const FIX = JSON.parse(readFileSync(new URL('fixtures/index-lineages.json', import.meta.url)));
const [lou24, lou22] = FIX.releases;
const file = (rel, lineage, hw, form) => {
  const mine = lineageImages(rel.images, lineage);
  const base = lineage === 'core' ? 'core' : 'observer';
  const code = boardCodes(mine, base, 'ar').get(hw);
  return (mine.find(i => i.hw === hw && i.base === base && i.features === code && i.form === form) || {});
};

test('each lineage is offered its own image, from its own repository', () => {
  assert.deepEqual(repeaterLineages(lou24.images), ['core', 'observer', 'gdpr']);
  assert.equal(file(lou24, 'core', 'Heltec_v3', 'bin').repo, 'sweden-mesh/MeshCore-lou-core');
  assert.equal(file(lou24, 'observer', 'Heltec_v3', 'bin').repo, 'sweden-mesh/MeshCore-lou-observer');
  assert.equal(file(lou24, 'gdpr', 'Heltec_v3', 'bin').repo, 'sweden-mesh/MeshCore-lou-gdpr');
  // Observer and gdpr images carry the same file name: only the lineage tells them apart.
  assert.equal(file(lou24, 'gdpr', 'Heltec_v3', 'bin').file, file(lou24, 'observer', 'Heltec_v3', 'bin').file);
  assert.notEqual(file(lou24, 'gdpr', 'Heltec_v3', 'bin').url, file(lou24, 'observer', 'Heltec_v3', 'bin').url);
  // An Observer or gdpr board list never holds a core-only board.
  assert.deepEqual([...boardCodes(lineageImages(lou24.images, 'gdpr'), 'observer', 'ar').keys()], ['Heltec_v3']);
  assert.deepEqual([...boardCodes(lineageImages(lou24.images, 'core'), 'core', 'ar').keys()].sort(), ['Heltec_v3', 'RAK_4631']);
});

test('an old release keeps its core and Observer images, and has no gdpr', () => {
  assert.deepEqual(repeaterLineages(lou22.images), ['core', 'observer']);
  assert.equal(file(lou22, 'observer', 'Heltec_v3', 'bin').repo, 'sweden-mesh/MeshCore-lou');
  assert.equal(file(lou22, 'gdpr', 'Heltec_v3', 'bin').file, undefined);
  // An index from before L24-45 has no lineage field: the base decides.
  assert.equal(lineageOf({base: 'observer'}), 'observer');
  assert.equal(lineageOf({base: 'core'}), 'core');
  assert.equal(lineageOf({base: 'companion'}), 'core');
  assert.equal(lineageOf({base: 'observer', lineage: 'gdpr'}), 'gdpr');
  assert.deepEqual(repeaterLineages([{base: 'companion', lineage: 'core'}]), []);
});

test('the release notes link goes to the repository the file came from', () => {
  assert.equal(notesUrl(lou24, file(lou24, 'gdpr', 'Heltec_v3', 'bin')), 'https://github.com/sweden-mesh/MeshCore-lou-gdpr/releases/tag/v1.19.0-lou-24');
  assert.equal(notesUrl(lou24, file(lou24, 'core', 'RAK_4631', 'uf2')), 'https://github.com/sweden-mesh/MeshCore-lou-core/releases/tag/v1.19.0-lou-24');
  assert.equal(notesUrl(lou22, file(lou22, 'core', 'RAK_4631', 'uf2')), lou22.url);
  assert.equal(notesUrl({url: 'u'}, {repo: 'x'}), 'u');   // a row without sources (old index)
});

test('each lineage flashes from its own folder, so Observer and gdpr files of one name both work', () => {
  const at = (lineage, form) => hostedUrl(lou24, file(lou24, lineage, 'Heltec_v3', form));
  assert.equal(at('core', 'bin'), 'fw/core/v1.19.0-lou-24/Heltec_v3_repeater-1.19.0-lou-24-asarrc.bin');
  assert.equal(at('observer', 'bin'), 'fw/observer/v1.19.0-lou-24/Heltec_v3_observer_mqtt-1.19.0-lou-24-asarrc.bin');
  assert.equal(at('gdpr', 'bin'), 'fw/gdpr/v1.19.0-lou-24/Heltec_v3_observer_mqtt-1.19.0-lou-24-asarrc.bin');
  assert.equal(at('gdpr', 'merged'), 'fw/gdpr/v1.19.0-lou-24/Heltec_v3_observer_mqtt-1.19.0-lou-24-asarrc-merged.bin');
  // every served image of the fixture has a path of its own
  const served = lou24.images.filter(i => hostedUrl(lou24, i));
  assert.equal(new Set(served.map(i => hostedUrl(lou24, i))).size, served.length);
  assert.equal(served.filter(i => i.mcu.startsWith('esp32')).length, 6);
  // a release not hosted here flashes nothing
  assert.equal(hostedUrl(lou22, file(lou22, 'observer', 'Heltec_v3', 'bin')), null);
  // an image of a lineage repository without a path is not served (an index from before L24-57)
  assert.equal(hostedUrl(lou24, {...file(lou24, 'gdpr', 'Heltec_v3', 'bin'), path: undefined}), null);
});

test('an index from before the repositories flashes from the release folder, as before', () => {
  const old = {tag: 'v1.19.0-lou-22', hosted: 'fw/v1.19.0-lou-22/'};
  assert.equal(hostedUrl(old, {file: 'a.bin', base: 'observer'}), 'fw/v1.19.0-lou-22/a.bin');
  assert.equal(hostedUrl({...old, hosted: null}, {file: 'a.bin'}), null);
});
