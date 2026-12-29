#!/usr/bin/env python3
"""Image names as build_index.py reads them: the revision may end in rc or rc<n> (a
pre-release, lou-20rc), and that is never the feature code rc, which is its own token.

    python3 tools/test_build_index.py
"""
import contextlib
import io
import re
import unittest
from pathlib import Path

from build_index import NAME, OLD_REPO, REPOS, build, chip_of, chips_read, exact_mcus, image, images_of

HEAD = "Heltec_v3_repeater_observer_mqtt-esp32s3-v1.18.0-"


def parse(name):
    return image({"name": name, "browser_download_url": "u", "size": 1, "digest": "sha256:ab"})


class Names(unittest.TestCase):
    def test_release(self):
        self.assertEqual(NAME.match(HEAD + "lou-18-arrc-ac8f1a6.bin")["rev"], "18")
        self.assertEqual(parse(HEAD + "lou-18-arrc-ac8f1a6.bin")["features"], "arrc")
        self.assertEqual(parse(HEAD + "lou-18-rc-ac8f1a6.bin")["features"], "rc")

    def test_prerelease_revision_is_not_a_feature(self):
        for rev in ("20rc", "20rc2", "20rc13"):
            for features in ("ar", "rc", "arrc"):
                name = f"{HEAD}lou-{rev}-{features}-ac8f1a6.bin"
                m = NAME.match(name)
                self.assertIsNotNone(m, name)
                self.assertEqual(m["rev"], rev, name)
                self.assertEqual(parse(name)["features"], features, name)

    def test_prerelease_forms(self):
        self.assertEqual(parse(HEAD + "lou-20rc-arrc-ac8f1a6-merged.bin")["form"], "merged")
        self.assertEqual(parse("RAK_4631_repeater-nrf52840-v1.18.0-lou-20rc2-ar-0d1e2f3.zip")["form"], "zip")
        self.assertEqual(parse(HEAD + "lou-20rc-rc-ac8f1a6.bin")["base"], "observer")

    def test_a_name_without_features_is_no_image(self):
        # "rc" glued to the revision is the pre-release mark, so no feature code is left.
        self.assertIsNone(parse(HEAD + "lou-20rc-ac8f1a6.bin"))
        self.assertIsNone(parse(HEAD + "lou-20rcx-ar-ac8f1a6.bin"))

    def test_old_names_carry_every_feature(self):
        self.assertEqual(parse("Heltec_v3_repeater_observer_mqtt-esp32s3-v1.17.1-ar-14-ac8f1a6.bin")["features"], "arrc")

    def test_the_pico_2s_chip_is_known(self):
        got = parse("Pico2W_repeater-rp2350-v1.19.0-lou-24-asarrc-2368e57.uf2")
        self.assertEqual([got[k] for k in ("hw", "type", "mcu", "form", "features")],
                         ["Pico2W", "repeater", "rp2350", "uf2", "asarrc"])

    def test_a_firmware_file_that_is_not_understood_is_named_in_the_run(self):
        names = ["Pico2W_repeater-rp2350-v1.19.0-lou-24-asarrc-2368e57.uf2",
                 "New_repeater-newchip9-v1.19.0-lou-24-asarrc-2368e57.bin",
                 "Heltec_v3_repeater-esp32s3-v1.19.0-lou-24-asarrc-2368e57.json", "SHA256SUMS", "firmware-index.json"]
        err = io.StringIO()
        with contextlib.redirect_stderr(err):
            got = images_of("r/x", {"tag_name": "v1", "assets": [
                {"name": n, "browser_download_url": "u", "size": 1, "digest": "sha256:ab"} for n in names]})
        self.assertEqual([i["file"] for i in got], names[:1])
        self.assertEqual(err.getvalue().splitlines(),
                         ["::warning::r/x v1: not on the page, name not understood: " + names[1]])


