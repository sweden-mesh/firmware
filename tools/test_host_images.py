#!/usr/bin/env python3
"""What host_images.py downloads and hosts for a lou revision whose images come from several
repositories: each from its own release, each lineage in its own folder (L24-57), since the
Observer and gdpr images share file names; the old repository's images where they always were.

    python3 tools/test_host_images.py
"""
import re
import contextlib
import hashlib
import io
import json
import sys
import tempfile
import unittest
import unittest.mock
from pathlib import Path

import host_images
from host_images import downloads, hosted_images

OLD = "sweden-mesh/MeshCore-lou"
CORE, OBS, GDPR = (f"sweden-mesh/MeshCore-lou-{x}" for x in ("core", "observer", "gdpr"))
FIXTURE = Path(__file__).parent / "fixtures" / "index-lineages.json"


def row(file, repo=None, lineage=None, mcu="esp32s3", form="bin", base="observer"):
    r = {"file": file, "mcu": mcu, "form": form, "base": base}
    if repo:
        r["repo"], r["lineage"] = repo, lineage
    return r


def three_lineages():
    return {"repo": OLD, "releases": [{"tag": "v1.19.0-lou-24", "sources": [
        {"repo": CORE, "tag": "v1.18.9-lou-24"}, {"repo": OBS, "tag": "v1.19.0-lou-24"},
        {"repo": GDPR, "tag": "v1.19.1-lou-24"}], "images": [
        row("c.bin", CORE, "core", base="core"), row("o.bin", OBS, "observer"), row("o.bin", GDPR, "gdpr")]}]}


class Downloads(unittest.TestCase):
    def test_what_the_page_writes_over_usb_is_hosted(self):
        kinds = [("esp32s3", "bin"), ("esp32c3", "merged"), ("nrf52840", "zip"), ("rp2040", "uf2"), ("rp2350", "uf2"),
                 ("nrf52840", "uf2"), ("rp2040", "bin"), ("stm32wle5", "hex"), ("unknown", "uf2"), ("esp32p4", "bin"), ("esp32p4", "merged"), ("esp32c61", "bin")]
        self.assertEqual([k for k in kinds if host_images.hosted({"mcu": k[0], "form": k[1]})], kinds[:5])

    def test_the_esp32s_hosted_are_the_ones_the_flasher_knows(self):
        js = (Path(__file__).parent.parent / "flasher.js").read_text()
        kinds = re.search(r"/\^esp32\((.+?)\)\?\$/", js)[1].split("|")
        self.assertEqual(host_images.FLASHED_ESP32, {"esp32"} | {"esp32" + k for k in kinds})

    def test_an_index_from_before_the_lineages(self):
        index = {"repo": OLD, "releases": [{"tag": "v1.19.0-lou-22", "images": [
            row("a.bin"), row("b.uf2", mcu="nrf52840", form="uf2"), row("b.zip", mcu="nrf52840", form="zip")]}]}
        self.assertEqual(list(downloads(index, "v1.19.0-lou-22")),
                         [(OLD, "v1.19.0-lou-22", "a.bin", "fw/v1.19.0-lou-22/a.bin"),
                          (OLD, "v1.19.0-lou-22", "b.zip", "fw/v1.19.0-lou-22/b.zip")])

    def test_the_old_repository_keeps_its_folder(self):
        index = {"repo": OLD, "releases": [{"tag": "v1.19.0-lou-22", "sources": [
            {"repo": OLD, "tag": "v1.19.0-lou-22"}], "images": [row("o.bin", OLD, "observer")]}]}
        self.assertEqual(list(downloads(index, "v1.19.0-lou-22")),
                         [(OLD, "v1.19.0-lou-22", "o.bin", "fw/v1.19.0-lou-22/o.bin")])

    def test_each_image_from_its_own_release_in_its_lineages_folder(self):
        index = three_lineages()
        self.assertEqual([i["file"] for i in hosted_images(index, "v1.19.0-lou-24")], ["c.bin", "o.bin", "o.bin"])
        self.assertEqual(list(downloads(index, "v1.19.0-lou-24")),
                         [(CORE, "v1.18.9-lou-24", "c.bin", "fw/core/v1.18.9-lou-24/c.bin"),
                          (OBS, "v1.19.0-lou-24", "o.bin", "fw/observer/v1.19.0-lou-24/o.bin"),
                          (GDPR, "v1.19.1-lou-24", "o.bin", "fw/gdpr/v1.19.1-lou-24/o.bin")])

    def test_the_fixtures_paths_are_the_ones_hosted(self):
        index = json.loads(FIXTURE.read_text())
        release = next(r for r in index["releases"] if r.get("hosted"))
        paths = [d[3] for d in downloads(index, release["tag"])]
        self.assertEqual(paths, [i["path"] for i in hosted_images(index, release["tag"])])
        self.assertEqual(len(set(paths)), len(paths))
        self.assertEqual({p.split("/")[1] for p in paths}, {"core", "observer", "gdpr"})


