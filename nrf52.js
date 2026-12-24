// Updates an nRF52 board from the page over Web Serial, through the bootloader it already has
// (dfu.js). Settings and the node's key are kept: only the application is written.
//
// The order protects the board: the file is fetched and checked before the board is asked to
// restart, and "done" waits until the board has left the port to start the new version.

import {fetchImage} from './flasher.js?v=5';
import {readPackage, touch, flash} from './dfu.js';

const wait = ms => new Promise(r => setTimeout(r, ms));

// `port` comes from the click. A board in its bootloader is a new port, which the browser may only
// ask for in a click of its own: askAgain() shows that button and gives the port. `inBoot`: the
// person has pressed reset twice, so `port` is the bootloader's already.
export async function flashNrf52({port, img, url, inBoot, askAgain, onStep, onProgress, t, sleep = wait, dfuOptions = {}}){
  let writing = false, restarted = inBoot;
  const bytes = await fetchImage(url, img.sha256, onStep, t);
  try {
    const pkg = await readPackage(bytes);
    if (!inBoot){
      onStep(t('fl.dfu.restart'));
      await touch(port, sleep);
      restarted = true;
      await sleep(1500);
      onStep(t('fl.dfu.pick'));
      port = await askAgain();
    }
    onStep(t('fl.dfu.write'));
    await flash(port, pkg, {...dfuOptions, sleep, onSent: () => onStep(t('fl.dfu.start')), progress: (sent, all) => { writing = true; onProgress(sent / all); }});
    onProgress(1);
  } catch (e){
    if (e.name === 'NotFoundError') throw new Error(t('fl.dfu.nopick'));
    // Silence, or the browser's own error (the cable came out, the port is taken). A board that has
    // begun to take the file has no firmware, one that has restarted waits: both need the way out.
    if (e.message === 'dfu-timeout' || !/^dfu-/.test(e.message)){
      if (writing) throw new Error(t('fl.dfu-closed'));
      if (restarted) throw new Error(t('fl.dfu-timeout'));
    }
    throw /^dfu-/.test(e.message) ? new Error(t('fl.' + e.message)) : e;
  }
}
