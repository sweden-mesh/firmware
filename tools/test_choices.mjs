// The board before the features (FP-5): what can be ticked on each board, and why the rest cannot.
//   node --test tools/test_choices.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../releases.js';
import {readFileSync} from 'node:fs';

const {resolve, featureChoices, featuresOf, offered} = globalThis;
const ALL = [[], ['as'], ['ar'], ['rc'], ['as', 'ar'], ['as', 'rc'], ['ar', 'rc'], ['as', 'ar', 'rc']];
const rows = (hw, lineage, mcu, forms, codes) => codes.flatMap(features => forms.map(form =>
  ({hw, lineage, base: lineage === 'core' ? 'core' : 'observer', type: 'repeater', features, mcu, form, file: `${hw}-${lineage}-${features}-${form}`})));
const co = hw => ({hw, lineage: 'core', base: 'companion', type: 'companion', features: 'co', mcu: 'esp32c3', form: 'bin', file: hw + '-co'});

// A made-up lou-24: full images, boards with every pair, and boards where less fits.
const PAIRS = ['as', 'ar', 'rc', 'asar', 'asrc', 'arrc'];
const lou24 = {tag: 'v1.19.0-lou-24', images: [
  ...rows('RAK_4631', 'core', 'nrf52840', ['uf2', 'zip'], ['asarrc']),
  ...['core', 'observer', 'gdpr'].flatMap(l => rows('Heltec_v3', l, 'esp32s3', ['bin', 'merged'], ['asarrc'])),
  ...rows('Heltec_T190', 'observer', 'esp32s3', ['bin', 'merged'], ['asarrc']),
  ...['Xiao_C3', 'Tenstar_C3_sx1262', 'Tenstar_C3_sx1268'].flatMap(hw => rows(hw, 'core', 'esp32c3', ['bin', 'merged'], PAIRS)),
  ...['wio-e5', 'RAK_3x72', 'Tiny_Relay'].flatMap(hw => rows(hw, 'core', 'stm32wle5jc', ['bin', 'hex'], ['as', 'ar', 'rc', 'asar', 'asrc'])),
  ...rows('wio-e5-mini', 'core', 'stm32wle5jc', ['bin', 'hex'], ['as', 'ar', 'asar']),
  co('Xiao_C3'), co('Heltec_v3')]};
const real = offered(JSON.parse(readFileSync(new URL('../index.json', import.meta.url))).releases);
const at = (rel, hw, f, lin = 'core', type = 'repeater') => resolve(rel, {type, lin, hw, f});
const states = r => Object.fromEntries(Object.entries(r.features).map(([f, s]) => [f, s.state]));

test('every board with every set of ticked features gives a real file or a stated reason', () => {
  let files = 0, reasons = 0;
  for (const rel of [lou24, ...real]) for (const hw of new Set(rel.images.map(i => i.hw)))
    for (const lin of LINEAGES) for (const f of ALL){
      const r = at(rel, hw, f, lin), where = [rel.tag, hw, lin, f].join(' ');
      const has = rel.images.filter(i => i.hw === hw && i.base !== 'companion');
      if (!has.length){ assert.equal(r.hw, '', where); reasons++; continue; }   // a companion-only board: "no repeater file"
      const own = has.filter(i => lineageOf(i) === r.lineage);
      assert.ok(own.length, where);
      // the lineage asked for is the one shown, unless the board lacks it, and then it says so
      if (has.some(i => lineageOf(i) === lin)) assert.equal(r.lineage, lin, where);
      else assert.match(r.lineages[lin], /^(board|release)$/, where);
      const possible = own.some(i => f.every(x => featuresOf(i.features).includes(x)));
      assert.equal(r.fits, possible || !f.length, where);
      if (!f.length) continue;                                                  // leads onward to the stock firmware
      if (possible){
        const set = own.filter(i => i.features === r.image);
        assert.ok(set.length, where);
        assert.ok(f.every(x => featuresOf(r.image).includes(x)), where);
        const mcu = set[0].mcu;
        for (const form of mcu.startsWith('esp32') ? ['bin', 'merged'] : mcu.startsWith('stm32') ? ['hex'] : ['uf2'])
          assert.ok(set.some(i => i.form === form), `${where} ${form}`);
        files++;
      } else {
        assert.ok(r.choices.length, where);                                     // never a dead end
        for (const c of r.choices) assert.ok(at(rel, hw, c, r.lineage).fits, where);
        reasons++;
      }
      // a feature is pickable exactly when a file holds it with the others, and a blocked one has a way out
      for (const x of ['as', 'ar', 'rc']){
        const st = r.features[x], some = own.some(i => featuresOf(i.features).includes(x));
        const with_ = own.some(i => [...f, x].every(y => featuresOf(i.features).includes(y)));
        if (!some) assert.match(st.state, /^(board|release)$/, where);
        else if (f.includes(x) || with_) assert.equal(st.state, 'ok', where);
        else {
          assert.equal(st.state, 'together', where);
          assert.ok(st.drop.length, where);
          for (const d of st.drop) assert.ok(at(rel, hw, [...f.filter(y => !d.includes(y)), x], r.lineage).fits, `${where} drop ${d}`);
        }
      }
    }
  assert.ok(files > 1000 && reasons > 100, `${files} files, ${reasons} reasons`);
});

