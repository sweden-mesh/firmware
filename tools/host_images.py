#!/usr/bin/env python3
"""Copy a release's ESP32 images and nRF52 DFU packages into the site, each checked against
index.json, and write fw/hosted.json for the regional sites' flashers.

    python3 tools/host_images.py index.json <tag> <downloaded dir> <site dir>
    python3 tools/host_images.py --list index.json <tag>    (repo, tag and file to download, tab-separated, one a line)

Every ESP32 image and nRF52 .zip index.json lists for <tag> must be in <downloaded dir> with
the sha256 GitHub reported for it; the first missing or different file stops the build, so the
site never serves an image the page would refuse. They land in <site dir>/fw/<tag>/.

<site dir>/fw/hosted.json is what a regional site's flasher reads: the hosted tag, the folder,
and one row per image (hw, base, features, mcu, form, file, size, sha256), without the
GitHub URLs, which a page cannot read anyway.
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


def hosted(image):
    """ESP32 app and merged images, and nRF52 DFU packages (serial DFU needs the .zip). Not the
    gdpr lineage's yet: its files share the Observer images' names (fw/<lineage>/ is L24-57)."""
    return image.get("lineage") != "gdpr" and (image["mcu"].startswith("esp32") or (image["mcu"].startswith("nrf52") and image["form"] == "zip"))


ROW = ("hw", "board", "base", "features", "mcu", "form", "file", "size", "sha256")


def hosted_release(index, tag):
    return next(r for r in index["releases"] if r["tag"] == tag)


def hosted_images(index, tag):
    return [i for i in hosted_release(index, tag)["images"] if hosted(i)]


def downloads(index, tag):
    """(repo, tag, file) of each hosted image: a lou revision's images come from up to four
    repositories, and each source release has its own tag (index.json from before them: one)."""
    release = hosted_release(index, tag)
    tags = {s["repo"]: s["tag"] for s in release.get("sources", [])}
    for i in hosted_images(index, tag):
        repo = i.get("repo", index["repo"])
        yield repo, tags.get(repo, tag), i["file"]


def main():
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
    dest = Path(site) / "fw" / tag
    dest.mkdir(parents=True, exist_ok=True)
    total = 0
    for image in images:
        path = Path(src) / image["file"]
        if not path.is_file():
            sys.exit(f"missing: {image['file']}")
        if not image["sha256"]:
            sys.exit(f"no sha256 in index.json: {image['file']}")
        if sha256(path) != image["sha256"]:
            sys.exit(f"sha256 differs: {image['file']}")
        shutil.copyfile(path, dest / image["file"])
        total += image["size"]
    with open(Path(site) / "fw" / "hosted.json", "w") as f:
        json.dump({
            "repo": hosted_release(index, tag).get("repo", index["repo"]),
            "tag": tag,
            "base": f"fw/{tag}/",
            "images": [{k: i[k] for k in ROW} for i in images],
        }, f, separators=(",", ":"))
        f.write("\n")
    print(f"{tag}: {len(images)} images, {total / 1e6:.0f} MB, in {dest}")


if __name__ == "__main__":
    main()
