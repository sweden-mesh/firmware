// Runs a whole RP2040/RP2350 update against a made-up drive: node --test tools/test_rp2.mjs.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {flashRp2} from '../rp2.js';
import '../strings.js';

const t = (key, vars) => globalThis.translate('en', key, vars);
const file = Uint8Array.from({length: 2048}, (_, i) => i & 255);
const gone = () => { throw new DOMException('A requested file or directory could not be found.', 'NotFoundError'); };

// `lostAt`: when the drive goes. 'close' is the board restarting at the last block; null, never.
function drive(log, {id = 'RPI-RP2', info = true, lostAt = 'close'} = {}){
  let there = true;
  return {async getFileHandle(name, {create = false} = {}){
    if (!there) gone();
    if (name === 'INFO_UF2.TXT') return info ? {getFile: async () => ({text: async () => `UF2 Bootloader v3.0\r\nModel: Raspberry Pi RP2\r\nBoard-ID: ${id}\r\n`})} : gone();
    assert.ok(create);
    return {createWritable: async () => ({
      async write(b){ if (lostAt === 'write'){ there = false; gone(); } log.push(`${name} ${b.length}`); },
      async close(){ if (lostAt === 'close'){ there = false; gone(); } if (lostAt === 'later') there = false; log.push('closed'); },
    })};
  }};
}

function setup({bytes = file, sha256, mcu = 'rp2040', port, disk = {}, ...over} = {}){
  const log = [], bar = [];
  globalThis.fetch = async () => { log.push('fetch'); return new Response(bytes); };
  const p = port || {}, serial = port === null ? null : {
    async open({baudRate}){ if (p.held) throw new DOMException('Failed to open serial port.', 'NetworkError'); log.push(`open ${baudRate}`); },
    async setSignals({dataTerminalReady: on}){ log.push(`DTR ${on}`); if (!on && p.lost) throw new DOMException('The device has been lost.', 'NetworkError'); },
    close(){ log.push('close'); return p.stuck ? new Promise(() => {}) : Promise.resolve(); },
  };
  return {log, bar, run: () => flashRp2({port: serial, img: {mcu, sha256: sha256 || createHash('sha256').update(bytes).digest('hex')}, url: 'x', t,
    sleep: async () => {}, askDrive: async () => { log.push('ask'); return drive(log, disk); }, onStep: s => log.push(s), onProgress: f => bar.push(f), ...over})};
}

const before = [t('fl.fetch'), 'fetch', t('fl.check')];
const touch = [t('fl.rp.restart'), 'open 1200', 'DTR true', 'DTR false', 'close'];
const after = [t('fl.rp.pick'), 'ask', t('fl.rp.write'), 'firmware.uf2 2048'];

test('an update: file checked, board restarted, drive asked for, file saved, drive gone', async () => {
  const {log, bar, run} = setup();
  await run();
  assert.deepEqual(log, [...before, ...touch, ...after, t('fl.dfu.start')]);
  assert.equal(bar.at(-1), 1);
});

test('a board that is a drive already is not restarted, and a drive that goes a little later is done too', async () => {
  const {log, run} = setup({port: null, disk: {lostAt: 'later'}});
  await run();
  assert.deepEqual(log, [...before, ...after, 'closed', t('fl.dfu.start')]);
});

test('a board gone during the restart, or a port that never closes, is a restart', async () => {
  await setup({port: {lost: true}}).run();
  await setup({port: {stuck: true}}).run();
});

for (const [name, over, key, vars] of [
  ['a port another program holds', {port: {held: true}}, 'fl.rp.port'],
  ['no drive picked', {askDrive: async () => { throw new DOMException('The user aborted a request.', 'AbortError'); }}, 'fl.rp.nopick'],
  ['a folder that is not the board', {disk: {info: false}}, 'fl.rp.notdrive'],
  ['the drive of another kind of board', {disk: {id: 'nRF52840-SeeedXiao-v1'}}, 'fl.rp.notdrive'],
  ['the wrong chip', {disk: {id: 'RP2350'}}, 'fl.rp.chip', {have: 'RP2350', want: 'RP2040'}],
  ['the cable lost while the file is saved', {disk: {lostAt: 'write'}}, 'fl.rp.cut'],
  ['a board that stays a drive', {disk: {lostAt: null}}, 'fl.rp.stays'],
  ['a damaged file', {sha256: 'no'}, 'fl.sha'],
]) test(`${name}: said, with how to go on`, async () => {
  const {log, run} = setup(over);
  await assert.rejects(run(), {message: t(key, vars)});
  if (!['fl.rp.stays'].includes(key)) assert.ok(!log.includes('firmware.uf2 2048'), 'nothing written');
  if (key === 'fl.sha') assert.ok(!log.includes('open 1200'), 'the board is left alone');
});

test('RP2350 files go to an RP2350', async () => {
  const {log, run} = setup({mcu: 'rp2350', disk: {id: 'RP2350'}});
  await run();
  assert.ok(log.includes('firmware.uf2 2048'));
});

test('every text exists in both languages, and the page hides this until it is asked for', () => {
  const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const keys = [...new Set([...read('rp2.js').matchAll(/t\('([\w.-]+)'/g)].map(m => m[1]))];
  assert.ok(keys.length >= 9);
  for (const k of keys) for (const lang of ['sv', 'en']) assert.notEqual(globalThis.translate(lang, k), k, `${lang} ${k}`);
  assert.match(read('index.html'), /const RP2 = new URLSearchParams\(location\.search\)\.has\('rp2'\)/);
  assert.match(read('index.html'), /if \(img && RP2 && img\.mcu\.startsWith\('rp2'\)/);
});
