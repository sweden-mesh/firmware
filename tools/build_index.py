#!/usr/bin/env python3
"""Write index.json: every firmware image in the releases of the source repositories.

    python3 tools/build_index.py [owner/repo ...] > index.json

With no repository named, the three lou repositories (one lineage each) and the old
sweden-mesh/MeshCore-lou, which held core and Observer in one release up to lou-23 and stays
listed while the field uses those images. Releases are grouped by lou revision (lou-24,
lou-24rc2): one row per revision, its images from every repository that released it, each
image with its `repo` and `lineage` (core, observer, gdpr). The lineage is the release's own
firmware-index.json's when it names one, else the repository's (MeshCore-lou-<lineage>), else,
in the old repository, the image's base. Where the old repository and a lineage's own
repository both have a revision, that lineage's images come from its own. A release with no
images (a pointer release in MeshCore-lou) is no row, and a repository with no releases adds none.

The page reads this file instead of GitHub's API, so a visitor makes one request to
this site and is never rate limited. GITHUB_TOKEN, when set, raises the API limit for
this script; the releases are public either way.

The latest full release gets "hosted": "fw/<tag>/", and each image the site serves of it a
"path" (host_images.hosted_path: fw/<tag>/ for the old repository, fw/<lineage>/<tag>/ else).

Image names: <board>-<mcu>-v<x.y.z>-lou-<nn>-<features>-<hash>[-merged].<ext>, and the
older -ar-<nn>-<hash> names, which carried every feature. A pre-release has rc or rc<n> on
the revision (lou-20rc, lou-20rc2); the feature code rc is a token of its own after it.

A companion's name has no chip. It is the chip of the board's repeater image in the same release,
else what the image itself says (chip_of, "chip_read": true), read once per board and then taken
from the index.json already in the repository. "unknown" when neither says: never a guess.
"""
import json
import os
import re
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

import host_images

OLD_REPO = "sweden-mesh/MeshCore-lou"
REPOS = ["sweden-mesh/MeshCore-lou-core", "sweden-mesh/MeshCore-lou-observer",
         "sweden-mesh/MeshCore-lou-gdpr", OLD_REPO]
REVISION = re.compile(r"-lou-(\d+(?:rc\d*)?)$")
NAME = re.compile(
    r"^(?P<board>.+?)-(?P<mcu>esp32\w*|nrf52840|rp2040|rp2350|stm32\w*)"
    r"-v(?P<base_version>\d+\.\d+\.\d+)-(?:lou-(?P<rev>\d+(?:rc\d*)?)-(?P<features>[a-z]+)|ar-(?P<old_rev>\d+))"
    r"-[0-9a-f]+(?P<merged>-merged)?\.(?P<ext>bin|uf2|zip|hex)$")


# lou-22's companion images carry no MCU or features: the app shows 20 characters of the
# version, so the release's name comes first (scripts/build-matrix.sh -k companion).
COMPANION = re.compile(
    r"^(?P<board>.+?_companion_radio_\w+?)-v(?P<base_version>\d+\.\d+\.\d+)-lou-(?P<rev>\d+(?:rc\d*)?)"
    r"-[0-9a-f]+(?P<merged>-merged)?\.(?P<ext>bin|uf2|zip|hex)$")


def get(url):
    req = urllib.request.Request(url)
    if url.startswith("https://api.github.com/"):
        # Never on a release download: it redirects to a signed URL that takes no token.
        req.add_header("Accept", "application/vnd.github+json")
        token = os.environ.get("GITHUB_TOKEN")
        if token:
            req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.load(resp)


# The chip id in an ESP app image's header (esp_chip_id_t), and the family id in a UF2 block.
ESP_CHIPS = {0: "esp32", 2: "esp32s2", 5: "esp32c3", 9: "esp32s3", 12: "esp32c2", 13: "esp32c6",
             16: "esp32h2", 18: "esp32p4", 23: "esp32c5"}
UF2_FAMILIES = {0xe48bff56: "rp2040", 0xe48bff59: "rp2350", 0xada52840: "nrf52840"}


