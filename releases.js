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
  // 'base' (from lou-25) is the image with none of the three; the letters of its name are no features.
  const parts = globalThis.featuresOf = code => code === 'base' ? [] : (code || '').match(/as|ar|rc/g) || [];
  globalThis.imageCode = (images, base, code) => {
    const codes = (images || []).filter(i => i.base === base).map(i => i.features);
    if (!code) return codes.includes('base') ? 'base' : code;
    if (codes.includes(code)) return code;
    const want = parts(code);
    const holding = codes.filter(c => want.every(p => parts(c).includes(p)))
      .sort((a, b) => parts(a).length - parts(b).length || a.localeCompare(b));
    return holding.length ? holding[0] : code;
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
  // The served file that holds an image. An ESP32's `-merged` file is 64 kB of bootloader and table and
  // then the program, byte for byte, so the site serves that file alone (host_images.py --once) and the
  // program is cut out of it: `from` is where it starts. Any other image is a file of its own.
  globalThis.servedIn = (release, img) => {
    const whole = img.form === 'bin' && img.mcu.startsWith('esp32') && (release.images || []).find(i =>
      i.form === 'merged' && i.repo === img.repo && lineageOf(i) === lineageOf(img) &&
      i.file === img.file.replace(/\.bin$/, '-merged.bin'));
    return {url: hostedUrl(release, whole || img), from: whole ? 0x10000 : 0};
  };
}

// What the page shows for the visitor's choices (FP-5): the board comes before the features, and only
// what that board has images for can be ticked. `wish` is what the visitor chose: {type, lin, hw,
// f: [features]}. A wish the release or the board cannot meet is never dropped: the answer says what is
// shown instead and why, and the wish counts again when the board or the release allows it.
{
  const ORDER = ['as', 'ar', 'rc'];
  const inOrder = set => ORDER.filter(f => set.includes(f));
  // The feature sets no other set in the list holds, the largest first.
  const largest = sets => {
    const uniq = [...new Map(sets.map(s => [s.join(''), s])).values()];
    return uniq.filter(s => !uniq.some(o => o !== s && s.every(f => o.includes(f))))
      .sort((a, b) => b.length - a.length || a.join('').localeCompare(b.join('')));
  };

  // codes: the feature codes of the board's images (before a board is chosen, of every board);
  // all: those of every board of the same lineage. States of a feature:
  //   ok         it can be ticked (or is, and the board has it)
  //   together   not with what is ticked; `drop` lists what to untick, each entry one way to do it
  //   board      no image for this board has it, though other boards do
  //   release    no image of the lineage has it in this release
  globalThis.featureChoices = (codes, all, ticked) => {
    const sets = codes.map(featuresOf), want = inOrder(ticked);
    const fits = w => !w.length || sets.some(s => w.every(f => s.includes(f)));
    const features = {};
    for (const f of ORDER){
      if (!sets.some(s => s.includes(f))) features[f] = {state: all.some(c => featuresOf(c).includes(f)) ? 'board' : 'release'};
      else if (want.includes(f) || fits([...want, f])) features[f] = {state: 'ok'};
      else {
        const keep = largest(sets.filter(s => s.includes(f)).map(s => want.filter(w => s.includes(w))));
        features[f] = {state: 'together', drop: keep.map(k => want.filter(w => !k.includes(w)))};
      }
    }
    const most = largest(sets), full = inOrder(all.flatMap(featuresOf));
    // What to offer when the ticked ones do not fit: the parts of them that do, else what there is.
    const some = largest(sets.map(s => want.filter(f => s.includes(f))).filter(s => s.length));
    return {features, fits: fits(want), most, split: !most.some(s => s.length === full.length),
            choices: some.length ? some : most};
  };

  globalThis.resolve = (release, wish) => {
    const images = release ? release.images : [];
    const isCo = i => i.base === 'companion';
    const companions = images.some(isCo);
    const type = wish.type === 'companion' && companions ? 'companion' : 'repeater';
    const ofType = images.filter(i => isCo(i) === (type === 'companion'));
    const boards = [...new Set(ofType.map(i => i.hw))];
    const hw = boards.includes(wish.hw) ? wish.hw : '';
    const out = {type, companions, boards, hw};
    if (type === 'companion')
      return {...out, base: 'companion', lineage: 'core', code: 'co', image: 'co', fits: true, images: ofType.filter(i => i.hw === hw)};
    const inRelease = repeaterLineages(ofType);
    const have = hw ? repeaterLineages(ofType.filter(i => i.hw === hw)) : inRelease;
    const lineages = Object.fromEntries(LINEAGES.map(l =>
      [l, have.includes(l) ? 'ok' : inRelease.includes(l) ? 'board' : 'release']));
    const lineage = [wish.lin, 'observer', 'core', 'gdpr'].find(l => have.includes(l)) || 'core';
    const base = lineage === 'core' ? 'core' : 'observer';
    const all = lineageImages(ofType, lineage), own = hw ? all.filter(i => i.hw === hw) : all;
    const codes = list => [...new Set(list.map(i => i.features))];
    const code = inOrder(wish.f).join('');
    const choice = featureChoices(codes(own), codes(all), wish.f);
    // `code` is what is ticked (the commands follow it); `image` is the code of the file offered.
    const image = choice.fits ? imageCode(own, base, code) : null;
    // `plain`: nothing is ticked, and there is a file with none of the three features.
    return {...out, base, lineage, lineages, code, ...choice, images: own, image, plain: image === 'base'};
  };
}

