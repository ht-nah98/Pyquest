"""Draws the 🗺️ Bản đồ phiêu lưu pictures pixel by pixel: the tile sheet of draw_map, four walking characters and farm
objects (spec 2026-12-03 §5.4, ADR 0017). No AI, no source images: every picture is a letter grid or a few shapes here.

usage: python3 tools/assets/pixel_art.py            # writes into content/assets/library and the manifest
       python3 tools/assets/pixel_art.py --preview  # also writes assets/previews/map-pixel-preview.png
"""
from __future__ import annotations

import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
LIB = ROOT / "content/assets/library"
PREVIEW = ROOT / "assets/previews/map-pixel-preview.png"

T = 15  # one map cell, drawn x2 on the 30 px grid
# Frame order of map-tiles.png. pyquest's draw_map uses the same numbers (ADR 0017): keep them in step.
GRASS, ROAD, WATER, WOOD, FENCE, PINE, ROUND_TREE, FLOWER, BUSH, STONE = 0, 3, 19, 35, 36, 52, 53, 54, 55, 56
FRAMES = 57
N, E, S, W = 1, 2, 4, 8  # neighbour of the same kind on that side

RGBA = tuple[int, int, int, int]
CLEAR: RGBA = (0, 0, 0, 0)
OUTLINE: RGBA = (38, 36, 52, 255)


def c(r: int, g: int, b: int) -> RGBA:
    return (r, g, b, 255)


PAL: dict[str, RGBA] = {
    "k": OUTLINE,
    "s": c(255, 206, 162), "m": c(244, 148, 150),
    "h": c(112, 70, 42), "H": c(78, 46, 30),
    "y": c(214, 120, 58), "Y": c(170, 84, 40),
    "b": c(66, 132, 226), "B": c(42, 88, 172),
    "r": c(230, 84, 104), "R": c(172, 52, 80),
    "p": c(70, 66, 104), "w": c(255, 255, 255),
    "o": c(244, 156, 64), "O": c(204, 104, 40),
    "n": c(206, 156, 104), "N": c(138, 92, 58),
    "c": c(252, 236, 208),
}

GRASS_C, GRASS_DARK, GRASS_LIGHT = c(104, 180, 58), c(80, 150, 46), c(138, 206, 80)
DIRT, DIRT_DARK, DIRT_LIGHT = c(204, 160, 104), c(160, 116, 70), c(226, 190, 138)
WATER_C, WATER_DEEP, WATER_LIGHT = c(70, 148, 224), c(54, 120, 200), c(156, 206, 246)
SHORE, SHORE_DARK, WATER_EDGE = c(196, 178, 140), c(150, 134, 108), c(44, 98, 172)
WOOD_C, WOOD_DARK, WOOD_LIGHT = c(180, 118, 64), c(118, 72, 38), c(206, 146, 86)


def noise(x: int, y: int, seed: int) -> int:
    return ((x * 73856093) ^ (y * 19349663) ^ (seed * 83492791)) & 0xFFFF


def new(w: int, h: int) -> Image.Image:
    return Image.new("RGBA", (w, h), CLEAR)


def outline(img: Image.Image) -> Image.Image:
    """A 1 px dark line around every opaque shape, so all pictures share one look."""
    out = img.copy()
    px, w, h = img.load(), img.width, img.height
    for y in range(h):
        for x in range(w):
            if px[x, y][3] != 0:
                continue
            if any(0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3] != 0
                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                out.putpixel((x, y), OUTLINE)
    return out


# ---------- map tiles ----------

def grass(variant: int) -> Image.Image:
    img = Image.new("RGBA", (T, T), GRASS_C)
    for y in range(T):
        for x in range(T):
            n = noise(x, y, variant + 1)
            if n % 17 == 0:
                img.putpixel((x, y), GRASS_DARK)
                if y > 0:
                    img.putpixel((x, y - 1), GRASS_LIGHT)
            elif variant == 2 and n % 7 == 1:
                img.putpixel((x, y), GRASS_DARK)
    if variant == 1:
        for (x, y), col in (((3, 4), c(255, 255, 255)), ((10, 10), c(255, 220, 80)), ((11, 3), c(255, 255, 255))):
            img.putpixel((x, y), col)
    return img