class Companions(unittest.TestCase):
    """lou-22's companion images: <env>-v<x.y.z>-lou-<nn>-<hash>, no MCU or features."""

    def test_a_companion_is_its_own_type(self):
        i = parse("heltec_v4_companion_radio_ble-v1.19.0-lou-22rc-a3c149c.bin")
        self.assertEqual((i["type"], i["base"], i["features"], i["hw"], i["form"]),
                         ("companion", "companion", "co", "heltec_v4", "bin"))
        self.assertEqual(parse("heltec_v4_companion_radio_ble-v1.19.0-lou-22rc-a3c149c-merged.bin")["form"], "merged")
        self.assertEqual(parse("t1000e_companion_radio_ble-v1.19.0-lou-22-a3c149c.uf2")["mcu"], "nrf52840")

    def test_a_repeater_is_never_read_as_a_companion(self):
        i = parse("heltec_v4_repeater-esp32s3-v1.19.0-lou-22rc-asarrc-a3c149c.bin")
        self.assertEqual((i["type"], i["features"]), ("repeater", "asarrc"))
        self.assertIsNone(parse("heltec_v4_repeater-v1.19.0-lou-22rc-a3c149c.bin"))
        for form in ("", "-merged"):   # a chip the list did not know left its boards out of the page
            i = parse(f"EtherMesh_1W_repeater_observer_mqtt-esp32p4-v1.19.0-lou-24-asarrc-208067e{form}.bin")
            self.assertEqual((i["mcu"], i["hw"], i["features"]), ("esp32p4", "EtherMesh_1W", "asarrc"))

    def test_the_exact_esp32_comes_from_the_boards_repeater(self):
        images = exact_mcus([parse("heltec_v4_repeater-esp32s3-v1.19.0-lou-22rc-asarrc-a3c149c.bin"),
                             parse("heltec_v4_companion_radio_ble-v1.19.0-lou-22rc-a3c149c.bin"),
                             parse("Lonely_companion_radio_ble-v1.19.0-lou-22rc-a3c149c.bin")])
        self.assertEqual([i["mcu"] for i in images], ["esp32s3", "esp32s3", "unknown"])


# Fixtures for build(): GitHub's release list per repository, and the firmware-index.json assets.
OBS = "sweden-mesh/MeshCore-lou-observer"
CORE = "sweden-mesh/MeshCore-lou-core"
GDPR = "sweden-mesh/MeshCore-lou-gdpr"


def asset(name, repo, tag):
    return {"name": name, "browser_download_url": f"https://github.com/{repo}/releases/download/{tag}/{name}",
            "size": 1, "digest": "sha256:ab"}


def release(repo, tag, names, prerelease=False, published="2027-01-10T00:00:00Z", index=False):
    assets = [asset(n, repo, tag) for n in names]
    if index:
        assets.append(asset("firmware-index.json", repo, tag))
    return {"tag_name": tag, "draft": False, "prerelease": prerelease, "published_at": published,
            "created_at": published, "html_url": f"https://github.com/{repo}/releases/tag/{tag}", "assets": assets}


OBS_BIN = "Heltec_v3_repeater_observer_mqtt-esp32s3-v1.19.0-lou-24-asarrc-1a2b3c4.bin"
CORE_BIN = "Heltec_v3_repeater-esp32s3-v1.19.0-lou-24-asarrc-1a2b3c4.bin"
OLD22 = ["Heltec_v3_repeater_observer_mqtt-esp32s3-v1.19.0-lou-22-asarrc-a3c149c.bin",
         "Heltec_v3_repeater-esp32s3-v1.19.0-lou-22-asarrc-a3c149c.bin"]
POINTER = ["Heltec_v3_repeater_observer_mqtt-asarrc.json", "Heltec_v3_repeater_observer_mqtt-ar.json"]


def esp(chip):
    """The first 32 bytes of an ESP app image for chip id `chip`."""
    return bytes([0xE9, 6, 2, 0x2F]) + bytes(8) + chip.to_bytes(2, "little") + bytes(18)


def uf2(family):
    return b"UF2\n\x57\x51\x5d\x9e\x00\x20\x00\x00" + bytes(16) + family.to_bytes(4, "little")


