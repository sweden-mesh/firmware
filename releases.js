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
