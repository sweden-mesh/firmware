// Which releases the page offers, from index.json's list: the full releases, newest first,
// and never a pre-release or a draft.
// Loaded by index.html and by tools/test_releases.mjs.
{
  const when = r => r.published || '';
  globalThis.offered = releases =>
    releases.filter(r => !r.draft && !r.prerelease).sort((a, b) => when(b).localeCompare(when(a)));
}

// The feature code of the image to offer for what is ticked. Each feature in an image is switched on
// by a setting, so an image with more features serves as well as the exact one: from lou-21 an
// Observer board has only 'arrc', and from lou-22 every board has one image with all three,
// 'asarrc' (the four STM32WLE5 boards: 'asar' and 'asrc', which do not fit together). The exact
// code when the release has it, else the image of that base with the fewest features that holds
// every ticked one; else the ticked code, so nothing is invented.
{
  const parts = code => code.match(/as|ar|rc/g) || [];
  globalThis.imageCode = (images, base, code) => {
    if (!code) return code;
    const codes = (images || []).filter(i => i.base === base).map(i => i.features);
    if (codes.includes(code)) return code;
    const want = parts(code);
    const holding = codes.filter(c => want.every(p => parts(c).includes(p)))
      .sort((a, b) => parts(a).length - parts(b).length || a.localeCompare(b));
    return holding.length ? holding[0] : code;
  };
  // The same choice made board by board: in one release the four STM32WLE5 boards have 'asar' and
  // 'asrc' while every other core board has only 'asarrc', so one code for the whole release would
  // list only the boards that have it. Each board whose images hold what is ticked, with its own code.
  globalThis.boardCodes = (images, base, code) => {
    const out = new Map();
    if (!code) return out;
    const mine = (images || []).filter(i => i.base === base);
    for (const hw of new Set(mine.map(i => i.hw))) {
      const own = mine.filter(i => i.hw === hw);
      const c = imageCode(own, base, code);
      if (own.some(i => i.features === c)) out.set(hw, c);
    }
    return out;
  };
}

// The three lineages (L24-46): core (plain MeshCore, no Wi-Fi), observer (agessaman's Observer)
// and gdpr (MeshCore-observer-gdpr). An image's lineage is its `lineage` field (index.json from
// L24-45); an index made before has none, and there an Observer image is Observer and any other core.
// Observer and gdpr images share boards, features and file names, so the page always narrows a
// release to one lineage before it picks a file.
{
  globalThis.LINEAGES = ['core', 'observer', 'gdpr'];
  globalThis.lineageOf = i => i.lineage || (i.base === 'observer' ? 'observer' : 'core');
  globalThis.lineageImages = (images, lineage) => (images || []).filter(i => lineageOf(i) === lineage);
  // The lineages a release has repeater images of (a companion image is no repeater).
  globalThis.repeaterLineages = images =>
    LINEAGES.filter(l => lineageImages(images, l).some(i => i.base !== 'companion'));
  // The release notes of the repository an image came from, else the release's own link.
  globalThis.notesUrl = (release, img) =>
    ((release.sources || []).find(s => s.repo === img.repo) || {}).url || release.url;
  // Where the site serves an image of the hosted release (L24-57): its `path` (fw/<lineage>/<tag>/
  // for a lineage's repository, fw/<tag>/ for the old one); an index from before the repositories
  // has no path and its images sit in the release's folder. null: not served here.
  globalThis.hostedUrl = (release, img) =>
    !release.hosted ? null : img.path || (img.repo ? null : release.hosted + img.file);
}

// How to update an ESP32 board (FP-2). The page's own flasher comes first, since flasher.js also
// clears otadata, so the new image starts on a node once updated over Wi-Fi; a browser without Web
// Serial is sent to one that has it. A file the page does not serve is written with another tool.
{
  globalThis.espUpdateSteps = ({t, hosted, serial, observer, flasher}) =>
    `<ol class="how"><li>${hosted ? t(serial ? 'how.esp.page' : 'how.esp.browser') : t('how.esp.file', {flasher})}</li>` +
    `${observer ? `<li>${t('how.esp.ota')}</li>` : ''}</ol>`;
  // The same by hand, folded. No --chip: esptool finds the chip itself, and index.json's chip is a
  // guess for a companion board without a repeater image. Every lou ESP32 table has otadata at 0xe000.
  globalThis.espToolPart = ({t, file}) =>
    `<details class="esptool"><summary>${t('how.esptool.h')}</summary><p>${t('how.esptool.1')}</p>` +
    `<pre class="cmds">esptool.py write_flash 0x10000 ${file}\nesptool.py erase_region 0xe000 0x2000</pre>` +
    `<p>${t('how.esptool.2')}</p></details>`;
}
