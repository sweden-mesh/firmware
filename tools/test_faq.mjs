// The FAQ: both languages have the same sections and the same questions, by id, in the same order,
// every id is unique, and no answer is empty.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../faq.js';

const ids = lang => FAQ[lang].map(g => g.items.map(i => i.id));

test('both languages hold the same questions in the same order', () => {
  assert.deepEqual(ids('sv'), ids('en'));
});

test('every id is unique and every question has an answer', () => {
  const all = ids('en').flat();
  assert.equal(new Set(all).size, all.length);
  for (const lang of ['sv', 'en']) for (const g of FAQ[lang]) {
    assert.ok(g.h.trim());
    for (const i of g.items) { assert.ok(i.q.trim(), i.id); assert.ok(i.a.trim(), i.id); }
  }
});
