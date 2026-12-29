#!/usr/bin/env python3
"""Copy a release's ESP32 images, nRF52 DFU packages and RP2040/RP2350 files into the site, each checked against
index.json, and write fw/hosted.json for the regional sites' flashers.

    python3 tools/host_images.py index.json <tag> <downloaded dir> <site dir>
    python3 tools/host_images.py --list index.json <tag>    (repo, tag and file to download, tab-separated, one a line)
    python3 tools/host_images.py --fits index.json <tag> <site dir>
    python3 tools/host_images.py --once index.json <tag> <site dir>

Every ESP32 image, nRF52 .zip and RP2040/RP2350 .uf2 index.json lists for <tag> must be in <downloaded dir> with
the sha256 GitHub reported for it; the first missing or different file stops the build, so the
site never serves an image the page would refuse. Each lands at its `path` (L24-57):
fw/<tag>/<file> for an image of the old repository MeshCore-lou, where every link made before
the lineages points, and fw/<lineage>/<its tag>/<file> for an image of a lineage's own
repository, since the Observer and gdpr images share file names. <downloaded dir> holds them
under the same paths, without the leading fw/.

<site dir>/fw/hosted.json is what a regional site's flasher reads: the hosted tag, the old
folder (`base`), and one row per image (hw, base, features, mcu, form, file, size, sha256,
lineage, repo, path), without the GitHub URLs, which a page cannot read anyway. A flasher from
before the lineages reads `base` + `file`, which is the image's path for the old repository.

--once makes a finished <site dir> fit in GitHub Pages' 1 GB. An ESP32 `-merged` file is 64 kB of
bootloader and table and then the program, byte for byte, so the program's own file is taken away
and the page cuts it out of the other (servedIn in releases.js). Run it after the upload to R2,
whose flashers read both files. It stops if one is not so, or if the site is then over LIMIT;
--fits says the same without changing anything, so the upload never starts for such a site.
"""
import hashlib
import json
import shutil
import sys
from pathlib import Path


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


FLASHED_ESP32 = {"esp32"} | {"esp32" + x for x in ("s2", "s3", "c2", "c3", "c5", "c6", "h2")}


def hosted(image):
    """ESP32 app and merged images, nRF52 DFU packages (serial DFU needs the .zip), and the .uf2
    of RP2040 and RP2350 boards, of every lineage. An ESP32 that flasher.js (chipName) does not know,
    today the P4, is not hosted: the page then gives the file and the ordinary tool's steps instead."""
    form = {"nrf52": "zip", "rp2": "uf2"}
    return image["mcu"] in FLASHED_ESP32 or any(image["mcu"].startswith(m) and image["form"] == f for m, f in form.items())


OLD_REPO = "sweden-mesh/MeshCore-lou"
ROW = ("hw", "board", "base", "features", "mcu", "form", "file", "size", "sha256")


def hosted_path(image, tag):
    """Where the site serves an image: the old repository's (or an index's from before the
    repositories) in fw/<tag>/, as before; a lineage repository's in fw/<lineage>/<tag>/."""
    repo = image.get("repo", OLD_REPO)
    if repo == OLD_REPO:
        return f"fw/{tag}/{image['file']}"
    return f"fw/{image['lineage']}/{tag}/{image['file']}"


def lineage(image):
    """As the page's lineageOf: an index from before the lineages has none."""
    return image.get("lineage") or ("observer" if image["base"] == "observer" else "core")


def hosted_release(index, tag):
    return next(r for r in index["releases"] if r["tag"] == tag)


def hosted_images(index, tag):
    return [i for i in hosted_release(index, tag)["images"] if hosted(i)]


def downloads(index, tag):
    """(repo, tag, file, path) of each hosted image: a lou revision's images come from up to
    four repositories, and each source release has its own tag (index.json from before them:
    one). The path is index.json's (build_index.py writes it with hosted_path), else made here."""
    release = hosted_release(index, tag)
    tags = {s["repo"]: s["tag"] for s in release.get("sources", [])}
    for i in hosted_images(index, tag):
        repo = i.get("repo", index["repo"])
        own = tags.get(repo, tag)
        yield repo, own, i["file"], i.get("path") or hosted_path(i, own)