def run(lists, indexes=None, repos=REPOS, heads=None, known=None):
    """build() over lists {repo: [release]}; a repository not in lists has no releases."""
    indexes = indexes or {}
    seen = []

    def get_json(url):
        seen.append(url)
        if url.startswith("https://api.github.com/repos/"):
            repo = url.removeprefix("https://api.github.com/repos/").split("/releases")[0]
            page = int(url.rsplit("page=", 1)[1])
            return lists.get(repo, []) if page == 1 else []
        return indexes[url]

    def read(url):
        seen.append(url)
        return heads[url.rsplit("/", 1)[1]]
    return build(repos, get_json, read, known), seen


def by_tag(index):
    return {r["tag"]: r for r in index["releases"]}


def companion_files(hw, *exts, rev="24"):
    return [f"{hw}_companion_radio_ble-v1.19.0-lou-{rev}-1a2b3c4{e}" for e in exts]


class Chips(unittest.TestCase):
    """The chip of a companion board with no repeater image in the release: read from its image."""

    def test_the_header_says_the_chip(self):
        self.assertEqual([chip_of(esp(n)) for n in (0, 5, 9, 13, 18)], ["esp32", "esp32c3", "esp32s3", "esp32c6", "esp32p4"])
        self.assertEqual([chip_of(uf2(n)) for n in (0xe48bff56, 0xe48bff59)], ["rp2040", "rp2350"])
        for head in (esp(999), uf2(1), bytes(32), b"\xe9", b""):
            self.assertIsNone(chip_of(head))

    def test_each_board_gets_what_its_image_says(self):
        boards = {"DFRobot_LoRaWAN_ESP32S3": (9, "esp32s3"), "ThinkNode_M2": (9, "esp32s3"),
                  "ThinkNode_M5": (9, "esp32s3"), "Ebyte_EoRa-S3": (9, "esp32s3"),
                  "Xiao_C3": (5, "esp32c3"), "Old_board": (0, "esp32")}
        names, heads = [], {}
        for hw, (chip, _) in boards.items():
            files = companion_files(hw, ".bin", "-merged.bin")
            names += files
            heads[files[0]] = esp(chip)
        r = run({CORE: [release(CORE, "v1.19.0-lou-24", names)]}, heads=heads)[0]["releases"][0]
        self.assertEqual({(i["hw"], i["mcu"], i["chip_read"]) for i in r["images"]},
                         {(hw, mcu, True) for hw, (_, mcu) in boards.items()})
        self.assertTrue(all("path" in i for i in r["images"]))

    def test_a_picos_chip_is_in_its_uf2(self):
        names = companion_files("PicoW", ".bin", ".uf2")
        r = run({CORE: [release(CORE, "v1.19.0-lou-24", names)]},
                heads={names[0]: bytes(32), names[1]: uf2(0xe48bff56)})[0]["releases"][0]
        self.assertEqual([i["mcu"] for i in r["images"]], ["rp2040", "rp2040"])
        self.assertTrue(any("path" in i for i in r["images"]))   # the page hosts it (hidden behind ?rp2 for now)

    def test_an_image_that_does_not_say_is_unknown_and_not_hosted(self):
        names = companion_files("Odd", ".bin", "-merged.bin")
        r = run({CORE: [release(CORE, "v1.19.0-lou-24", names)]}, heads={names[0]: esp(999)})[0]["releases"][0]
        self.assertEqual([i["mcu"] for i in r["images"]], ["unknown", "unknown"])
        self.assertFalse(any("path" in i or "chip_read" in i for i in r["images"]))

    def test_a_board_is_read_once_and_then_known_from_the_index(self):
        new, old = companion_files("ThinkNode_M2", ".bin"), companion_files("ThinkNode_M2", ".bin", rev="23")
        lists = {CORE: [release(CORE, "v1.19.0-lou-24", new)],
                 OLD_REPO: [release(OLD_REPO, "v1.19.0-lou-23", old, published="2026-12-01T00:00:00Z")]}
        index, seen = run(lists, heads={new[0]: esp(9)})
        self.assertEqual(len([u for u in seen if u.endswith(".bin")]), 1)
        self.assertEqual(chips_read(index), {"ThinkNode_M2_companion_radio_ble": "esp32s3"})
        again, seen = run(lists, known=chips_read(index))
        self.assertEqual([u for u in seen if u.endswith(".bin")], [])
        self.assertEqual(again["releases"], index["releases"])

    def test_a_board_with_a_repeater_is_not_read(self):
        names = [CORE_BIN] + companion_files("Heltec_v3", ".bin")
        index, seen = run({CORE: [release(CORE, "v1.19.0-lou-24", names)]})
        self.assertEqual({i["mcu"] for i in index["releases"][0]["images"]}, {"esp32s3"})
        self.assertFalse([u for u in seen if u.endswith(".bin")])


