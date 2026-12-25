// Updates an RP2040 or RP2350 board from the page: restarts it as a USB drive and saves the .uf2 file
// on it (File System Access API). The chip's own bootloader does the rest, and it is in ROM, so a
// file that was cut off never leaves the board without a way back.
//
// The restart is arduino-pico's (cores/rp2040/SerialUSB.cpp): 1200 baud, then DTR low.

import {fetchImage} from './flasher.js?v=5';

const wait = ms => new Promise(r => setTimeout(r, ms));
const LEAVES_MS = 20_000, OPEN_MS = 10_000, SAVE_MS = 180_000;

// `promise`, or an error after `ms`: a port or a drive that hangs must not hang the page.
async function within(promise, ms){
  let timer;
  const out = new Promise((_, no) => { timer = setTimeout(() => no(new Error('timeout')), ms); });
  try { return await Promise.race([promise, out]); } finally { clearTimeout(timer); }
}

async function restart(port, sleep, openMs){
  const opening = port.open({baudRate: 1200});
  try { await within(opening, openMs); } catch (e){
    opening.then(() => port.close()).catch(() => {});   // opened too late: the next try needs it free
    throw e;
  }
  // From here the board may be gone at any moment: that is the restart, not a fault.
  try {
    await within(port.setSignals({dataTerminalReady: true}), 2000);
    await sleep(100);
    await within(port.setSignals({dataTerminalReady: false}), 2000);
    await sleep(100);
  } catch { /* the board restarted */ }
  await within(Promise.resolve().then(() => port.close()), 2000).catch(() => {});
}

// What the drive says it is: its INFO_UF2.TXT has "Board-ID: RPI-RP2" or "Board-ID: RP2350". A
// folder without that file is not the board, and nothing is written there.
async function chipOf(drive, ms){
  let text;
  try { text = await within(drive.getFileHandle('INFO_UF2.TXT').then(f => f.getFile()).then(f => f.text()), ms); } catch { return null; }
  const id = (/^Board-ID:\s*(\S+)/m.exec(text) || [])[1];
  return {'RPI-RP2': 'rp2040', RP2350: 'rp2350'}[id] || null;
}

// The drive goes when the board starts the new firmware: 'gone', 'there' after `ms`, or 'unknown'
// when the page may no longer look (the person took the permission back) or the drive hangs.
async function leaves(drive, sleep, ms, lookMs){
  for (let left = ms; left > 0; left -= 500){
    try { await within(drive.getFileHandle('INFO_UF2.TXT').then(f => f.getFile()), lookMs); } catch (e){
      return e?.name === 'NotAllowedError' || e?.name === 'SecurityError' || e?.message === 'timeout' ? 'unknown' : 'gone';
    }
    await sleep(500);
  }
  return 'there';
}

// `port` comes from the click, or null when the board already is a drive. The browser opens its
// folder window only from a click: askDrive() shows that button and gives the drive picked.
//
// Gives true when the whole file was saved and the drive went. The board may also restart before the
// browser has finished the save, which looks the same as a cable pulled out: then it gives false,
// and the person has to see whether the board starts.
export async function flashRp2({port, img, url, askDrive, onStep, onProgress, t, sleep = wait, leavesMs = LEAVES_MS, openMs = OPEN_MS, saveMs = SAVE_MS}){
  const bytes = await fetchImage(url, img.sha256, onStep, t);
  if (port){
    onStep(t('fl.rp.restart'));
    try { await restart(port, sleep, openMs); } catch { throw new Error(t('fl.rp.port')); }
  }
  onStep(t('fl.rp.pick'));
  let drive;
  try { drive = await askDrive(); } catch { throw new Error(t('fl.rp.nopick')); }
  const chip = await chipOf(drive, openMs);
  if (!chip) throw new Error(t('fl.rp.notdrive'));
  if (chip !== img.mcu) throw new Error(t('fl.rp.chip', {have: chip.toUpperCase(), want: img.mcu.toUpperCase()}));
  onStep(t('fl.rp.write'));
  let out, saved = false, over = false;
  try { out = await within(drive.getFileHandle('firmware.uf2', {create: true}).then(f => f.createWritable()), openMs); }
  catch { throw new Error(t('fl.rp.cut')); }
  try {
    await within(out.write(bytes).then(() => { if (over) return; onProgress(0.9); return out.close(); }), saveMs);
    saved = true;
  } catch {   // the drive went, is full, or hangs: where it is now tells which
    over = true;
    Promise.resolve().then(() => out.abort()).catch(() => {});   // not awaited: it waits for a write that hangs
  }
  onStep(t('fl.rp.look'));
  const now = await leaves(drive, sleep, leavesMs, openMs);
  if (now === 'there') throw new Error(t(saved ? 'fl.rp.stays' : 'fl.rp.cut'));
  if (now === 'unknown' || !saved) return false;
  onProgress(1);
  return true;
}
