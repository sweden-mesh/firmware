// Runs a whole nRF52 update against a made-up board: node --test tools/test_nrf52.mjs.
// The board answers as the Adafruit bootloader does, over real streams as Web Serial gives them.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {crc16} from '../dfu.js';
import {flashNrf52} from '../nrf52.js';
import '../strings.js';

const t = (key, vars) => globalThis.translate('en', key, vars);
const enc = new TextEncoder();
const le = (v, n) => Array.from({length: n}, (_, i) => (v >>> (8 * i)) & 255);

// A zip of stored files, which is all the reader needs to find them.
function zip(files){
  const parts = [], central = [];
  let at = 0;
  for (const [name, data] of files){
    const n = enc.encode(name), sizes = [...le(0, 4), ...le(data.length, 4), ...le(data.length, 4), ...le(n.length, 2)];
    const head = [...le(0x04034b50, 4), ...le(20, 2), ...le(0, 8), ...sizes, ...le(0, 2), ...n];
    central.push(...le(0x02014b50, 4), ...le(20, 2), ...le(20, 2), ...le(0, 8), ...sizes, ...le(0, 12), ...le(at, 4), ...n);
    parts.push(...head, ...data);
    at += head.length + data.length;
  }
  return new Uint8Array([...parts, ...central, ...le(0x06054b50, 4), 0, 0, 0, 0, ...le(files.length, 2), ...le(files.length, 2), ...le(central.length, 4), ...le(at, 4), 0, 0]);
}

const firmware = Uint8Array.from({length: 1300}, (_, i) => i * 7 & 255);
const manifest = {manifest: {application: {bin_file: 'f.bin', dat_file: 'f.dat', init_packet_data: {firmware_crc16: crc16(firmware)}}}};
const pack = (m = manifest, fw = firmware) => zip([['manifest.json', enc.encode(JSON.stringify(m))], ['f.bin', fw], ['f.dat', new Uint8Array(14)]]);
const PACKETS = 2 + 3 + 1;   // start, init, 1300 bytes in packets of 512, stop

// `end`: what the board does after the last packet. `lostAt`: the cable comes out at that packet.
function board(log, name, {end = 'restart', lostAt = -1, hangAt = -1, stuck = false, noOpen = false} = {}){
  let line, n = 0;
  const stream = () => new ReadableStream({start(c){ line = c; }});
  const port = {
    async open({baudRate}){
      if (noOpen) throw new DOMException('Failed to open serial port.', 'NetworkError');
      log.push(`${name} open ${baudRate}`);
    },
    close(){ log.push(`${name} close`); return stuck ? new Promise(() => {}) : Promise.resolve(); },
    readable: stream(),
    writable: new WritableStream({write(b){
      const lost = () => line.error(new DOMException('The device has been lost.', 'NetworkError'));
      if (n === hangAt) return new Promise(() => {});
      if (n++ === lostAt) return lost();
      line.enqueue(new Uint8Array([0xc0, (((b[1] & 7) + 1) % 8) << 3, 0, 0, 0, 0xc0]));
      if (n === PACKETS){ log.push(`${name} got all`); if (end === 'restart') setTimeout(lost, 3);
        // A garbled byte: the stream fails, and the port goes on with a new one, as in Chrome.
        if (end.startsWith('noise')) setTimeout(() => {
          const old = line;
          port.readable = stream();
          old.error(new DOMException('Framing error', 'FramingError'));
          if (end === 'noise-restart') setTimeout(lost, 40);
        }, 3); }
    }}),
  };
  return port;
}

function setup({bytes = pack(), sha256, status = 200, boot = {}, ...over} = {}){
  const log = [], bar = [];
  globalThis.fetch = async () => { log.push('fetch'); return new Response(status === 200 ? bytes : '', {status}); };
  const img = {sha256: sha256 || createHash('sha256').update(bytes).digest('hex')};
  return {log, bar, run: () => flashNrf52({
    port: board(log, 'app'), img, url: 'x', inBoot: false, t, sleep: async () => {}, dfuOptions: {startTimeoutMs: 30},
    askAgain: async () => { log.push('ask'); return board(log, 'boot', boot); },
    onStep: s => log.push(s), onProgress: f => bar.push(f), ...over})};
}

test('an update: file checked, board restarted, new port asked for, written', async () => {
  const {log, bar, run} = setup();
  await run();
  assert.deepEqual(log, [t('fl.fetch'), 'fetch', t('fl.check'), t('fl.dfu.restart'), 'app open 1200', 'app close',
    t('fl.dfu.pick'), 'ask', t('fl.dfu.write'), 'boot open 115200', 'boot got all', t('fl.dfu.start'), 'boot close']);
  assert.equal(bar.at(-1), 1);
  assert.ok(bar.every((f, i) => f >= 0 && f <= 1 && (!i || f >= bar[i - 1])));
});

