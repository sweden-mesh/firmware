// Which releases the page offers.
//   node --test tools/test_releases.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../releases.js';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const {offered, imageCode, resolve, lineageOf, lineageImages, repeaterLineages, notesUrl, hostedUrl, servedIn} = globalThis;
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


// L24-46: the lineage choice. A fixture index with a lou-24 row over the three repositories
// (core, Observer, gdpr) and the old lou-22 from MeshCore-lou without lineage-specific rows.
const FIX = JSON.parse(readFileSync(new URL('fixtures/index-lineages.json', import.meta.url)));
const [lou24, lou22] = FIX.releases;
const file = (rel, lineage, hw, form) => {
  const r = resolve(rel, {type: 'repeater', lin: lineage, hw, f: ['ar']});
  if (r.lineage !== lineage) return {};
  return r.images.find(i => i.features === r.image && i.form === form) || {};
};

test('each lineage is offered its own image, from its own repository', () => {
  assert.deepEqual(repeaterLineages(lou24.images), ['core', 'observer', 'gdpr']);
  assert.equal(file(lou24, 'core', 'Heltec_v3', 'bin').repo, 'sweden-mesh/MeshCore-lou-core');
  assert.equal(file(lou24, 'observer', 'Heltec_v3', 'bin').repo, 'sweden-mesh/MeshCore-lou-observer');
  assert.equal(file(lou24, 'gdpr', 'Heltec_v3', 'bin').repo, 'sweden-mesh/MeshCore-lou-gdpr');
  // Observer and gdpr images carry the same file name: only the lineage tells them apart.
  assert.equal(file(lou24, 'gdpr', 'Heltec_v3', 'bin').file, file(lou24, 'observer', 'Heltec_v3', 'bin').file);
  assert.notEqual(file(lou24, 'gdpr', 'Heltec_v3', 'bin').url, file(lou24, 'observer', 'Heltec_v3', 'bin').url);
  // A core-only board has no Observer or gdpr choice.
  assert.deepEqual(resolve(lou24, {type: 'repeater', lin: 'gdpr', hw: 'RAK_4631', f: ['ar']}).lineages, {core: 'ok', observer: 'board', gdpr: 'board'});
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

test('an ESP32 program is cut out of its merged file, every other image is a file of its own', () => {
  for (const lineage of ['core', 'observer', 'gdpr']){
    const at = form => servedIn(lou24, file(lou24, lineage, 'Heltec_v3', form));
    assert.equal(at('bin').url, hostedUrl(lou24, file(lou24, lineage, 'Heltec_v3', 'merged')));
    assert.equal(at('bin').from, 0x10000);
    assert.deepEqual(at('merged'), {url: at('bin').url, from: 0});
  }
  const img = {file: 'a.bin', form: 'bin', mcu: 'esp32s3', repo: 'r', lineage: 'core', path: 'fw/core/a.bin'};
  const whole = {...img, file: 'a-merged.bin', form: 'merged', path: 'fw/core/a-merged.bin'};
  const release = images => ({hosted: 'fw/x/', images});
  const own = {url: 'fw/core/a.bin', from: 0};
  assert.deepEqual(servedIn(release([img, whole]), img), {url: whole.path, from: 0x10000});
  assert.deepEqual(servedIn(release([img]), img), own);
  assert.deepEqual(servedIn(release([img, {...whole, lineage: 'gdpr'}]), img), own);
  assert.deepEqual(servedIn(release([img, {...whole, repo: 'other'}]), img), own);
  assert.deepEqual(servedIn(release([img, {...whole, file: 'b-merged.bin'}]), img), own);
  // only an ESP32 has such a pair, whatever the names say
  assert.deepEqual(servedIn(release([{...img, mcu: 'rp2350'}, whole]), {...img, mcu: 'rp2350'}), own);
  const nrf = {...img, file: 'a.zip', form: 'zip', mcu: 'nrf52840', path: 'fw/core/a.zip'};
  assert.deepEqual(servedIn(release([nrf, whole]), nrf), {url: nrf.path, from: 0});
});

test('the page asks for no file that the deploy takes away, and the flash button uses servedIn', () => {
  // The same rule twice: twice() in tools/host_images.py and servedIn(). Here on every hosted image of the
  // fixture, and of lou-24 in the real index, which has the companions too.
  const here = p => fileURLToPath(new URL(p, import.meta.url));
  for (const file of ['fixtures/index-lineages.json', '../index.json']){
    const release = JSON.parse(readFileSync(here(file), 'utf8')).releases.find(r => r.tag === lou24.tag);
    const gone = new Set(JSON.parse(execFileSync('python3', ['-c',
      'import json, sys; sys.path.insert(0, sys.argv[1]); from host_images import twice; ' +
      'print(json.dumps([p for p, _ in twice(json.load(open(sys.argv[2])), sys.argv[3])]))',
      here('.'), here(file), lou24.tag], {encoding: 'utf8'})));
    assert.ok(gone.size >= 3);
    for (const img of release.images.filter(i => hostedUrl(release, i))){
      const {url, from} = servedIn(release, img);
      assert.ok(!gone.has(url), url);
      assert.equal(from > 0, gone.has(hostedUrl(release, img)), img.file);
    }
    if (file === '../index.json')
      assert.ok([...gone].some(p => p.includes('companion')), 'companions are in the real index');
  }
  assert.match(readFileSync(here('../index.html'), 'utf8'), /img, \.\.\.servedIn\(release, img\), t,/);
});