test('every companion board gives a file, whatever is ticked', () => {
  for (const rel of [lou24, ...real]) for (const hw of new Set(rel.images.filter(i => i.base === 'companion').map(i => i.hw))){
    const r = at(rel, hw, ['ar'], 'gdpr', 'companion');
    assert.ok(r.type === 'companion' && r.fits && r.images.length && r.images.every(i => i.features === r.image), hw);
  }
});

test('a board with the full image: everything can be ticked, nothing to explain', () => {
  for (const f of ALL){
    const r = at(lou24, 'RAK_4631', f);
    assert.deepEqual(states(r), {as: 'ok', ar: 'ok', rc: 'ok'});
    assert.equal(r.split, false);
    if (f.length) assert.equal(r.image, 'asarrc');
  }
});

test('Xiao C3: two of three; the third says which to untick', () => {
  let r = at(lou24, 'Xiao_C3', ['ar']);
  assert.equal(r.image, 'ar');
  assert.deepEqual(states(r), {as: 'ok', ar: 'ok', rc: 'ok'});
  assert.equal(r.split, true);
  assert.deepEqual(r.most.map(s => s.join('')), ['arrc', 'asar', 'asrc']);
  r = at(lou24, 'Xiao_C3', ['ar', 'rc']);
  assert.equal(r.image, 'arrc');
  assert.deepEqual(r.features.as, {state: 'together', drop: [['rc'], ['ar']]});
  r = at(lou24, 'Xiao_C3', ['as', 'ar', 'rc']);        // ticked on another board first
  assert.deepEqual([r.fits, r.image, r.code], [false, null, 'asarrc']);
  assert.equal(r.choices.length, 3);
});

test('STM32WLE5: auto-reply and remote control exclude each other', () => {
  let r = at(lou24, 'wio-e5', ['as', 'ar']);
  assert.deepEqual(r.features.rc, {state: 'together', drop: [['ar']]});   // auto-scope may stay
  r = at(lou24, 'wio-e5', ['ar', 'rc']);
  assert.deepEqual(r.choices, [['ar'], ['rc']]);
  r = at(lou24, 'wio-e5-mini', ['rc']);
  assert.equal(r.features.rc.state, 'board');
  assert.deepEqual(r.choices, [['as', 'ar']]);
});

test('the largest set comes first, and a set within another is not listed', () => {
  assert.deepEqual(featureChoices(['rc', 'ar', 'asar'], ['asarrc'], ['ar']).most, [['as', 'ar'], ['rc']]);
});

test('a feature the release lacks is told apart from one the board lacks', () => {
  assert.deepEqual(featureChoices(['ar'], ['ar'], ['ar']).features.rc, {state: 'release'});
  assert.deepEqual(featureChoices(['ar'], ['ar', 'arrc'], ['ar']).features.rc, {state: 'board'});
});