class Workflows(unittest.TestCase):
    def test_the_index_run_passes_the_deploy_every_secret_it_reads(self):
        # A called workflow sees no other secret, and the R2 upload is then skipped in silence (FP-4).
        flows = Path(__file__).parent.parent / ".github" / "workflows"
        deploy, index = (flows / "deploy.yml").read_text(), (flows / "index.yml").read_text()
        reads = set(re.findall(r"secrets\.(\w+)", deploy))
        self.assertEqual(len(reads), 3)
        self.assertEqual(set(re.findall(r"^      (\w+): \{required: true\}$", deploy, re.M)), reads)
        call = index.split("uses: ./.github/workflows/deploy.yml")[1]
        self.assertEqual(set(re.findall(r"^      (\w+): \$\{\{ secrets\.\1 \}\}$", call, re.M)), reads)


class Lineages(unittest.TestCase):
    def test_the_default_list_is_the_three_lou_repositories_and_the_old_one(self):
        self.assertEqual(REPOS, [CORE, OBS, GDPR, OLD_REPO])

    def test_repositories_with_no_releases_add_nothing(self):
        index, seen = run({})
        self.assertEqual(index["releases"], [])
        self.assertEqual(index["repos"], REPOS)
        self.assertEqual(len([u for u in seen if "api.github.com" in u]), 4)

    def test_old_releases_stay_with_a_lineage_per_image(self):
        index, _ = run({OLD_REPO: [release(OLD_REPO, "v1.19.0-lou-22", OLD22)]})
        r = by_tag(index)["v1.19.0-lou-22"]
        self.assertEqual(r["hosted"], "fw/v1.19.0-lou-22/")
        self.assertEqual(r["repo"], OLD_REPO)
        self.assertEqual(r["sources"][0]["lineage"], None)
        self.assertEqual(sorted((i["lineage"], i["repo"]) for i in r["images"]),
                         [("core", OLD_REPO), ("observer", OLD_REPO)])
        # the old repository's images stay where every link before the lineages points
        self.assertEqual(sorted(i["path"] for i in r["images"]),
                         sorted(f"fw/v1.19.0-lou-22/{n}" for n in OLD22))

    def test_only_the_hosted_releases_served_images_get_a_path(self):
        uf2 = "RAK_4631_repeater-nrf52840-v1.19.0-lou-22-asarrc-a3c149c.uf2"
        lists = {OLD_REPO: [release(OLD_REPO, "v1.19.0-lou-22", OLD22 + [uf2]),
                            release(OLD_REPO, "v1.19.0-lou-21", [n.replace("lou-22", "lou-21") for n in OLD22],
                                    published="2026-12-01T00:00:00Z")]}
        index, _ = run(lists)
        r = by_tag(index)
        self.assertEqual(sorted(i["file"] for i in r["v1.19.0-lou-22"]["images"] if "path" in i), sorted(OLD22))
        self.assertFalse(any("path" in i for i in r["v1.19.0-lou-21"]["images"]))

    def test_a_hosted_images_folder_carries_its_own_releases_tag(self):
        core_bin = CORE_BIN.replace("v1.19.0", "v1.18.9")
        lists = {CORE: [release(CORE, "v1.18.9-lou-24", [core_bin])],
                 OBS: [release(OBS, "v1.19.0-lou-24", [OBS_BIN])]}
        r = run(lists)[0]["releases"][0]
        self.assertEqual(r["tag"], "v1.19.0-lou-24")
        self.assertEqual(sorted(i["path"] for i in r["images"]),
                         [f"fw/core/v1.18.9-lou-24/{core_bin}", f"fw/observer/v1.19.0-lou-24/{OBS_BIN}"])

    def test_a_pointer_release_is_no_row(self):
        lists = {OLD_REPO: [release(OLD_REPO, "v1.19.0-lou-24", POINTER, published="2027-01-20T00:00:00Z"),
                            release(OLD_REPO, "v1.19.0-lou-22", OLD22, published="2026-12-01T00:00:00Z")],
                 OBS: [release(OBS, "v1.19.0-lou-24", [OBS_BIN], index=True)]}
        idx = {f"https://github.com/{OBS}/releases/download/v1.19.0-lou-24/firmware-index.json":
               {"format": 1, "repo": OBS, "lineage": "observer"}}
        index, _ = run(lists, idx)
        r = by_tag(index)["v1.19.0-lou-24"]
        self.assertEqual([s["repo"] for s in r["sources"]], [OBS])
        self.assertEqual([i["repo"] for i in r["images"]], [OBS])
        self.assertEqual(r["url"], f"https://github.com/{OBS}/releases/tag/v1.19.0-lou-24")
        self.assertEqual(r["hosted"], "fw/v1.19.0-lou-24/")
        self.assertNotIn("hosted", by_tag(index)["v1.19.0-lou-22"])

    def test_a_revision_is_one_row_over_the_lineages(self):
        gdpr_bin = OBS_BIN   # gdpr images carry the Observer boards' names
        lists = {CORE: [release(CORE, "v1.19.0-lou-24", [CORE_BIN], index=True)],
                 OBS: [release(OBS, "v1.19.0-lou-24", [OBS_BIN], index=True, published="2027-01-11T00:00:00Z")],
                 GDPR: [release(GDPR, "v1.19.0-lou-24", [gdpr_bin], index=True, published="2027-02-01T00:00:00Z")]}
        idx = {f"https://github.com/{repo}/releases/download/v1.19.0-lou-24/firmware-index.json":
               {"format": 1, "repo": repo, "lineage": lineage}
               for repo, lineage in ((CORE, "core"), (OBS, "observer"), (GDPR, "gdpr"))}
        index, _ = run(lists, idx)
        self.assertEqual(len(index["releases"]), 1)
        r = index["releases"][0]
        self.assertEqual((r["tag"], r["repo"], r["published"], r["prerelease"]),
                         ("v1.19.0-lou-24", OBS, "2027-02-01T00:00:00Z", False))
        self.assertEqual(sorted((i["lineage"], i["base"], i["repo"]) for i in r["images"]),
                         [("core", "core", CORE), ("gdpr", "observer", GDPR), ("observer", "observer", OBS)])
        self.assertEqual(sorted(s["lineage"] for s in r["sources"]), ["core", "gdpr", "observer"])
        # one folder per lineage and source tag: the Observer and gdpr files share a name
        self.assertEqual(sorted(i["path"] for i in r["images"]),
                         [f"fw/core/v1.19.0-lou-24/{CORE_BIN}", f"fw/gdpr/v1.19.0-lou-24/{OBS_BIN}",
                          f"fw/observer/v1.19.0-lou-24/{OBS_BIN}"])

    def test_the_lineage_comes_from_the_releases_index(self):
        lists = {GDPR: [release(GDPR, "v1.19.0-lou-24rc1", [OBS_BIN.replace("lou-24", "lou-24rc1")],
                                prerelease=True, index=True)]}
        url = f"https://github.com/{GDPR}/releases/download/v1.19.0-lou-24rc1/firmware-index.json"
        index, seen = run(lists, {url: {"format": 1, "repo": GDPR, "lineage": "gdpr-test"}})
        self.assertIn(url, seen)
        self.assertEqual(index["releases"][0]["images"][0]["lineage"], "gdpr-test")
        self.assertNotIn("hosted", index["releases"][0])
        # an index from before repo/lineage (or none at all): the repository's name
        index, _ = run(lists, {url: {"format": 1}})
        self.assertEqual(index["releases"][0]["images"][0]["lineage"], "gdpr")

    def combos(self, listed):
        names = ["wio-e5_repeater-stm32wl-v1.19.0-lou-24-asar-1a2b3c4.hex",
                 "wio-e5_repeater-stm32wl-v1.19.0-lou-24-as-1a2b3c4.hex", CORE_BIN]
        r = release(CORE, "v1.19.0-lou-24", names)
        r["assets"].append(asset("firmware-combinations.json", CORE, "v1.19.0-lou-24"))
        url = f"https://github.com/{CORE}/releases/download/v1.19.0-lou-24/firmware-combinations.json"
        idx, _ = run({CORE: [r]}, {url: listed})
        return {(i["hw"], i["features"]): i.get("left_out") for i in idx["releases"][0]["images"]}

    LISTED = [{"board": "wio-e5_repeater", "features": "asar", "leftOut": ["retx", "upkeep"]},
              {"board": "wio-e5_repeater", "features": "as", "leftOut": []},
              {"board": "Heltec_v3_repeater", "features": "asarrc", "leftOut": []}]

    def test_an_image_says_which_parts_it_is_built_without(self):
        self.assertEqual(self.combos({"format": 1, "images": self.LISTED}),
                         {("wio-e5", "asar"): ["retx", "upkeep"], ("wio-e5", "as"): None, ("Heltec_v3", "asarrc"): None})

    def test_a_list_in_another_format_is_not_read(self):
        self.assertEqual(set(self.combos({"format": 2, "images": self.LISTED}).values()), {None})

    def test_a_lineages_own_repository_wins_over_the_old_one(self):
        old = [n.replace("lou-22", "lou-24rc1").replace("a3c149c", "9f9f9f9") for n in OLD22]
        new = OBS_BIN.replace("lou-24", "lou-24rc1")
        lists = {OLD_REPO: [release(OLD_REPO, "v1.19.0-lou-24rc1", old, prerelease=True)],
                 OBS: [release(OBS, "v1.19.0-lou-24rc1", [new], prerelease=True)]}
        index, _ = run(lists)
        r = index["releases"][0]
        self.assertEqual(sorted((i["lineage"], i["repo"]) for i in r["images"]),
                         [("core", OLD_REPO), ("observer", OBS)])
        self.assertTrue(r["prerelease"])

    def test_the_final_lou_24_replaces_lou_22_as_the_hosted_one(self):
        # As the lineages come out one by one; the old repository's lou-22 is GitHub's Latest there.
        old = release(OLD_REPO, "v1.19.0-lou-22", OLD22, published="2026-12-01T00:00:00Z")
        core = release(CORE, "v1.19.0-lou-24", [CORE_BIN], published="2027-01-10T00:00:00Z")
        obs = release(OBS, "v1.19.0-lou-24", [OBS_BIN], published="2027-01-10T01:00:00Z")
        for lists, files in (({CORE: [core], OLD_REPO: [old]}, [CORE_BIN]),
                             ({CORE: [core], OBS: [obs], OLD_REPO: [old]}, [CORE_BIN, OBS_BIN])):
            index = run(lists)[0]
            hosted = [r for r in index["releases"] if "hosted" in r]
            self.assertEqual([r["tag"] for r in hosted], ["v1.19.0-lou-24"])
            self.assertEqual([i["file"] for i in hosted[0]["images"] if "path" in i], files)

    def test_a_revision_with_only_a_pointer_release_is_no_row(self):
        index, _ = run({OLD_REPO: [release(OLD_REPO, "v1.19.0-lou-24", POINTER)]})
        self.assertEqual(index["releases"], [])

    def test_a_revision_is_a_prerelease_while_any_lineage_has_it_as_one(self):
        lists = {CORE: [release(CORE, "v1.19.0-lou-24", [CORE_BIN])],
                 OBS: [release(OBS, "v1.19.0-lou-24", [OBS_BIN], prerelease=True)]}
        r = run(lists)[0]["releases"][0]
        self.assertTrue(r["prerelease"])
        self.assertNotIn("hosted", r)

    def test_drafts_are_skipped(self):
        r = release(OBS, "v1.19.0-lou-24", [OBS_BIN])
        r["draft"] = True
        self.assertEqual(run({OBS: [r]})[0]["releases"], [])


if __name__ == "__main__":
    unittest.main()
