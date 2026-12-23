// What a file lacks on a board where all does not fit (FP-6).
//   node --test tools/test_left_out.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../strings.js';
import '../releases.js';

const t = lang => k => globalThis.STRINGS[lang][k] ?? k;
const PARTS = ['get-config', 'at', 'trigger', 'retx', 'filter', 'mesh-clock', 'ladder', 'upkeep'];

test('a whole image says nothing', () => {
  for (const parts of [undefined, []]) assert.equal(leftOutPart({t: t('sv'), parts}), '');
});

test('every part the builds can leave out has a text in both languages', () => {
  for (const lang of ['sv', 'en']) for (const p of PARTS) {
    const html = leftOutPart({t: t(lang), parts: [p]});
    assert.ok(html.includes(globalThis.STRINGS[lang]['part.' + p]), `${lang} ${p}`);
  }
});

test('the battery cut-off is a warning before the list, not a line in it', () => {
  const html = leftOutPart({t: t('sv'), parts: ['retx', 'upkeep']});
  assert.ok(html.startsWith('<p class="note holds">Filen saknar batteriskyddet'), html);
  assert.equal(html.match(/<li>/g).length, 1);
  assert.ok(!leftOutPart({t: t('sv'), parts: ['upkeep']}).includes('<ul'), 'no empty list');
  assert.ok(!leftOutPart({t: t('sv'), parts: ['retx']}).includes('class="note'), 'no warning without it');
});

test('a part this page does not know is named, and cannot carry markup', () => {
  assert.ok(leftOutPart({t: t('en'), parts: ['new-part']}).includes('<li><code>new-part</code></li>'));
  assert.ok(!leftOutPart({t: t('en'), parts: ['<img src=x>']}).includes('<img'));
});

test('the result shows it for the file offered', () => {
  assert.match(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /leftOutPart\(\{t, parts: img\.left_out\}\)/);
});