test('the wish is kept: what a board or a release lacks comes back with the next one', () => {
  assert.equal(at(lou24, 'RAK_4631', ['ar'], 'gdpr').lineage, 'core');
  assert.equal(at(lou24, 'Heltec_v3', ['ar'], 'gdpr').lineage, 'gdpr');
  assert.equal(at(lou24, 'Heltec_T190', ['ar'], 'gdpr').lineage, 'observer');   // the nearest: Observer before core
  const noGdpr = {tag: 'x', images: lou24.images.filter(i => i.lineage !== 'gdpr')};
  assert.equal(at(noGdpr, 'Heltec_v3', ['ar'], 'gdpr').lineage, 'observer');
  assert.deepEqual(at(lou24, 'Heltec_T190', ['ar']).lineages, {core: 'board', observer: 'ok', gdpr: 'board'});
  assert.deepEqual(at(lou24, '', ['ar'], 'gdpr').lineages, {core: 'ok', observer: 'ok', gdpr: 'ok'});
  assert.equal(at(lou24, 'Xiao_C3', [], 'core', 'companion').type, 'companion');
  assert.deepEqual([at(lou24, 'RAK_4631', [], 'core', 'companion').hw, at(lou24, 'RAK_4631', []).hw], ['', 'RAK_4631']);
  const old = {tag: 'v1.18.0-lou-15', images: rows('RAK_4631', 'core', 'nrf52840', ['uf2'], ['ar'])};
  assert.deepEqual([at(old, 'RAK_4631', [], 'core', 'companion').type, at(old, 'RAK_4631', []).companions], ['repeater', false]);
});

test('no release: nothing to choose and no error', () => {
  const r = at(null, 'RAK_4631', ['ar']);
  assert.deepEqual([r.hw, r.boards, r.fits, r.choices], ['', [], false, []]);
});

// A made-up lou-25: every board also has base, the file with none of the three features (LOU-BASE-3).
const lou25 = {tag: 'v1.19.0-lou-25', images: [...lou24.images, ...[...new Set(lou24.images.filter(i => i.base !== 'companion')
  .map(i => [i.hw, i.lineage, i.mcu].join(' ')))].flatMap(k => { const [hw, lin, mcu] = k.split(' '); return rows(hw, lin, mcu, ['bin'], ['base']); })]};

test('nothing ticked gives the file without the features, on every board and base firmware that has one', () => {
  for (const {hw, lineage} of lou25.images.filter(i => i.features === 'base')){
    const r = at(lou25, hw, [], lineage);
    assert.deepEqual([r.plain, r.image, r.code, r.fits], [true, 'base', '', true], hw + ' ' + lineage);
    assert.ok(r.images.some(i => i.features === r.image), hw);
  }
  // before lou-25 there is none, and the page leads to the firmware it is built on
  assert.deepEqual([at(lou24, 'RAK_4631', []).plain, at(lou24, 'RAK_4631', []).image], [false, '']);
  assert.equal(at(lou25, 'Xiao_C3', [], 'core', 'companion').plain, undefined);
});

test('the letters of base are no features: a ticked feature never gives the base file', () => {
  assert.deepEqual(featuresOf('base'), []);
  for (const hw of new Set(lou25.images.filter(i => i.base !== 'companion').map(i => i.hw))) for (const f of ALL.slice(1)){
    const a = at(lou24, hw, f), b = at(lou25, hw, f);
    assert.notEqual(b.image, 'base', hw + ' ' + f);
    assert.deepEqual([b.image, b.fits, b.choices, b.most, b.split, states(b)], [a.image, a.fits, a.choices, a.most, a.split, states(a)], hw + ' ' + f);
  }
  // auto-scope ticked where only base and another feature exist: no file, and it says so
  const odd = {tag: 'x', images: rows('B', 'core', 'esp32c3', ['bin'], ['base', 'ar'])};
  assert.deepEqual([at(odd, 'B', ['as']).fits, at(odd, 'B', ['as']).image], [false, null]);
});