test('a board already in update mode is neither restarted nor asked for again', async () => {
  const log = [];
  const s = setup({inBoot: true, port: board(log, 'boot')});
  await s.run();
  assert.deepEqual(log, ['boot open 115200', 'boot got all', 'boot close']);
  assert.ok(!s.log.includes('ask'));
});

for (const [name, opt, key] of [
  ['a file that does not match its checksum', {sha256: '00'}, 'fl.sha'],
  ['a file the server does not have', {status: 404}, 'fl.fetch.fail'],
  ['a package with damaged firmware', {bytes: pack(manifest, new Uint8Array(1300))}, 'fl.dfu-crc'],
  ['a package that is a bootloader', {bytes: pack({manifest: {bootloader: {}}})}, 'fl.dfu-not-app'],
  ['a package without its firmware', {bytes: pack({manifest: {application: {bin_file: 'no', dat_file: 'f.dat'}}})}, 'fl.dfu-incomplete'],
]) test(`${name} never touches the board`, async () => {
  const {log, run} = setup(opt);
  await assert.rejects(run(), {message: t(key, {status: 404})});
  assert.ok(!log.some(l => l.startsWith('app') || l === 'ask'));
});

test('no port chosen the second time: how to go on', async () => {
  await assert.rejects(setup({askAgain: async () => { throw new DOMException('No port selected', 'NotFoundError'); }}).run(), {message: t('fl.dfu.nopick')});
});

test('the cable out in the middle: the board has no firmware, and how to go on', async () => {
  await assert.rejects(setup({boot: {lostAt: 3}}).run(), {message: t('fl.dfu-closed')});
});

test('every packet taken and no restart is not done', async () => {
  const {run} = setup({boot: {end: 'stay'}});
  await assert.rejects(run(), {message: t('fl.dfu-not-started')});
});

test('a garbled byte is no restart', async () => {
  await assert.rejects(setup({boot: {end: 'noise-stay'}, dfuOptions: {startTimeoutMs: 120}}).run(), {message: t('fl.dfu-not-started')});
  await setup({boot: {end: 'noise-restart'}, dfuOptions: {startTimeoutMs: 2000}}).run();
});

for (const [name, boot, key] of [
  ['the new port cannot be opened', {noOpen: true}, 'fl.dfu-timeout'],
  ['the cable is lost at the first packet', {lostAt: 0}, 'fl.dfu-timeout'],
  ['the first packet hangs', {hangAt: 0}, 'fl.dfu-timeout'],
  ['a packet hangs in the middle', {hangAt: 3}, 'fl.dfu-closed'],
]) test(`${name}: how to go on, in the page's own words`, async () => {
  const {run} = setup({boot, dfuOptions: {startTimeoutMs: 30, ackTimeoutMs: 40}});
  await assert.rejects(run(), {message: t(key)});
});

test('a board already in update mode that cannot be opened: how to go on', async () => {
  await assert.rejects(setup({inBoot: true, port: board([], 'boot', {noOpen: true})}).run(), {message: t('fl.dfu-timeout')});
});

test('a board gone before its last answer is read has started', async () => {
  await setup({boot: {lostAt: PACKETS - 1}}).run();
  await assert.rejects(setup({boot: {lostAt: PACKETS - 2}}).run(), {message: t('fl.dfu-closed')});
});

test('a port that never closes does not hold the page', async () => {
  await setup({boot: {stuck: true}}).run();
});

test('a port another program holds: the browser\'s own words, since nothing was written', async () => {
  const held = {open: async () => { throw new DOMException('Failed to open serial port.', 'NetworkError'); }};
  await assert.rejects(setup({port: held}).run(), /Failed to open/);
});

test('every fault the transfer can report has its text', () => {
  const src = readFileSync(new URL('../dfu.js', import.meta.url), 'utf8');
  const codes = [...new Set([...src.matchAll(/Error\("(dfu-[a-z-]+)"\)/g)].map(m => m[1]))];
  assert.equal(codes.length, 6);
  for (const c of codes) for (const lang of ['sv', 'en'])
    assert.notEqual(globalThis.translate(lang, 'fl.' + c), 'fl.' + c, `${lang} ${c}`);
});

test('the deploy takes along every module the page loads', () => {
  const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
  const listed = /cp (index\.html .*) _site\//.exec(read('.github/workflows/deploy.yml'))[1].split(' ');
  const seen = new Set(), todo = ['index.html'];
  while (todo.length){
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    for (const m of read(f).matchAll(/(?:import\(|from )['"]\.\/([\w-]+\.js)/g)) todo.push(m[1]);
  }
  for (const f of ['nrf52.js', 'rp2.js', 'dfu.js', 'zip.js', 'flasher.js']) assert.ok(seen.has(f), f + ' is loaded');
  for (const f of seen) assert.ok(listed.includes(f), f + ' is deployed');
});
