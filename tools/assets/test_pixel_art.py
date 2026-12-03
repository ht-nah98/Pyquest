"""Tests for pixel_art.py. Run: npm run assets:test"""
import tempfile
import unittest
from pathlib import Path

from PIL import Image

import pixel_art


def frame(img: Image.Image, i: int, w: int) -> Image.Image:
    return img.crop((i * w, 0, (i + 1) * w, img.height))


def alphas(img: Image.Image) -> list[int]:
    return list(img.getchannel("A").tobytes())


class PixelArtTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.out = Path(cls.tmp.name)
        cls.entries = pixel_art.draw_all(cls.out)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_map_tiles_sheet(self):
        sheet = Image.open(self.out / "map-tiles.png")
        self.assertEqual(sheet.mode, "RGBA")
        self.assertEqual(sheet.size, (52 * 15, 15))
        # Ground tiles cover their whole cell.
        for i in range(52):
            self.assertNotIn(0, alphas(frame(sheet, i, 15)), f"frame {i} has a hole")

    def test_map_objects_sheet(self):
        sheet = Image.open(self.out / "map-objects.png")
        self.assertEqual(sheet.size, (len(pixel_art.OBJECTS) * 48, 48))
        for i, (letter, source, k) in enumerate(pixel_art.OBJECTS):
            f = frame(sheet, i, 48)
            self.assertIn(0, alphas(f), letter)
            # Standing on the bottom of the cell, centred.
            bottom = [f.getpixel((x, y))[3] for y in range(44, 48) for x in range(48)]
            self.assertTrue(any(bottom), f"{letter} does not stand on the cell's bottom")
            if source != "pine":
                with Image.open(pixel_art.LIB / f"{source}.png") as src:
                    want = src.convert("RGBA").resize((16 * k, 16 * k), Image.Resampling.NEAREST)
                left, top = (48 - 16 * k) // 2, 48 - 16 * k
                self.assertEqual(f.crop((left, top, left + 16 * k, 48)).tobytes(), want.tobytes(), letter)

    def test_grass_has_texture(self):
        sheet = Image.open(self.out / "map-tiles.png")
        colours = {frame(sheet, 0, 15).getpixel((x, y)) for x in range(15) for y in range(15)}
        self.assertGreaterEqual(len(colours), 4)

    def test_auto_tiles_differ_by_mask(self):
        sheet = Image.open(self.out / "map-tiles.png")
        for base in (pixel_art.ROAD, pixel_art.WATER, pixel_art.FENCE):
            tiles = {frame(sheet, base + m, 15).tobytes() for m in range(16)}
            self.assertEqual(len(tiles), 16, f"auto-tiles from {base} repeat")

    def test_water_centre_joins_its_neighbours(self):
        # Two full-mask water tiles side by side: the seam column matches the column next to it in colour family.
        sheet = Image.open(self.out / "map-tiles.png")
        centre = frame(sheet, pixel_art.WATER + 15, 15)
        left, right = centre.getpixel((0, 7)), centre.getpixel((14, 7))
        self.assertEqual(left[:3], right[:3])

    def test_characters(self):
        for name in ("hero-boy", "hero-girl", "pet-cat", "pet-dog"):
            img = Image.open(self.out / f"{name}.png")
            self.assertEqual(img.size, (16 * 8, 16), name)
            self.assertNotEqual(frame(img, 0, 16).tobytes(), frame(img, 1, 16).tobytes(), f"{name} does not walk")
            # left (2) and right (4) are mirror images
            self.assertEqual(
                frame(img, 2, 16).transpose(Image.Transpose.FLIP_LEFT_RIGHT).tobytes(),
                frame(img, 4, 16).tobytes(),
                name,
            )

    def test_entries(self):
        ids = {e["id"] for e in self.entries}
        self.assertTrue({"map-tiles", "map-objects", "hero-boy", "hero-girl", "pet-cat", "pet-dog", "farm-house"} <= ids)
        for e in self.entries:
            self.assertEqual(e["credit"], "drawn-by-script")
            self.assertTrue(e["pixel"])
            self.assertLessEqual(len(e.get("label", "")), 30)
            with Image.open(self.out / e["file"]) as img:
                size = img.size
            self.assertEqual(size, (e["width"] * e["frames"], e["height"]), e["id"])


if __name__ == "__main__":
    unittest.main()
