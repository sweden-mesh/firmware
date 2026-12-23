#!/usr/bin/env python3
"""What host_images.py downloads and hosts for a lou revision whose images come from several
repositories: each from its own release, and no gdpr image yet (its files share the Observer
names; fw/<lineage>/ is L24-57).

    python3 tools/test_host_images.py
"""
import unittest

from host_images import downloads, hosted_images

OLD = "sweden-mesh/MeshCore-lou"


def row(file, repo=None, lineage=None, mcu="esp32s3", form="bin"):
    r = {"file": file, "mcu": mcu, "form": form}
    if repo:
        r["repo"], r["lineage"] = repo, lineage
    return r


class Downloads(unittest.TestCase):
    def test_an_index_from_before_the_lineages(self):
        index = {"repo": OLD, "releases": [{"tag": "v1.19.0-lou-22", "images": [
            row("a.bin"), row("b.uf2", mcu="nrf52840", form="uf2"), row("b.zip", mcu="nrf52840", form="zip")]}]}
        self.assertEqual(list(downloads(index, "v1.19.0-lou-22")),
                         [(OLD, "v1.19.0-lou-22", "a.bin"), (OLD, "v1.19.0-lou-22", "b.zip")])

    def test_each_image_from_its_own_release_and_no_gdpr(self):
        core, obs, gdpr = (f"sweden-mesh/MeshCore-lou-{x}" for x in ("core", "observer", "gdpr"))
        index = {"repo": OLD, "releases": [{"tag": "v1.19.0-lou-24", "sources": [
            {"repo": core, "tag": "v1.18.9-lou-24"}, {"repo": obs, "tag": "v1.19.0-lou-24"},
            {"repo": gdpr, "tag": "v1.19.1-lou-24"}], "images": [
            row("c.bin", core, "core"), row("o.bin", obs, "observer"), row("o.bin", gdpr, "gdpr")]}]}
        self.assertEqual([i["file"] for i in hosted_images(index, "v1.19.0-lou-24")], ["c.bin", "o.bin"])
        self.assertEqual(list(downloads(index, "v1.19.0-lou-24")),
                         [(core, "v1.18.9-lou-24", "c.bin"), (obs, "v1.19.0-lou-24", "o.bin")])


if __name__ == "__main__":
    unittest.main()
