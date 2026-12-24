// Updates an RP2040 or RP2350 board from the page: restarts it as a USB drive and saves the .uf2 file
// on it (File System Access API). The chip's own bootloader does the rest, and it is in ROM, so a
// file that was cut off never leaves the board without a way back.
//
// The restart is arduino-pico's (cores/rp2040/SerialUSB.cpp): 1200 baud, then DTR low.

import {fetchImage} from './flasher.js?v=4';

const wait = ms => new Promise(r => setTimeout(r, ms));
const LEAVES_MS = 20_000;

async function restart(port, sleep){
  await port.open({baudRate: 1200});
  // From here the board may be gone at any moment: that is the restart, not a fault.
  try {
    await port.setSignals({dataTerminalReady: true});
    await sleep(100);
    await port.setSignals({dataTerminalReady: false});
    await sleep(100);
  } catch { /* the board restarted */ }
  await Promise.race([Promise.resolve().then(() => port.close()).catch(() => {}), sleep(2000)]);
}

// What the drive says it is: its INFO_UF2.TXT has "Board-ID: RPI-RP2" or "Board-ID: RP2350". A
// folder without that file is not the board, and nothing is written there.
async function chipOf(drive){
  let text;
  try { text = await (await (await drive.getFileHandle('INFO_UF2.TXT')).getFile()).text(); } catch { return null; }
  const id = (/^Board-ID:\s*(\S+)/m.exec(text) || [])[1];
  return {'RPI-RP2': 'rp2040', RP2350: 'rp2350'}[id] || null;
}

// The drive goes when the board starts the new firmware.
async function leaves(drive, sleep, ms){
  for (let left = ms; left > 0; left -= 500){
    try { await (await drive.getFileHandle('INFO_UF2.TXT')).getFile(); } catch { return true; }
    await sleep(500);
  }
  return false;
}

// `port` comes from the click, or null when the board already is a drive. The browser opens its
// folder window only from a click: askDrive() shows that button and gives the drive picked.
export async function flashRp2({port, img, url, askDrive, onStep, onProgress, t, sleep = wait, leavesMs = LEAVES_MS}){
  const bytes = await fetchImage(url, img.sha256, onStep, t);
  if (port){
    onStep(t('fl.rp.restart'));
    try { await restart(port, sleep); } catch { throw new Error(t('fl.rp.port')); }
  }
  onStep(t('fl.rp.pick'));
  let drive;
  try { drive = await askDrive(); } catch { throw new Error(t('fl.rp.nopick')); }
  const chip = await chipOf(drive);
  if (!chip) throw new Error(t('fl.rp.notdrive'));
  if (chip !== img.mcu) throw new Error(t('fl.rp.chip', {have: chip.toUpperCase(), want: img.mcu.toUpperCase()}));
  onStep(t('fl.rp.write'));
  let sent = false;
  try {
    const out = await (await drive.getFileHandle('firmware.uf2', {create: true})).createWritable();
    await out.write(bytes);
    sent = true;
    onProgress(0.9);
    await out.close();   // the board may restart at the last block, before the file is closed
  } catch { if (!sent) throw new Error(t('fl.rp.cut')); }
  onStep(t('fl.dfu.start'));
  if (!await leaves(drive, sleep, leavesMs)) throw new Error(t('fl.rp.stays'));
  onProgress(1);
}
