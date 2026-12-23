#!/usr/bin/env python3
"""Image names as build_index.py reads them: the revision may end in rc or rc<n> (a
pre-release, lou-20rc), and that is never the feature code rc, which is its own token.

    python3 tools/test_build_index.py
"""
import unittest

from build_index import NAME, OLD_REPO, REPOS, build, exact_mcus, image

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

    def test_the_exact_esp32_comes_from_the_boards_repeater(self):
        images = exact_mcus([parse("heltec_v4_repeater-esp32s3-v1.19.0-lou-22rc-asarrc-a3c149c.bin"),
                             parse("heltec_v4_companion_radio_ble-v1.19.0-lou-22rc-a3c149c.bin"),
                             parse("Lonely_companion_radio_ble-v1.19.0-lou-22rc-a3c149c.bin")])
        self.assertEqual([i["mcu"] for i in images], ["esp32s3", "esp32s3", "esp32"])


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


def run(lists, indexes=None, repos=REPOS):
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
    return build(repos, get_json), seen


def by_tag(index):
    return {r["tag"]: r for r in index["releases"]}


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
