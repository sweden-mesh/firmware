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

const denied = () => { throw new DOMException('The request is not allowed.', 'NotAllowedError'); };

// `lostAt`: when the drive goes. 'later' is after the save, 'write' and 'close' while the browser
// still saves, null never. `full`: the step at which a drive that stays refuses the file. `hangs`:
// the step that never ends. `denied`: the person takes the permission back once the file is saved.
function drive(log, {id = 'RPI-RP2', info = true, lostAt = 'later', full, hangs, denied: taken} = {}){
  let there = true, asked = 0;
  const at = step => {
    if (hangs === step) return new Promise(() => {});
    if (full === step) throw new DOMException('No space left.', 'QuotaExceededError');
    if (lostAt === step){ there = false; gone(); }
  };
  return {async getFileHandle(name, {create = false} = {}){
    if (!there) gone();
    if (taken && name === 'INFO_UF2.TXT' && asked++) denied();
    if (name === 'INFO_UF2.TXT') return info ? {getFile: async () => ({text: async () => `UF2 Bootloader v3.0\r\nModel: Raspberry Pi RP2\r\nBoard-ID: ${id}\r\n`})} : gone();
    assert.ok(create);
    return {async createWritable(){
      await at('create');
      return {
        async write(b){ await at('write'); log.push(`${name} ${b.length}`); },
        async close(){ await at('close'); if (lostAt === 'later') there = false; log.push('closed'); },
      };
    }};
  }};
}

function setup({bytes = file, sha256, mcu = 'rp2040', port, disk = {}, ...over} = {}){
  const log = [], bar = [];
  globalThis.fetch = async () => { log.push('fetch'); return new Response(bytes); };
  const p = port || {}, serial = port === null ? null : {
    async open({baudRate}){ if (p.late) await new Promise(r => setTimeout(r, p.late)); if (p.held) throw new DOMException('Failed to open serial port.', 'NetworkError'); log.push(`open ${baudRate}`); },
    async setSignals({dataTerminalReady: on}){ log.push(`DTR ${on}`); if (p.mute) return new Promise(() => {}); if (!on && p.lost) throw new DOMException('The device has been lost.', 'NetworkError'); },
    close(){ log.push('close'); return p.stuck ? new Promise(() => {}) : Promise.resolve(); },
  };
  return {log, bar, run: () => flashRp2({port: serial, img: {mcu, sha256: sha256 || createHash('sha256').update(bytes).digest('hex')}, url: 'x', t,
    sleep: async () => {}, openMs: 20, saveMs: 20, askDrive: async () => { log.push('ask'); return drive(log, disk); }, onStep: s => log.push(s), onProgress: f => bar.push(f), ...over})};
}

const before = [t('fl.fetch'), 'fetch', t('fl.check')];
const touch = [t('fl.rp.restart'), 'open 1200', 'DTR true', 'DTR false', 'close'];
const after = [t('fl.rp.pick'), 'ask', t('fl.rp.write'), 'firmware.uf2 2048', 'closed', t('fl.rp.look')];

test('an update: file checked, board restarted, drive asked for, file saved, drive gone', async () => {
  const {log, bar, run} = setup();
  assert.equal(await run(), true);
  assert.deepEqual(log, [...before, ...touch, ...after]);
  assert.equal(bar.at(-1), 1);
});

test('a board that is a drive already is not restarted', async () => {
  const {log, run} = setup({port: null});
  assert.equal(await run(), true);
  assert.deepEqual(log, [...before, ...after]);
});

test('a board gone during the restart, or a port that hangs after it, is a restart', async () => {
  for (const port of [{lost: true}, {stuck: true}, {mute: true}]) assert.equal(await setup({port}).run(), true);
});

// A board that starts at the last block and a cable pulled out look the same from the page.
for (const [name, disk] of [
  ['the drive goes while the file is written', {lostAt: 'write'}],
  ['the drive goes while the file is closed', {lostAt: 'close'}],
  ['the page may no longer look at the drive', {denied: true, lostAt: null}],
]) test(`${name}: neither done nor failed`, async () => {
  const {bar, run} = setup({disk});
  assert.equal(await run(), false);
  assert.notEqual(bar.at(-1), 1);
});

test('a port that opens after the limit is closed again, so the next try can have it', async () => {
  const {log, run} = setup({port: {late: 40}});
  await assert.rejects(run(), {message: t('fl.rp.port')});
  assert.ok(!log.includes('close'));
  await new Promise(r => setTimeout(r, 40));
  assert.equal(log.at(-1), 'close');
  assert.ok(!log.includes('DTR true'));
});