// The parts an image is built without, on a board where all do not fit (FP-6). `parts`: the image's
// left_out in index.json, keys of the release's firmware-combinations.json; a key without a text here is
// shown as it is. The battery cut-off and the watchdog matter most on a solar node, so they come first.
{
  globalThis.leftOutPart = ({t, parts}) => {
    if (!parts || !parts.length) return '';
    const text = k => { const s = t('part.' + k); return s && s !== 'part.' + k ? s : `<code>${k.replace(/[^\w.-]/g, '')}</code>`; };
    const rest = parts.filter(k => k !== 'upkeep');
    return (rest.length !== parts.length ? `<p class="note holds">${t('part.upkeep')}</p>` : '') +
      (rest.length ? `<p class="hint holds">${t('res.leftout')}</p><ul class="hint holds">${rest.map(k => `<li>${text(k)}</li>`).join('')}</ul>` : '');
  };
}

// How to update an ESP32 board (FP-2). The page's own flasher comes first, since flasher.js also
// clears otadata, so the new image starts on a node once updated over Wi-Fi; a browser without Web
// Serial is sent to one that has it. A file the page does not serve is written with another tool.
{
  globalThis.espUpdateSteps = ({t, hosted, serial, observer, base, flasher}) =>
    `<ol class="how"><li>${hosted ? t(serial ? 'how.esp.page' : 'how.esp.browser') : t('how.esp.file', {flasher})}</li>` +
    `${observer ? `<li>${t(base ? 'how.esp.ota.base' : 'how.esp.ota')}</li>` : ''}</ol>`;
  // The same by hand, folded. No --chip: esptool finds the chip itself. Every lou ESP32 table has otadata at 0xe000.
  globalThis.espToolPart = ({t, file}) =>
    `<details class="esptool"><summary>${t('how.esptool.h')}</summary><p>${t('how.esptool.1')}</p>` +
    `<pre class="cmds">esptool.py write_flash 0x10000 ${file}\nesptool.py erase_region 0xe000 0x2000</pre>` +
    `<p>${t('how.esptool.2')}</p></details>`;
}

// The same way first for every board the page can flash: its own button, then whatever else works
// (operator 2026-12-24). A browser without Web Serial is sent to one that has it. Nothing at all for a
// file the page does not serve. `step`, `other`: the text keys of the page's way and of the heading after it.
{
  globalThis.pageFirst = ({t, can, hosted, step, other}) =>
    can || hosted ? `<p>${t(can ? step : 'how.page.browser')}</p><h4>${t(other)}</h4>` : '';
}