APP0 = 0x10000   # as in flasher.js: where the program starts in a merged file
LIMIT = 900_000_000   # bytes; GitHub Pages allows 1 GB


def twice(index, tag):
    """(program, merged file) paths of each hosted ESP32 image whose merged file is hosted too."""
    paths = {(i.get("repo"), lineage(i), i["file"]): rel
             for i, (_, _, _, rel) in zip(hosted_images(index, tag), downloads(index, tag))}
    return [(rel, whole) for (repo, lin, file), rel in paths.items()
            if (whole := paths.get((repo, lin, file.removesuffix(".bin") + "-merged.bin")))]


def serve_once(index, tag, site, change):
    """Stops if a program is not the end of its merged file, or if the site without the programs is
    over LIMIT. Takes the programs away, and their rows in hosted.json, only when `change` is true."""
    pairs = twice(index, tag)
    for rel, whole in pairs:
        if (site / whole).read_bytes()[APP0:] != (site / rel).read_bytes():
            sys.exit(f"the program is not the end of its merged file: {rel}")
    gone = {rel for rel, _ in pairs}
    size = sum(p.stat().st_size for p in site.rglob("*")
               if p.is_file() and p.relative_to(site).as_posix() not in gone)
    print(f"{len(gone)} programs served from their merged file, the site is {size / 1e6:.0f} MB")
    if size > LIMIT:
        sys.exit(f"the site is {size / 1e6:.0f} MB, over {LIMIT / 1e6:.0f}: GitHub Pages allows 1 GB. "
                 "Host fewer images (hosted() in tools/host_images.py)")
    if not change:
        return
    listed = site / "fw" / "hosted.json"
    rows = json.loads(listed.read_text())
    rows["images"] = [i for i in rows["images"] if i["path"] not in gone]
    listed.write_text(json.dumps(rows, separators=(",", ":")) + "\n")
    for rel in gone:
        (site / rel).unlink()


def main():
    if sys.argv[1] in ("--fits", "--once"):
        serve_once(json.load(open(sys.argv[2])), sys.argv[3], Path(sys.argv[4]), change=sys.argv[1] == "--once")
        return
    if sys.argv[1] == "--list":
        # The download takes its names from here, so it fetches exactly what the check
        # below wants. A name pattern missed lou-22's companions (no chip in their names).
        for row in downloads(json.load(open(sys.argv[2])), sys.argv[3]):
            print("\t".join(row))
        return
    index_path, tag, src, site = sys.argv[1:5]
    index = json.load(open(index_path))
    images = hosted_images(index, tag)
    if not images:
        sys.exit(f"{tag}: no ESP32 images in index.json")
    paths = [d[3] for d in downloads(index, tag)]
    if len(set(paths)) != len(paths):
        sys.exit(f"two images at one path: {sorted(p for p in paths if paths.count(p) > 1)[0]}")
    total = 0
    for image, rel in zip(images, paths):
        path = Path(src) / rel.removeprefix("fw/")
        if not path.is_file():
            sys.exit(f"missing: {rel}")
        if not image["sha256"]:
            sys.exit(f"no sha256 in index.json: {rel}")
        if sha256(path) != image["sha256"]:
            sys.exit(f"sha256 differs: {rel}")
        dest = Path(site) / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, dest)
        total += image["size"]
    with open(Path(site) / "fw" / "hosted.json", "w") as f:
        json.dump({
            "repo": hosted_release(index, tag).get("repo", index["repo"]),
            "tag": tag,
            "base": f"fw/{tag}/",
            "images": [{**{k: i[k] for k in ROW}, "lineage": lineage(i),
                        "repo": i.get("repo", index["repo"]), "path": rel}
                       for i, rel in zip(images, paths)],
        }, f, separators=(",", ":"))
        f.write("\n")
    print(f"{tag}: {len(images)} images, {total / 1e6:.0f} MB, in {len(set(p.rsplit('/', 1)[0] for p in paths))} folders")


if __name__ == "__main__":
    main()