for (const [name, over, key, vars, written] of [
  ['a port another program holds', {port: {held: true}}, 'fl.rp.port'],
  ['no drive picked', {askDrive: async () => { throw new DOMException('The user aborted a request.', 'AbortError'); }}, 'fl.rp.nopick'],
  ['a folder that is not the board', {disk: {info: false}}, 'fl.rp.notdrive'],
  ['the drive of another kind of board', {disk: {id: 'nRF52840-SeeedXiao-v1'}}, 'fl.rp.notdrive'],
  ['the wrong chip', {disk: {id: 'RP2350'}}, 'fl.rp.chip', {have: 'RP2350', want: 'RP2040'}],
  ['the drive lost before anything is written', {disk: {lostAt: 'create'}}, 'fl.rp.cut'],
  ['a drive that does not answer', {disk: {hangs: 'create'}}, 'fl.rp.cut'],
  ['a full drive', {disk: {full: 'write', lostAt: null}}, 'fl.rp.cut'],
  ['a save that hangs', {disk: {hangs: 'write', lostAt: null}}, 'fl.rp.cut'],
  ['a file that could not be closed', {disk: {full: 'close', lostAt: null}}, 'fl.rp.cut', null, true],
  ['a board that stays a drive', {disk: {lostAt: null}}, 'fl.rp.stays', null, true],
  ['a damaged file', {sha256: 'no'}, 'fl.sha'],
]) test(`${name}: said, with how to go on`, async () => {
  const {log, run} = setup(over);
  await assert.rejects(run(), {message: t(key, vars)});
  if (!written) assert.ok(!log.includes('firmware.uf2 2048'), 'nothing written');
  if (key === 'fl.sha') assert.ok(!log.includes('open 1200'), 'the board is left alone');
});

test('a drive that goes after a while is waited for, and one that stays is given up at the limit', async () => {
  // The board needs a moment to start: gone at the fourth look is done with four looks allowed, and too late with three.
  const looks = {n: 0}, slow = drive([], {lostAt: null}), real = slow.getFileHandle;
  slow.getFileHandle = async (name, o) => { if (name === 'INFO_UF2.TXT' && ++looks.n > 4) gone(); return real(name, o); };
  assert.equal(await setup({askDrive: async () => slow, leavesMs: 2000}).run(), true);
  assert.equal(looks.n, 5);   // one for the chip, then three that found it and the one that did not
  looks.n = 0;
  await assert.rejects(setup({askDrive: async () => slow, leavesMs: 1500}).run(), {message: t('fl.rp.stays')});
});

test('a drive that stops answering never locks the page', async () => {
  const hang = () => new Promise(() => {}), disk = drive([], {hangs: 'write', lostAt: null}), real = disk.getFileHandle;
  let looks = 0;
  disk.getFileHandle = (name, o) => name === 'INFO_UF2.TXT' && ++looks > 1 ? hang() : real(name, o);
  assert.equal(await setup({askDrive: async () => disk}).run(), false);
  await assert.rejects(setup({askDrive: async () => ({getFileHandle: hang})}).run(), {message: t('fl.rp.notdrive')});
  // Saved, and then silent: nobody has seen the board start, so it is not called done.
  const saved = drive([], {lostAt: null}), first = saved.getFileHandle;
  looks = 0;
  saved.getFileHandle = (name, o) => name === 'INFO_UF2.TXT' && ++looks > 1 ? hang() : first(name, o);
  assert.equal(await setup({askDrive: async () => saved}).run(), false);
});

test('a save that takes too long is stopped, and does not go on behind the next try', async () => {
  const seen = [];
  const slow = {async getFileHandle(name){
    if (name === 'INFO_UF2.TXT') return {getFile: async () => ({text: async () => 'Board-ID: RPI-RP2'})};
    return {createWritable: async () => ({write: () => new Promise(r => setTimeout(r, 40)), close: async () => seen.push('close'), abort: async () => seen.push('abort')})};
  }};
  const {bar, run} = setup({askDrive: async () => slow});
  await assert.rejects(run(), {message: t('fl.rp.cut')});
  await new Promise(r => setTimeout(r, 60));
  assert.deepEqual([seen, bar], [['abort'], []]);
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
  keys.push('fl.rp.see');   // the page's text for the ending that gives false
  assert.match(read('index.html'), /sure \? 'res\.flash\.done' : 'fl\.rp\.see'/);
  for (const k of keys) for (const lang of ['sv', 'en']) assert.notEqual(globalThis.translate(lang, k), k, `${lang} ${k}`);
  assert.match(read('index.html'), /const RP2 = new URLSearchParams\(location\.search\)\.has\('rp2'\)/);
  assert.match(read('index.html'), /if \(img && RP2 && img\.mcu\.startsWith\('rp2'\)/);
});