def _edge_depth(mask: int, x: int, y: int) -> int:
    """How far (x, y) is from the nearest open side (a side with no neighbour of the same kind); 99 if none."""
    d = 99
    if not mask & N:
        d = min(d, y)
    if not mask & S:
        d = min(d, T - 1 - y)
    if not mask & W:
        d = min(d, x)
    if not mask & E:
        d = min(d, T - 1 - x)
    # round the outer corners
    if not mask & N and not mask & W and x + y < 3:
        d = 0
    if not mask & N and not mask & E and (T - 1 - x) + y < 3:
        d = 0
    if not mask & S and not mask & W and x + (T - 1 - y) < 3:
        d = 0
    if not mask & S and not mask & E and (T - 1 - x) + (T - 1 - y) < 3:
        d = 0
    return d


def road(mask: int) -> Image.Image:
    img = grass(0)
    for y in range(T):
        for x in range(T):
            jag = noise(x, y, 7) % 2
            d = _edge_depth(mask, x, y) - jag
            if d < 1:
                continue
            col = DIRT_DARK if d == 1 else DIRT
            if col is DIRT:
                n = noise(x, y, 11) % 23
                col = DIRT_LIGHT if n == 0 else DIRT_DARK if n == 1 else DIRT
            img.putpixel((x, y), col)
    return img


def water(mask: int) -> Image.Image:
    img = grass(0)
    for y in range(T):
        for x in range(T):
            d = _edge_depth(mask, x, y)
            if d < 1:
                continue
            if d < 3:
                col = SHORE_DARK if noise(x, y, 5) % 3 == 0 else SHORE
            elif d == 3:
                col = WATER_EDGE
            else:
                col = WATER_DEEP if (x + 2 * y) % 11 == 0 else WATER_C
                # little ripples, inside the cell only so two cells join without a seam
                if 2 <= x <= 12 and 2 <= y <= 12 and (x, y) in ((4, 5), (5, 5), (6, 5), (9, 10), (10, 10)):
                    col = WATER_LIGHT
            img.putpixel((x, y), col)
    return img