def read_head(url):
    """The first 32 bytes of a release file, not the file."""
    req = urllib.request.Request(url, headers={"Range": "bytes=0-31"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read(32)


def chip_of(head):
    """The chip an app .bin or a .uf2 says it is for, from its first 32 bytes; None if it does not."""
    if len(head) < 32:
        return None
    if head[0] == 0xE9:
        return ESP_CHIPS.get(int.from_bytes(head[12:14], "little"))
    if head[:4] == b"UF2\n" and head[9] & 0x20:   # flag 0x2000: a family id is present
        return UF2_FAMILIES.get(int.from_bytes(head[28:32], "little"))
    return None


def read_chips(images, known, read):
    """Fill in the chip of each companion board still "unknown", on all its files: from known
    {board: chip}, else read from its .bin, else its .uf2 (a Pico's .bin has no header)."""
    for board in sorted({i["board"] for i in images if i["mcu"] == "unknown"}):
        own = [i for i in images if i["board"] == board]
        if board not in known:
            files = [i["url"] for form in ("bin", "uf2") for i in own if i["form"] == form]
            known[board] = next(filter(None, (chip_of(read(url)) for url in files)), "unknown")
        for i in own:
            i["mcu"] = known[board]
            if known[board] != "unknown":
                i["chip_read"] = True
    return images


def chips_read(index):
    """{board: chip} an earlier index.json read from the images."""
    return {i["board"]: i["mcu"] for r in index["releases"] for i in r["images"] if i.get("chip_read")}


def companion(asset):
    m = COMPANION.match(asset["name"])
    if not m:
        return None
    board = m["board"]
    return {
        "board": board,
        "hw": re.sub(r"_companion_radio_\w+$", "", board),
        "type": "companion",
        "base": "companion",
        "features": "co",
        # a .bin does not say here: exact_mcus() and read_chips() find out
        "mcu": "nrf52840" if m["ext"] in ("uf2", "zip") else "unknown",
        "form": "merged" if m["merged"] else m["ext"],
        "file": asset["name"],
        "url": asset["browser_download_url"],
        "size": asset["size"],
        "sha256": (asset.get("digest") or "").removeprefix("sha256:"),
    }


def exact_mcus(images):
    """A companion .bin's name has no chip: take the chip of the same board's repeater image in the
    release (the same hw name, case aside), when there is one."""
    chips = {i["hw"].lower(): i["mcu"] for i in images if i["type"] == "repeater" and i["mcu"].startswith("esp32")}
    for i in images:
        if i["type"] == "companion" and i["mcu"] == "unknown":
            i["mcu"] = chips.get(i["hw"].lower(), "unknown")
    return images


def image(asset):
    m = NAME.match(asset["name"])
    if not m:
        return companion(asset)
    board = m["board"]
    form = "merged" if m["merged"] else m["ext"]
    return {
        "board": board,
        "hw": re.sub(r"_repeater(_observer_mqtt)?$", "", board),
        "type": "repeater",
        "base": "observer" if board.endswith("_observer_mqtt") else "core",
        "features": m["features"] or "arrc",
        "mcu": m["mcu"],
        "form": form,
        "file": asset["name"],
        "url": asset["browser_download_url"],
        "size": asset["size"],
        "sha256": (asset.get("digest") or "").removeprefix("sha256:"),
    }


def repo_lineage(repo):
    m = re.fullmatch(r"[^/]+/MeshCore-lou-(\w+)", repo)
    return m[1] if m else None


def images_of(repo, release):
    """The release's images. A firmware file whose name is not understood is left out, and the
    workflow run says so: a new chip's boards were missing from the page without a word."""
    images = []
    for asset in release["assets"]:
        i = image(asset)
        if i:
            images.append(i)
        elif re.search(r"-lou-\d.*\.(bin|uf2|zip|hex)$", asset["name"]):
            print(f"::warning::{repo} {release['tag_name']}: not on the page, name not understood: {asset['name']}",
                  file=sys.stderr)
    return images


def releases_of(repo, get_json):
    """Every release of repo that is not a draft, all pages; [] for a repository with none."""
    out, page = [], 1
    while True:
        batch = get_json(f"https://api.github.com/repos/{repo}/releases?per_page=50&page={page}")
        if not batch:
            return out
        out += [r for r in batch if not r["draft"]]
        page += 1


def release_lineage(repo, release, get_json):
    """The lineage the release's firmware-index.json names (release-candidate.sh writes `repo` and
    `lineage`, format 1), else the repository's; None in the old repository, which held two."""
    own = repo_lineage(repo)
    if own is None:
        return None
    asset = next((a for a in release["assets"] if a["name"] == "firmware-index.json"), None)
    if asset:
        index = get_json(asset["browser_download_url"])
        if index.get("lineage"):
            return index["lineage"]
    return own


def parts_left_out(release, get_json):
    """{(board, features): [part]} for the images the release's firmware-combinations.json says are
    built without some parts (lou-24 on, the boards where the full image does not fit); {} without it."""
    asset = next((a for a in release["assets"] if a["name"] == "firmware-combinations.json"), None)
    listed = get_json(asset["browser_download_url"]) if asset else {}
    if listed.get("format") != 1:
        return {}
    return {(i["board"], i["features"]): i["leftOut"] for i in listed["images"] if i["leftOut"]}


def build(repos, get_json, read=read_head, known=None):
    known = dict(known or {})
    groups = {}
    for repo in repos:
        for r in releases_of(repo, get_json):
            images = read_chips(exact_mcus(images_of(repo, r)), known, read)
            if not images:
                continue   # a pointer release: manifests only
            lineage = release_lineage(repo, r, get_json)
            left_out = parts_left_out(r, get_json)
            for i in images:
                if (i["board"], i["features"]) in left_out:
                    i["left_out"] = left_out[i["board"], i["features"]]
                i["repo"] = repo
                i["lineage"] = lineage or ("observer" if i["base"] == "observer" else "core")
            m = REVISION.search(r["tag_name"])
            groups.setdefault(m[1] if m else r["tag_name"], []).append({
                "repo": repo, "lineage": lineage, "tag": r["tag_name"], "prerelease": r["prerelease"],
                "published": r["published_at"] or r["created_at"], "url": r["html_url"], "images": images})
    releases = []
    for sources in groups.values():
        # A lineage's own repository wins over the old one for the same revision.
        own = {s["lineage"] for s in sources if s["lineage"]}
        for s in sources:
            if s["lineage"] is None:
                s["images"] = [i for i in s["images"] if i["lineage"] not in own]
        sources = [s for s in sources if s["images"]]
        first = next((s for s in sources if s["lineage"] == "observer"), sources[0])
        releases.append({
            "tag": first["tag"],
            "prerelease": any(s["prerelease"] for s in sources),
            "published": max(s["published"] or "" for s in sources),
            "url": first["url"],
            "repo": first["repo"],
            "sources": [{k: s[k] for k in ("repo", "lineage", "tag", "prerelease", "published", "url")}
                        for s in sources],
            "images": sorted((i for s in sources for i in s["images"]),
                             key=lambda i: (i["lineage"], i["board"], i["features"], i["form"])),
        })
    releases.sort(key=lambda r: r["published"] or "", reverse=True)
    # The site hosts the ESP32 images of one release, the latest full one, next to the page
    # (deploy.yml); the page offers to flash only the images of the release marked here.
    hosted = next((r for r in releases if not r["prerelease"]), None)
    if hosted:
        hosted["hosted"] = f"fw/{hosted['tag']}/"
        # Each hosted image's own place on the site (L24-57): Observer and gdpr share file names.
        tags = {s["repo"]: s["tag"] for s in hosted["sources"]}
        for i in hosted["images"]:
            if host_images.hosted(i):
                i["path"] = host_images.hosted_path(i, tags[i["repo"]])
    return {
        "repo": OLD_REPO,   # the page's "all releases" link until it shows the lineages (L24-46)
        "repos": list(repos),
        "generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "releases": releases,
    }


def main():
    old = Path(__file__).parent.parent / "index.json"
    known = chips_read(json.loads(old.read_text())) if old.is_file() else {}
    json.dump(build(sys.argv[1:] or REPOS, get, known=known), sys.stdout, indent=1)
    sys.stdout.write("\n")


if __name__ == "__main__":
    main()
