# firmware

One static page, in Swedish and English, that leads to the right lou firmware image from
[MeshCore-lou-core](https://github.com/sweden-mesh/MeshCore-lou-core/releases),
[-observer](https://github.com/sweden-mesh/MeshCore-lou-observer/releases),
[-gdpr](https://github.com/sweden-mesh/MeshCore-lou-gdpr/releases) and, up to lou-23,
[MeshCore-lou](https://github.com/sweden-mesh/MeshCore-lou/releases): type of node, then the board,
the base firmware (without Wi-Fi, Observer, Observer-gdpr), features (auto-reply, remote control,
auto-scope), and install or clear flash. The answer is one file and how to flash it. Only what the
board has images for in index.json can be chosen; the rest says why not (`resolve` in `releases.js`).

- `index.html` — the page. No build step, no framework.
- `strings.js` — every text the page and the flasher show, one table per language (`sv`, `en`).
  The language is `?lang=sv|en` in the address, else the visitor's last choice (localStorage),
  else `sv` for a Swedish browser and `en` for any other. The switch in the header sets all three.
- `tools/test_strings.mjs` — checks that both tables have the same keys and placeholders:
  `node --test tools/test_strings.mjs`.
- `releases.js` — which releases the page offers: the full releases, newest first, and never a
  pre-release or a draft.
- `tools/test_releases.mjs` — checks those rules, and that each lineage is offered its own images
  (fixture `tools/fixtures/index-lineages.json`: a release over core, Observer and gdpr, and lou-22):
  `node --test tools/test_releases.mjs`.
- `tools/test_left_out.mjs` — what a file lacks on a board where all does not fit, from the release's firmware-combinations.json: `node --test tools/test_left_out.mjs`.
- `tools/test_choices.mjs` — every board with every set of features gives a file or a stated reason, in
  every release of index.json and in a made-up lou-24 with split boards: `node --test tools/test_choices.mjs`.
- `index.json` — every image in the releases: board, base (stock or Observer), features, chip,
  file, size, sha256 and download URL. The latest full release is marked `hosted`. The page
  reads only this file, so a visitor makes one request to this site and is never rate limited
  by GitHub's API.
- `flasher.js` — flashes an ESP32 board from the page over Web Serial (Chrome, Edge), with
  `vendor/esptool-js-0.7.0/` (see its README).
- `tools/build_index.py` — writes `index.json` from the releases of MeshCore-lou-core, -observer,
  -gdpr and the old MeshCore-lou, one row per lou revision, each image with its `repo` and `lineage`.
  A companion's file name has no chip: it is the board's repeater image's, else read from the first
  32 bytes of the companion image (`chip_read`; once per board), else `unknown`, and the page says so.
- `tools/test_host_images.py` — what the deploy downloads and hosts: `python3 tools/test_host_images.py`.
- `tools/test_build_index.py` — checks the image names it reads, a pre-release revision
  (`lou-20rc`) against the feature code `rc`: `python3 tools/test_build_index.py`; and the index over several repositories (L24-45): a revision grouped over the lineages, a pointer release skipped, a repository with no releases, the lineage from a release's firmware-index.json.
- `tools/host_images.py` — copies the hosted release's ESP32 images and nRF52 DFU `.zip`s into
  the site, each checked against its sha256, and writes `fw/hosted.json` (tag, old folder, one row per
  image with its `lineage`, `repo` and `path`) for the regional sites' flashers. `--once` then takes
  away each ESP32 program that its `-merged.bin` also holds; `--fits` checks that, and the size, first.
- `tools/test_flasher.mjs` — checks the flasher's chip, partition-table and checksum logic:
  `node tools/test_flasher.mjs [<a -merged.bin>]` (without one, a made 16 MB table).
- `tools/test_flash_update.mjs` — runs a whole update and a new install against a fake board:
  what is written where, and what a refused board is left with.
- `nrf52.js` — updates an nRF52 board from the page over Web Serial, with `dfu.js` and `zip.js`, which are copies from
  sweden-mesh/meshcore-regional-template (change them there first). After an interrupted update the board needs two
  presses on reset before the next try.
- `tools/test_nrf52.mjs` — a whole nRF52 update against a made-up board, every fault's text, and that the deploy takes
  along every module: `node --test tools/test_nrf52.mjs`.
- `tools/test_esp_steps.mjs` — the written ESP32 steps: the page's flasher first, esptool folded.
- `.github/workflows/index.yml` — runs `build_index.py` hourly and on demand, commits
  `index.json` when the releases changed, and then publishes the site. A new release shows up
  within the hour; run the workflow to see it now.
- `.github/workflows/deploy.yml` — publishes the site (below), on every push to `main`.

## Flashing from the page

For ESP32 images of the hosted release the result has a **Flasha via USB** button. It checks
that the board's chip matches the image and that the file matches its sha256, then:

- **Uppdatera:** reads the board's partition table, requires an app slot at `0x10000` that the
  image fits, writes the image there and erases `otadata`. A node once updated over Wi-Fi boots
  its second slot, and would otherwise never start the new image. Settings stay.
- **Ny installation:** checks the board has the flash the image needs, erases all of it and
  writes the merged image at `0x0`.

Tested on a Xiao S3 WIO on 2026-11-25 (two updates, settings kept) and shown to everyone since.
The written steps put this button first for an ESP32 update; the esptool commands, which do the
same by hand, are folded under "Med esptool". A browser without Web Serial is told to open the
page in Chrome or Edge. Other chips get the download link and written steps, as do older releases. After
flashing the page lets go of the port, so a terminal can open it without a reload.

After the file, the last step writes the console commands for the features chosen: the county's
region and `set autoreply on` for auto-reply, and the command key for remote control. The
region comes from [zombiefredrik/meshcore-se-regioner](https://github.com/zombiefredrik/meshcore-se-regioner):
the name the county decided (`lokalt`), else the name measured in use (`uppmatt`), else the
list's proposal (`forslag`); the SCB code only if the list cannot be read.

Choices with no image of ours lead onward: no features to MeshCore's web flasher, the Observer
alone to agessaman's Observer firmware.

The choice lives in the URL, so a link can be shared: `#f=obs,ar,rc&install=new&hw=heltec_v4`, in
English `?lang=en#f=obs,ar,rc&install=new&hw=heltec_v4`.

## Hosting

GitHub Pages, source "GitHub Actions" (Settings → Pages). `deploy.yml` builds the site from the
page, `index.json`, `strings.js`, `releases.js`, `flasher.js`, `vendor/` and the hosted release's ESP32 images, `.bin` and
`-merged.bin` (422 files, 556 MB at lou-24). R2 gets them all. On Pages, which allows 1 GB, an ESP32 program is
served only inside its `-merged.bin`, from byte 0x10000, and the page cuts it out (314 MB at lou-24). An image of the old repository
MeshCore-lou is under `fw/<tag>/`, where every link made before the lineages points; an image of
MeshCore-lou-core, -observer or -gdpr under `fw/<lineage>/<tag>/`, since the Observer and gdpr files
share names (L24-57). index.json gives each hosted image its `path`. GitHub's release downloads
cannot be read by another site's page, so the page can only flash images served from here.
The nRF52 DFU packages (41 `.zip`, 15 MB) are hosted too, for the regional sites' serial DFU.

When the secrets `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` exist, `deploy.yml`
also uploads `fw/` to the Cloudflare R2 bucket `meshcore-fw` (served as `fw.meshcoresverige.se`),
which the regional sites' flashers read; without them the step is skipped.
The images go into the Pages artifact, never into git, and are cached by tag and file list, so
they are downloaded again only when the hosted files change.

Limits: a Pages site may be 1 GB, so one release is hosted at a time; about 100 GB of traffic a
month, some 60 000 flashes. The page is at https://sweden-mesh.github.io/firmware/.

## Locally

```
python3 tools/build_index.py > index.json
python3 -m http.server
```

Locally the hosted images are missing, so the button fails at "Hämtar filen" unless a copy of
the image's `path` is put next to the page.
