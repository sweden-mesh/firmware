// Checks the flasher's pure parts against a merged image:
//   node tools/test_flasher.mjs [<a -merged.bin of the hosted release>]
// Without one (node --test tools/*.mjs), against a made image holding the 16 MB table of the
// lou ESP32-S3 builds, which is all these checks read of it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chipName, parsePartitions, updatePlan, mergedNeeds, sha256, fetchImage} from '../flasher.js';
import '../strings.js';

const t = (key, vars) => globalThis.translate('sv', key, vars);

function madeImage(){
  const image = new Uint8Array(0x8000 + 0xc00).fill(0xff);
  const view = new DataView(image.buffer);
  [['nvs', 1, 2, 0x9000, 0x5000], ['otadata', 1, 0, 0xe000, 0x2000], ['app0', 0, 0x10, 0x10000, 0x640000],
   ['app1', 0, 0x11, 0x650000, 0x640000], ['spiffs', 1, 0x82, 0xc90000, 0x360000],
   ['coredump', 1, 3, 0xff0000, 0x10000]].forEach(([label, type, subtype, offset, size], n) => {
    const o = 0x8000 + 32 * n;
    image.fill(0, o, o + 32);
    view.setUint16(o, 0x50aa, true);
    image[o + 2] = type; image[o + 3] = subtype;
    view.setUint32(o + 4, offset, true); view.setUint32(o + 8, size, true);
    image.set(new TextEncoder().encode(label), o + 12);
  });
  return image;
}

const merged = process.argv[2]
  ? new Uint8Array(readFileSync(process.argv[2])) : madeImage();
const table = merged.subarray(0x8000, 0x8000 + 0xc00);

assert.equal(chipName('esp32'), 'ESP32');
assert.equal(chipName('esp32s3'), 'ESP32-S3');
assert.equal(chipName('esp32c3'), 'ESP32-C3');
assert.equal(chipName('esp32c6'), 'ESP32-C6');
assert.equal(chipName('nrf52840'), null);

const parts = parsePartitions(table);
assert.deepEqual(parts.map(p => p.label), ['nvs', 'otadata', 'app0', 'app1', 'spiffs', 'coredump']);
assert.deepEqual(updatePlan(parts, 1_600_000, t), {otadata: {offset: 0xe000, size: 0x2000}});

// Refusals: no table, no app at 0x10000, an image larger than the slot.
assert.throws(() => updatePlan([], 1, t), /ingen partitionstabell/);
assert.throws(() => updatePlan(parts.filter(p => p.label !== 'app0'), 1, t), /ingen programplats/);
assert.throws(() => updatePlan(parts, 0x640001, t), /får inte plats/);
// A table with a factory app and no otadata: write, nothing to erase.
assert.deepEqual(updatePlan([{type: 0, subtype: 0, offset: 0x10000, size: 0x300000}], 1, t), {otadata: null});
// An erased table (all 0xFF) has no entries.
assert.equal(parsePartitions(new Uint8Array(0xc00).fill(0xff)).length, 0);

assert.equal(mergedNeeds(merged), 16 * 1048576);
assert.equal((await sha256(new TextEncoder().encode('abc'))).slice(0, 16), 'ba7816bf8f01cfea');
console.log('flasher: all checks pass');

test('a file that can not be fetched: no connection, a lost one and a missing file are said, not the browser\'s own error', async () => {
  const kept = globalThis.fetch;
  const lost = () => { throw new TypeError('Failed to fetch'); };
  try {
    for (const [answer, status] of [
      [async () => lost(), 'offline'],
      [async () => ({ok: true, arrayBuffer: async () => lost()}), 'offline'],
      [async () => new Response('', {status: 404}), 404],
    ]){
      globalThis.fetch = answer;
      await assert.rejects(fetchImage('x', 'no', () => {}, t), {message: t('fl.fetch.fail', {status})});
    }
  } finally { globalThis.fetch = kept; }
});
