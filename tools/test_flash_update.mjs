// flash() end to end against a fake board: esptool-js is replaced by a loader that reads and
// writes a byte array, so these check what the page writes, not the serial protocol.
//   node --test tools/test_flash_update.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import '../strings.js';

const FAKE = `
export class Transport { constructor(port){ this.port = port; } async disconnect(){} }
export class ESPLoader {
  constructor({transport}){ this.b = transport.port.board; this.chip = {CHIP_NAME: this.b.chip}; }
  async main(){}
  async readFlash(at, n){ return this.b.flash.slice(at, at + n); }
  async detectFlashSize(){ return '4MB'; }
  flashSizeBytes(){ return this.b.flash.length; }
  async writeFlash({fileArray, eraseAll}){
    if (eraseAll) this.b.flash.fill(0xff);
    for (const f of fileArray) this.b.flash.set(f.data, f.address);
    this.b.writes = fileArray.map(f => [f.address, f.data.length]);
  }
  async after(mode){ this.b.after = mode; }
}`;
registerHooks({resolve: (spec, ctx, next) => spec.includes('esptool-js')
  ? {url: 'data:text/javascript,' + encodeURIComponent(FAKE), shortCircuit: true} : next(spec, ctx)});
const {flash, sha256} = await import('../flasher.js');

const t = (key, vars) => translate('en', key, vars);
const MB4 = 4 * 1048576;
const OTA = ['otadata', 1, 0, 0xe000, 0x2000], APP = ['app0', 0, 0x10, 0x10000, 0x1e0000];
const TABLE = [['nvs', 1, 2, 0x9000, 0x5000], OTA, APP, ['app1', 0, 0x11, 0x1f0000, 0x1e0000],
               ['spiffs', 1, 0x82, 0x3d0000, 0x20000]];

// A used board: every byte 0x55 (settings, both apps, an otadata that points at some slot).
function board(chip, table = TABLE){
  const bytes = new Uint8Array(MB4).fill(0x55);
  const view = new DataView(bytes.buffer);
  bytes.fill(0xff, 0x8000, 0x8c00);
  table.forEach(([label, type, subtype, offset, size], n) => {
    const o = 0x8000 + 32 * n;
    bytes.fill(0, o, o + 32);
    view.setUint16(o, 0x50aa, true);
    bytes[o + 2] = type; bytes[o + 3] = subtype;
    view.setUint32(o + 4, offset, true); view.setUint32(o + 8, size, true);
    bytes.set(new TextEncoder().encode(label), o + 12);
  });
  return {chip, flash: bytes, writes: null};
}
async function run(b, mcu, {fresh = false, size = 5000} = {}){
  const image = new Uint8Array(size).fill(0xa7);
  globalThis.fetch = async () => new Response(image);
  await flash({port: {board: b}, img: {mcu, sha256: await sha256(image)}, url: 'x', fresh, t,
               onStep(){}, onProgress(){}, onLog(){}});
}
const all = (bytes, v) => bytes.every(x => x === v);

for (const [mcu, chip] of [['esp32', 'ESP32'], ['esp32s3', 'ESP32-S3'], ['esp32c3', 'ESP32-C3'], ['esp32c6', 'ESP32-C6']])
  test(`${chip}: an update writes the app, clears otadata and touches nothing else`, async () => {
    const b = board(chip), before = b.flash.slice();
    await run(b, mcu);
    assert.deepEqual(b.writes, [[0x10000, 5000], [0xe000, 0x2000]]);
    assert.ok(all(b.flash.subarray(0xe000, 0x10000), 0xff), 'otadata cleared');
    assert.ok(all(b.flash.subarray(0x10000, 0x10000 + 5000), 0xa7), 'app written');
    assert.deepEqual(b.flash.slice(0, 0xe000), before.slice(0, 0xe000));                   // nvs, table
    assert.deepEqual(b.flash.slice(0x10000 + 5000), before.slice(0x10000 + 5000));         // app1, settings
    assert.equal(b.after, 'hard_reset');
  });

test('a companion with the chip read from its image is taken; the old esp32 guess, or an unknown chip, is refused', async () => {
  // What tools/build_index.py reads for the boards that had the guess.
  for (const [hw, mcu, chip] of [['DFRobot_LoRaWAN_ESP32S3', 'esp32s3', 'ESP32-S3'], ['ThinkNode_M2', 'esp32s3', 'ESP32-S3'],
    ['ThinkNode_M5', 'esp32s3', 'ESP32-S3'], ['Ebyte_EoRa-S3', 'esp32s3', 'ESP32-S3'], ['Xiao_C3', 'esp32c3', 'ESP32-C3']]){
    const b = board(chip);
    await run(b, mcu);
    assert.deepEqual(b.writes[0], [0x10000, 5000], hw);
  }
  await assert.rejects(run(board('ESP32-S3'), 'esp32'), /Nothing has been written/);
  await assert.rejects(run(board('ESP32-S3'), 'unknown'), /Nothing has been written/);
});

test('otadata is cleared where the table has it', async () => {
  const b = board('ESP32', [['otadata', 1, 0, 0xd000, 0x2000], APP]);
  await run(b, 'esp32');
  assert.deepEqual(b.writes[1], [0xd000, 0x2000]);
});

test('a table without otadata: only the app is written', async () => {
  const b = board('ESP32', [['factory', 0, 0, 0x10000, 0x100000]]);
  await run(b, 'esp32');
  assert.deepEqual(b.writes, [[0x10000, 5000]]);
});

test('an unexpected table, a wrong chip or a too large file: nothing is written', async () => {
  for (const [b, mcu, opt, error] of [
    [board('ESP32', []), 'esp32', {}, /no partition table/],
    [board('ESP32', [OTA, ['app0', 0, 0x10, 0x20000, 0x100000]]), 'esp32', {}, /no app slot at 0x10000/],
    [board('ESP32', TABLE), 'esp32', {size: 0x1e0001}, /does not fit/],
    [board('ESP32-S3'), 'esp32', {}, /Nothing has been written/],
  ]){
    const before = b.flash.slice();
    await assert.rejects(run(b, mcu, opt), error);
    assert.equal(b.writes, null);
    assert.deepEqual(b.flash, before);
  }
});

test('a new install erases everything and writes at 0x0', async () => {
  const b = board('ESP32-S3');
  await run(b, 'esp32s3', {fresh: true});
  assert.deepEqual(b.writes, [[0, 5000]]);
  assert.ok(all(b.flash.subarray(5000), 0xff));
});

test('an update from the merged file writes the program alone, and its checksum is the program\'s', async () => {
  const program = new Uint8Array(5000).map((_, i) => i * 7), whole = new Uint8Array(0x10000 + 5000).fill(0xee);
  whole.set(program, 0x10000);
  globalThis.fetch = async () => new Response(whole);
  const go = async (b, sum) => flash({port: {board: b}, img: {mcu: 'esp32', sha256: sum}, url: 'x', from: 0x10000, fresh: false, t,
                                      onStep(){}, onProgress(){}, onLog(){}});
  const b = board('ESP32');
  await go(b, await sha256(program));
  assert.deepEqual(b.writes, [[0x10000, 5000], [0xe000, 0x2000]]);
  assert.deepEqual(b.flash.slice(0x10000, 0x10000 + 5000), program);
  const other = board('ESP32');
  await assert.rejects(go(other, await sha256(whole)), {message: t('fl.sha')});
  assert.equal(other.writes, null);
});