def wood() -> Image.Image:
    img = Image.new("RGBA", (T, T), WOOD_C)
    for y in range(T):
        for x in range(T):
            if y % 5 == 4 or x == (3 + 7 * (y // 5)) % T:
                img.putpixel((x, y), WOOD_DARK)
            elif y % 5 == 0:
                img.putpixel((x, y), WOOD_LIGHT)
    return img


def fence(mask: int) -> Image.Image:
    img = grass(0)
    d = ImageDraw.Draw(img)
    rail, dark = WOOD_LIGHT, WOOD_DARK
    if mask & W:
        d.rectangle([0, 5, 7, 6], fill=rail)
        d.rectangle([0, 9, 7, 10], fill=rail)
        d.line([0, 7, 7, 7], fill=dark)
        d.line([0, 11, 7, 11], fill=dark)
    if mask & E:
        d.rectangle([7, 5, T - 1, 6], fill=rail)
        d.rectangle([7, 9, T - 1, 10], fill=rail)
        d.line([7, 7, T - 1, 7], fill=dark)
        d.line([7, 11, T - 1, 11], fill=dark)
    if mask & N:
        d.rectangle([6, 0, 8, 4], fill=rail)
        d.line([9, 0, 9, 4], fill=dark)
    if mask & S:
        d.rectangle([6, 11, 8, T - 1], fill=rail)
        d.line([9, 11, 9, T - 1], fill=dark)
    d.rectangle([5, 3, 9, 12], fill=dark)
    d.rectangle([6, 3, 8, 11], fill=WOOD_C)
    d.line([6, 3, 8, 3], fill=WOOD_LIGHT)
    return img


def pine() -> Image.Image:
    img = new(T, T)
    dark, mid, light = c(30, 104, 64), c(44, 138, 78), c(86, 176, 96)
    for y in range(1, 12):
        half = (y - 1) % 4 + 1 + (y - 1) // 4
        for x in range(7 - half, 8 + half):
            if 1 <= x <= 13:
                img.putpixel((x, y), light if x < 7 - half + 2 and y % 4 != 0 else dark if x > 7 + half - 2 else mid)
    for y in range(12, 14):
        for x in range(6, 9):
            img.putpixel((x, y), c(116, 74, 44))
    return outline(img)


def round_tree() -> Image.Image:
    img = new(T, T)
    for y in range(T):
        for x in range(T):
            dx, dy = x - 7, y - 6
            if dx * dx + dy * dy <= 27:
                col = c(52, 140, 58) if dx + dy > 2 else c(84, 172, 70) if dx + dy > -4 else c(130, 204, 96)
                img.putpixel((x, y), col)
    for y in range(11, 14):
        for x in range(6, 9):
            img.putpixel((x, y), c(116, 74, 44))
    img.putpixel((5, 4), c(230, 70, 70))
    img.putpixel((9, 7), c(230, 70, 70))
    return outline(img)


def flower() -> Image.Image:
    img = new(T, T)
    stem = c(60, 140, 60)
    for (cx, cy), col in (((4, 5), c(246, 120, 170)), ((10, 4), c(255, 214, 70)), ((7, 9), c(250, 250, 250))):
        for y in range(cy + 1, min(cy + 4, 14)):
            img.putpixel((cx, y), stem)
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            img.putpixel((cx + dx, cy + dy), col)
        img.putpixel((cx, cy), c(255, 240, 120) if col != c(255, 214, 70) else c(220, 120, 40))
    return outline(img)


def bush() -> Image.Image:
    img = new(T, T)
    for y in range(T):
        for x in range(T):
            dx, dy = (x - 7) / 5.5, (y - 9) / 4.2
            if dx * dx + dy * dy <= 1:
                img.putpixel((x, y), c(56, 148, 62) if dy > 0.2 else c(92, 182, 76))
    for p in ((5, 8), (9, 10), (8, 7)):
        img.putpixel(p, c(226, 60, 80))
    return outline(img)


def stone() -> Image.Image:
    img = new(T, T)
    for y in range(T):
        for x in range(T):
            dx, dy = (x - 7) / 5.2, (y - 9) / 3.8
            if dx * dx + dy * dy <= 1:
                col = c(118, 118, 132) if dy > 0.3 else c(158, 158, 172)
                if dx < -0.2 and dy < -0.2:
                    col = c(196, 196, 208)
                img.putpixel((x, y), col)
    return outline(img)


def map_tiles() -> Image.Image:
    tiles = [grass(v) for v in range(3)]
    tiles += [road(m) for m in range(16)]
    tiles += [water(m) for m in range(16)]
    tiles += [wood()]
    tiles += [fence(m) for m in range(16)]
    tiles += [pine(), round_tree(), flower(), bush(), stone()]
    assert len(tiles) == FRAMES
    sheet = new(T * FRAMES, T)
    for i, t in enumerate(tiles):
        sheet.paste(t, (i * T, 0))
    return sheet


# ---------- characters (16 x 16, frames: 0-1 down, 2-3 left, 4-5 right, 6-7 up) ----------

def ctr(s: str) -> str:
    """A row centred in 16 columns."""
    pad = (16 - len(s)) // 2
    return "." * pad + s + "." * (16 - len(s) - pad)


def grid(rows: list[str]) -> Image.Image:
    assert len(rows) == 16, len(rows)
    img = new(16, 16)
    for y, row in enumerate(rows):
        assert len(row) == 16, (y, row, len(row))
        for x, ch in enumerate(row):
            if ch != ".":
                img.putpixel((x, y), PAL[ch])
    return img


HEAD_DOWN = [
    "................",
    ".....kkkkkk.....",
    "....khhhhhhk....",
    "...khhhhhhhhk...",
    "...khhhhhhhhk...",
    "...khsshhsshk...",
    "...kssssssssk...",
    "...kskssssksk...",
    "...kmssssssmk...",
    "....kssssssk....",
]
HEAD_UP = HEAD_DOWN[:5] + [
    "...khhhhhhhhk...",
    "...khhhhhhhhk...",
    "...khhhhhhhhk...",
    "...kHhhhhhhHk...",
    "....kHHHHHHk....",
]
BODY_FRONT = [
    "....kbbbbbbk....",
    "...ksbbbbbbsk...",
    "...kkbbbbbbkk...",
    "....kppppppk....",
]
LEGS_FRONT = [["....kppkkppk....", ".....kk..kk....."], ["....kpk..kpk....", "....kk....kk...."]]
HEAD_LEFT = [
    "................",
    "......kkkkkk....",
    ".....khhhhhhk...",
    "....khhhhhhhhk..",
    "....khhhhhhhhk..",
    "....kshhhhhhhk..",
    "....ksssshhhhk..",
    "....kksssshhhk..",
    "....kmsssshhk...",
    ".....kssssk.....",
]
BODY_LEFT = [
    ".....kbbbbk.....",
    ".....kbbsbk.....",
    ".....kbbsbk.....",
    ".....kppppk.....",
]
LEGS_LEFT = [[".....kpkkpk.....", ".....kk..kk....."], ["....kpk..kpk....", "....kk....kk...."]]


def person(hair: str, hair_dark: str, shirt: str, shirt_dark: str, girl: bool) -> Image.Image:
    def paint(rows: list[str]) -> list[str]:
        return [r.replace("h", hair).replace("H", hair_dark).replace("b", shirt).replace("B", shirt_dark) for r in rows]

    def tails(img: Image.Image, cols: tuple[int, ...]) -> Image.Image:
        if girl:
            for x in cols:
                for y in range(6, 11):
                    img.putpixel((x, y), PAL[hair])
        return outline(img) if girl else img

    frames = []
    for legs in LEGS_FRONT:
        frames.append(tails(grid(paint(HEAD_DOWN + BODY_FRONT + legs)), (2, 13)))
    left = [tails(grid(paint(HEAD_LEFT + BODY_LEFT + legs)), (13,)) for legs in LEGS_LEFT]
    frames += left
    frames += [f.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for f in left]
    for legs in LEGS_FRONT:
        frames.append(tails(grid(paint(HEAD_UP + BODY_FRONT + legs)), (2, 13)))
    return strip(frames, 16)


PET_DOWN = [
    "................",
    ctr("kk......kk"),
    ctr("kOok....kOok"),
    ctr("kooOkkkkOook"),
    ctr("kooooooooook"),
    ctr("kooooooooook"),
    ctr("kookooookook"),
    ctr("kccoommoocck"),
    ctr("kcccccccck"),
    ctr("kooooooook"),
    ctr("kooccccook"),
    ctr("kooccccook"),
    ctr("kooooooook"),
    ctr("kOkooookOk"),
]
PET_DOWN_LEGS = [[ctr("kook..kook"), ctr("kkk....kkk")], [ctr("kook....kook"), ctr("kkk......kkk")]]
PET_UP = PET_DOWN[:4] + [
    ctr("kooooooooook"),
    ctr("kooOOooOOook"),
    ctr("kooooooooook"),
    ctr("kooOOooOOook"),
    ctr("kkooooooookk"),
    ctr("kooOOOOook"),
    ctr("kooooooook"),
    ctr("kooOOOOook"),
    ctr("kooooooook"),
    ctr("kOkoOOokOk"),
]
PET_LEFT = [
    "................",
    "..kk..kk........",
    ".kOokkOok.......",
    ".kooooook.......",
    ".kokooook....kk.",
    ".kooooook...kOk.",
    ".kmoooook...kok.",
    "..kccoook...kok.",
    "...kooookkkkkok.",
    "...koooooooooOk.",
    "...kooooooooook.",
    "...kooooooooook.",
    "...kccooooocck..",
    "...kokkkkkkkok..",
]
PET_LEFT_LEGS = [["...kok.....kok..", "...kk......kk..."], ["..kok.......kok.", "..kk.........kk."]]

ROUND_TOP_DOWN = ["................", ctr("kkkkkk"), ctr("knnnnnnk"), ctr("knnnnnnnnk")]
ROUND_TOP_LEFT = ["................", "..kkkkkk........", ".knnnnnnk......."]


def ears(img: Image.Image, spots: list[tuple[int, int]]) -> Image.Image:
    for p in spots:
        img.putpixel(p, PAL["N"])
    return outline(img)


def pet(dog: bool) -> Image.Image:
    def paint(rows: list[str]) -> list[str]:
        return [r.replace("o", "n").replace("O", "N") for r in rows] if dog else rows

    down, up, left = PET_DOWN, PET_UP, PET_LEFT
    side_ears: list[tuple[int, int]] = []
    front_ears: list[tuple[int, int]] = []
    if dog:  # a round head with floppy ears, no stripes on the back
        down = ROUND_TOP_DOWN + PET_DOWN[4:]
        up = ROUND_TOP_DOWN + [r.replace("O", "o") for r in PET_UP[4:]]
        left = ROUND_TOP_LEFT + PET_LEFT[3:]
        front_ears = [(x, y) for y in range(3, 9) for x in (1, 2, 13, 14)]
        side_ears = [(x, y) for y in range(2, 7) for x in (5, 6)]

    def make(rows: list[str], spots: list[tuple[int, int]]) -> Image.Image:
        img = grid(paint(rows))
        return ears(img, spots) if dog else img

    frames = [make(down + legs, front_ears) for legs in PET_DOWN_LEGS]
    lf = [make(left + legs, side_ears) for legs in PET_LEFT_LEGS]
    frames += lf + [f.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for f in lf]
    frames += [make(up + legs, front_ears) for legs in PET_DOWN_LEGS]
    return strip(frames, 16)


def strip(frames: list[Image.Image], w: int) -> Image.Image:
    out = new(w * len(frames), frames[0].height)
    for i, f in enumerate(frames):
        out.paste(f, (i * w, 0))
    return out


# ---------- farm objects ----------

def house() -> Image.Image:
    img = new(48, 48)
    d = ImageDraw.Draw(img)
    d.rectangle([34, 3, 38, 14], fill=c(150, 140, 136))
    d.rectangle([33, 2, 39, 3], fill=c(120, 110, 108))
    for y in range(4, 24):
        half = 9 + (y - 4) * 14 // 19
        col = c(188, 66, 54) if (y - 4) % 3 else c(146, 44, 42)
        d.line([24 - half, y, 23 + half, y], fill=col)
    d.line([15, 4, 32, 4], fill=c(226, 110, 86))
    d.rectangle([4, 24, 43, 46], fill=c(214, 168, 108))
    for x in range(7, 43, 4):
        d.line([x, 24, x, 46], fill=c(176, 128, 76))
    d.line([2, 23, 45, 23], fill=c(120, 72, 40))
    d.rectangle([20, 32, 27, 46], fill=c(110, 66, 36))
    d.line([24, 32, 24, 46], fill=c(84, 48, 26))
    d.point([26, 40], fill=c(250, 210, 90))
    for x0 in (8, 32):
        d.rectangle([x0, 28, x0 + 7, 35], fill=c(250, 250, 250))
        d.rectangle([x0 + 1, 29, x0 + 6, 34], fill=c(126, 196, 240))
        d.line([x0 + 3, 29, x0 + 3, 34], fill=c(250, 250, 250))
        d.line([x0 + 1, 31, x0 + 6, 31], fill=c(250, 250, 250))
        d.rectangle([x0 - 1, 36, x0 + 8, 37], fill=c(90, 160, 70))
        d.point([x0 + 1, 36], fill=c(240, 90, 120))
        d.point([x0 + 6, 36], fill=c(255, 220, 80))
    return outline(img)


def well() -> Image.Image:
    img = new(16, 16)
    d = ImageDraw.Draw(img)
    d.rectangle([3, 2, 12, 3], fill=c(170, 64, 52))
    d.line([4, 4, 4, 9], fill=WOOD_DARK)
    d.line([11, 4, 11, 9], fill=WOOD_DARK)
    d.line([5, 5, 10, 5], fill=WOOD_C)
    d.line([7, 6, 7, 8], fill=c(120, 120, 130))
    d.rectangle([2, 9, 13, 14], fill=c(150, 150, 164))
    d.rectangle([3, 9, 12, 10], fill=WATER_DEEP)
    for x in (2, 6, 10):
        d.line([x, 12, x + 2, 12], fill=c(118, 118, 132))
    return outline(img)


def barrel() -> Image.Image:
    img = new(16, 16)
    d = ImageDraw.Draw(img)
    d.rectangle([4, 2, 11, 14], fill=WOOD_C)
    d.rectangle([3, 4, 12, 12], fill=WOOD_C)
    for y in (4, 12):
        d.line([3, y, 12, y], fill=c(120, 120, 136))
    d.line([6, 2, 6, 14], fill=WOOD_DARK)
    d.line([9, 2, 9, 14], fill=WOOD_LIGHT)
    return outline(img)


def mailbox() -> Image.Image:
    img = new(16, 16)
    d = ImageDraw.Draw(img)
    d.rectangle([7, 9, 8, 14], fill=WOOD_DARK)
    d.rectangle([3, 3, 12, 8], fill=c(214, 64, 64))
    d.line([3, 3, 12, 3], fill=c(240, 120, 110))
    d.rectangle([4, 5, 5, 7], fill=c(120, 30, 40))
    d.line([12, 1, 12, 5], fill=c(90, 90, 100))
    d.rectangle([13, 1, 14, 2], fill=c(255, 214, 70))
    return outline(img)


def scarecrow() -> Image.Image:
    img = new(16, 16)
    d = ImageDraw.Draw(img)
    d.line([7, 6, 7, 14], fill=WOOD_DARK)
    d.line([2, 8, 13, 8], fill=WOOD_C)
    d.rectangle([5, 7, 10, 11], fill=c(90, 150, 210))
    d.point([7, 9], fill=c(240, 90, 90))
    d.rectangle([5, 3, 10, 6], fill=c(240, 220, 170))
    d.point([6, 4], fill=OUTLINE)
    d.point([9, 4], fill=OUTLINE)
    d.rectangle([3, 2, 12, 2], fill=c(226, 186, 80))
    d.rectangle([5, 0, 10, 1], fill=c(226, 186, 80))
    d.point([2, 8], fill=c(240, 210, 110))
    d.point([13, 8], fill=c(240, 210, 110))
    return outline(img)


def crops() -> Image.Image:
    img = new(16, 16)
    d = ImageDraw.Draw(img)
    d.rectangle([1, 2, 14, 14], fill=c(128, 84, 52))
    for y in (4, 8, 12):
        d.line([1, y + 1, 14, y + 1], fill=c(100, 62, 38))
        for x in (3, 7, 11):
            d.point([x, y], fill=c(84, 176, 70))
            d.point([x + 1, y - 1], fill=c(120, 206, 90))
            d.point([x - 1, y - 1], fill=c(120, 206, 90))
            if y == 12:
                d.point([x, y + 1], fill=c(244, 140, 50))
    return outline(img)


def boat() -> Image.Image:
    img = new(16, 16)
    d = ImageDraw.Draw(img)
    d.polygon([(1, 8), (14, 8), (12, 12), (3, 12)], fill=WOOD_C)
    d.line([2, 8, 13, 8], fill=WOOD_LIGHT)
    d.line([3, 10, 12, 10], fill=WOOD_DARK)
    d.line([8, 1, 8, 7], fill=WOOD_DARK)
    d.polygon([(9, 1), (13, 6), (9, 6)], fill=c(250, 250, 250))
    return outline(img)


# ---------- the whole set ----------

def entry(asset_id: str, group: str, w: int, h: int, frames: int, label: str) -> dict:
    return {"id": asset_id, "group": group, "file": f"{asset_id}.png", "width": w, "height": h, "frames": frames,
            "pixel": True, "credit": "drawn-by-script", "label": label}


def draw_all(out: Path) -> list[dict]:
    """Writes every picture into `out` and returns their manifest entries."""
    out.mkdir(parents=True, exist_ok=True)
    pictures: list[tuple[str, str, Image.Image, int, int, int, str]] = [
        ("map-tiles", "map", map_tiles(), T, T, FRAMES, "Ô bản đồ"),
        ("hero-boy", "hero", person("h", "H", "b", "B", girl=False), 16, 16, 8, "Bé trai"),
        ("hero-girl", "hero", person("y", "Y", "r", "R", girl=True), 16, 16, 8, "Bé gái"),
        ("pet-cat", "hero", pet(dog=False), 16, 16, 8, "Mèo cam"),
        ("pet-dog", "hero", pet(dog=True), 16, 16, 8, "Cún con"),
        ("farm-house", "deco", house(), 48, 48, 1, "Nhà gỗ"),
        ("farm-well", "deco", well(), 16, 16, 1, "Giếng nước"),
        ("farm-barrel", "deco", barrel(), 16, 16, 1, "Thùng gỗ"),
        ("farm-mailbox", "deco", mailbox(), 16, 16, 1, "Hộp thư"),
        ("farm-scarecrow", "deco", scarecrow(), 16, 16, 1, "Bù nhìn"),
        ("farm-crops", "deco", crops(), 16, 16, 1, "Luống rau"),
        ("farm-boat", "deco", boat(), 16, 16, 1, "Thuyền nhỏ"),
    ]
    entries = []
    for asset_id, group, img, w, h, frames, label in pictures:
        img.save(out / f"{asset_id}.png", optimize=True)
        entries.append(entry(asset_id, group, w, h, frames, label))
    return entries


def _mask(rows: list[str], r: int, col: int, letter: str, edge_counts: bool) -> int:
    def same(rr: int, cc: int) -> bool:
        if rr < 0 or rr >= len(rows) or cc < 0 or cc >= len(rows[rr]):
            return edge_counts
        return rows[rr][cc] == letter
    return (N if same(r - 1, col) else 0) | (E if same(r, col + 1) else 0) | (S if same(r + 1, col) else 0) | \
        (W if same(r, col - 1) else 0)


def preview(out: Path) -> Path:
    """Every picture x4, and a sample map laid with the tiles x4, to look at before using them."""
    sheet = Image.open(out / "map-tiles.png")
    sample = [
        "TTTTCCCCXXCC",
        "TCCCCHCCCCCT",
        "CDDDDDDDDCCC",
        "CDCCRRRRDCNN",
        "CDCCCCCCDNNN",
        "CDDDDGGGDNNN",
        "CCBCCCCCCNNC",
        "SCCCHCCCCCCX",
    ]
    tile = {"C": None, "D": ROAD, "N": WATER, "G": WOOD, "R": FENCE, "T": PINE, "X": ROUND_TREE, "H": FLOWER,
            "B": BUSH, "S": STONE}
    mp = new(T * 12, T * 8)
    for r, row in enumerate(sample):
        for col, ch in enumerate(row):
            ground = GRASS + (col * 7 + r * 13) % 3
            obj = None
            if ch in "DNR":
                base = tile[ch]
                assert base is not None
                ground = base + _mask(sample, r, col, ch, ch == "N")
                if ch == "R":
                    ground, obj = FENCE + _mask(sample, r, col, ch, False), None
            elif tile[ch] is not None and ch != "G":
                obj = tile[ch]
            elif ch == "G":
                ground = WOOD
            mp.paste(sheet.crop((ground * T, 0, ground * T + T, T)), (col * T, r * T))
            if obj is not None:
                o = sheet.crop((obj * T, 0, obj * T + T, T))
                mp.alpha_composite(o, (col * T, r * T))
    house_img = Image.open(out / "farm-house.png")
    mp.alpha_composite(house_img.crop((0, 0, 48, 48)).resize((30, 30), Image.NEAREST), (T * 4, 0))
    boy = Image.open(out / "hero-boy.png").crop((0, 0, 16, 16))
    mp.alpha_composite(boy, (T * 6, T * 4))
    big = mp.resize((mp.width * 4, mp.height * 4), Image.NEAREST)

    names = ["hero-boy", "hero-girl", "pet-cat", "pet-dog", "farm-house", "farm-well", "farm-barrel",
             "farm-mailbox", "farm-scarecrow", "farm-crops", "farm-boat"]
    rows = [Image.open(out / f"{n}.png") for n in names]
    width = max(big.width, sheet.width * 3, max(r.width * 4 for r in rows))
    height = big.height + sheet.height * 3 + sum(r.height * 4 + 8 for r in rows) + 40
    canvas = Image.new("RGBA", (width + 20, height), c(210, 214, 222))
    y = 10
    canvas.alpha_composite(sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST), (10, y))
    y += sheet.height * 3 + 10
    canvas.alpha_composite(big, (10, y))
    y += big.height + 10
    for r in rows:
        canvas.alpha_composite(r.resize((r.width * 4, r.height * 4), Image.NEAREST), (10, y))
        y += r.height * 4 + 8
    PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(PREVIEW)
    return PREVIEW


def main() -> None:
    import clean

    entries = draw_all(LIB)
    clean.register(entries)
    print(f"{len(entries)} pictures drawn into {LIB.relative_to(ROOT)}")
    if "--preview" in sys.argv:
        print(f"preview: {preview(LIB).relative_to(ROOT)}")


if __name__ == "__main__":
    main()