class Site(unittest.TestCase):
    """main() on downloaded files: copied to their paths, checked, hosted.json per lineage."""

    def host(self, index, files):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            (tmp / "index.json").write_text(json.dumps(index))
            for rel, data in files.items():
                (tmp / "dl" / rel).parent.mkdir(parents=True, exist_ok=True)
                (tmp / "dl" / rel).write_bytes(data)
            sys.argv = ["host_images.py", str(tmp / "index.json"), index["releases"][0]["tag"],
                        str(tmp / "dl"), str(tmp / "site")]
            with contextlib.redirect_stdout(io.StringIO()):
                host_images.main()
            site = {str(p.relative_to(tmp / "site")): p.read_bytes()
                    for p in (tmp / "site").rglob("*") if p.is_file()}
            return site, json.loads(site.pop("fw/hosted.json"))

    def checked(self, index, data):
        for r in index["releases"]:
            for i in r["images"]:
                i.update(hw="Heltec_v3", board=i["file"], features="asarrc", size=len(data[i.get("repo")]),
                         sha256=hashlib.sha256(data[i.get("repo")]).hexdigest())
        return index

    def test_observer_and_gdpr_files_of_one_name_both_served(self):
        data = {CORE: b"core", OBS: b"observer", GDPR: b"gdpr"}
        index = self.checked(three_lineages(), data)
        site, hosted = self.host(index, {"core/v1.18.9-lou-24/c.bin": b"core",
                                         "observer/v1.19.0-lou-24/o.bin": b"observer",
                                         "gdpr/v1.19.1-lou-24/o.bin": b"gdpr"})
        self.assertEqual(site, {"fw/core/v1.18.9-lou-24/c.bin": b"core",
                                "fw/observer/v1.19.0-lou-24/o.bin": b"observer",
                                "fw/gdpr/v1.19.1-lou-24/o.bin": b"gdpr"})
        self.assertEqual([(r["lineage"], r["repo"], r["path"]) for r in hosted["images"]],
                         [("core", CORE, "fw/core/v1.18.9-lou-24/c.bin"),
                          ("observer", OBS, "fw/observer/v1.19.0-lou-24/o.bin"),
                          ("gdpr", GDPR, "fw/gdpr/v1.19.1-lou-24/o.bin")])

    def test_an_old_release_reads_as_before(self):
        # A flasher from before the lineages reads base + file: for the old repository that is the path.
        data = {None: b"x"}
        index = self.checked({"repo": OLD, "releases": [{"tag": "v1.19.0-lou-22", "images": [
            row("o.bin"), row("c.bin", base="core")]}]}, data)
        site, hosted = self.host(index, {"v1.19.0-lou-22/o.bin": b"x", "v1.19.0-lou-22/c.bin": b"x"})
        self.assertEqual(sorted(site), ["fw/v1.19.0-lou-22/c.bin", "fw/v1.19.0-lou-22/o.bin"])
        self.assertEqual(hosted["base"], "fw/v1.19.0-lou-22/")
        self.assertEqual([hosted["base"] + r["file"] for r in hosted["images"]], [r["path"] for r in hosted["images"]])
        self.assertEqual([r["lineage"] for r in hosted["images"]], ["observer", "core"])

    def test_a_wrong_file_stops_the_build(self):
        data = {CORE: b"core", OBS: b"observer", GDPR: b"gdpr"}
        index = self.checked(three_lineages(), data)
        with self.assertRaises(SystemExit) as e:
            # the Observer file where the gdpr one belongs: one download folder would do this
            self.host(index, {"core/v1.18.9-lou-24/c.bin": b"core", "observer/v1.19.0-lou-24/o.bin": b"observer",
                              "gdpr/v1.19.1-lou-24/o.bin": b"observer"})
        self.assertIn("sha256 differs: fw/gdpr/", str(e.exception))

    def test_two_images_at_one_path_stop_the_build(self):
        index = three_lineages()
        index["releases"][0]["images"][2]["path"] = "fw/observer/v1.19.0-lou-24/o.bin"
        index = self.checked(index, {CORE: b"c", OBS: b"o", GDPR: b"o"})
        with self.assertRaises(SystemExit) as e:
            self.host(index, {"core/v1.18.9-lou-24/c.bin": b"c", "observer/v1.19.0-lou-24/o.bin": b"o"})
        self.assertIn("two images at one path", str(e.exception))

    def once(self, files, limit=None, mode="--once"):
        """--once or --fits on a site that holds `files`; gives what is left and hosted.json's paths, or raises."""
        index = {"repo": OLD, "releases": [{"tag": "v1-lou-25", "images": [
            {**row(Path(p).name, OBS if "observer" in p else CORE, "observer" if "observer" in p else "core",
                   mcu="nrf52840" if p.endswith("zip") else "esp32s3",
                   form="zip" if p.endswith("zip") else "merged" if "-merged" in p else "bin"), "path": p}
            for p in files if p.startswith("fw/")]}]}
        with tempfile.TemporaryDirectory() as tmp:
            site = Path(tmp) / "site"
            for rel, data in files.items():
                (site / rel).parent.mkdir(parents=True, exist_ok=True)
                (site / rel).write_bytes(data)
            (Path(tmp) / "index.json").write_text(json.dumps(index))
            (site / "fw/hosted.json").write_text(json.dumps({"tag": "t", "images": [
                {"path": i["path"]} for i in index["releases"][0]["images"]]}))
            sys.argv = ["host_images.py", mode, str(Path(tmp) / "index.json"), "v1-lou-25", str(site)]
            with contextlib.redirect_stdout(io.StringIO()), \
                    unittest.mock.patch.object(host_images, "LIMIT", limit or host_images.LIMIT):
                host_images.main()
            rows = json.loads((site / "fw/hosted.json").read_text())
            self.assertEqual(rows["tag"], "t")
            (site / "fw/hosted.json").unlink()
            return (sorted(str(p.relative_to(site)) for p in site.rglob("*") if p.is_file()),
                    sorted(i["path"] for i in rows["images"]))

    SITE = {"index.html": b"page", "fw/core/a.bin": b"core", "fw/core/a-merged.bin": b"h" * 0x10000 + b"core",
            "fw/observer/a.bin": b"obs", "fw/observer/a-merged.bin": b"h" * 0x10000 + b"obs",
            "fw/core/alone.bin": b"no merged file", "fw/core/n.zip": b"nrf"}

    def test_a_program_is_served_from_its_merged_file(self):
        kept = ["fw/core/a-merged.bin", "fw/core/alone.bin", "fw/core/n.zip", "fw/observer/a-merged.bin"]
        self.assertEqual(self.once(self.SITE), (kept + ["index.html"], kept))

    def test_fits_says_the_same_and_changes_nothing(self):
        images = sorted(p for p in self.SITE if p.startswith("fw/"))
        self.assertEqual(self.once(self.SITE, mode="--fits"), (sorted(self.SITE), images))

    def test_a_program_that_is_not_the_end_of_its_merged_file_stops_the_build(self):
        for merged in (b"h" * 0x10000 + b"other", b"h" * 0xffff + b"core", b"core"):
            for mode in ("--fits", "--once"):
                with self.assertRaises(SystemExit) as e:
                    self.once({"fw/core/a.bin": b"core", "fw/core/a-merged.bin": merged}, mode=mode)
                self.assertIn("not the end of its merged file: fw/core/a.bin", str(e.exception))

    def test_a_site_over_the_limit_stops_the_build(self):
        # The size that counts is without the programs: 4 + 0x10004 + 0x10003 + 14 + 3, and hosted.json's own.
        rows = len(json.dumps({"tag": "t", "images": [{"path": p} for p in self.SITE if p.startswith("fw/")]}))
        size = sum(len(d) for p, d in self.SITE.items() if p not in ("fw/core/a.bin", "fw/observer/a.bin")) + rows
        for mode in ("--fits", "--once"):
            self.once(self.SITE, limit=size, mode=mode)
            with self.assertRaises(SystemExit) as e:
                self.once(self.SITE, limit=size - 1, mode=mode)
            self.assertIn("GitHub Pages allows 1 GB", str(e.exception))
        self.assertLess(host_images.LIMIT, 1_000_000_000)

    def test_the_deploy_checks_before_the_upload_to_r2_and_takes_away_after_it(self):
        lines = [l.strip().removeprefix("run: ") for l in
                 (Path(__file__).parent.parent / ".github/workflows/deploy.yml").read_text().splitlines()]
        end = ' index.json "${{ steps.release.outputs.tag }}" _site'
        first, upload = (next(n for n, l in enumerate(lines) if l.startswith("aws s3 " + start))
                         for start in ("sync _site/fw/", "cp _site/fw/hosted.json"))
        self.assertLess(lines.index("python3 tools/host_images.py --fits" + end), first)
        once = lines.index("python3 tools/host_images.py --once" + end)
        self.assertLess(upload, once)
        self.assertLess(once, next(n for n, l in enumerate(lines) if "upload-pages-artifact@" in l))
        # Only GitHub's own deploy step may fail and be tried again.
        self.assertEqual([lines[n - 1] for n, l in enumerate(lines) if l.startswith("continue-on-error")],
                         ["uses: actions/deploy-pages@v4"])


if __name__ == "__main__":
    unittest.main()
