"""Pictures for the 📖 map guide slides (spec 2026-12-03 §10): a block stack next to the map it draws, and a numbered
grid. The stacks are screenshots of the real blocks made by apps/web/e2e/guide-shots.spec.ts.

usage: (cd apps/web && PQ_GUIDE_SHOTS=/tmp/shots npx playwright test e2e/guide-shots.spec.ts --project=laptop)
       python3 tools/guide/compose.py /tmp/shots
Writes content/assets/library/guide-*.png (slide pictures: not in the manifest, so they load only with their slide).
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools/assets"))
import pixel_art  # noqa: E402

LIB = ROOT / "content/assets/library"
SPEC = ROOT / "apps/web/e2e/guide-shots.spec.ts"
BG = (255, 250, 240)
INK = (30, 41, 59)


def guide_codes() -> dict[str, str]:
    """The block stacks' code, read from the spec that took their pictures, so the two never drift apart."""
    text = SPEC.read_text()
    block = text[text.index("export const GUIDE"):]
    block = block[:block.index("};")]
    return {m[0]: m[1].replace("\\n", "\n").replace('\\"', '"') for m in re.findall(r"^  (\w+): '(.*)',$", block, re.M)}


def map_of(code: str, size: int = 300) -> Image.Image:
    rows = pixel_art.built_map("\n".join(l for l in code.splitlines() if "draw_map" not in l))
    full = pixel_art.render_map(rows, LIB)
    return full.resize((size, size), Image.Resampling.NEAREST)


def arrow(d: ImageDraw.ImageDraw, x: int, y: int) -> None:
    d.polygon([(x, y - 8), (x + 26, y - 8), (x + 26, y - 20), (x + 50, y), (x + 26, y + 20), (x + 26, y + 8),
               (x, y + 8)], fill=INK)


def compose(stack: Image.Image, code: str) -> Image.Image:
    """Blocks on the left (never taller than the map), an arrow, the map on the right."""
    m = map_of(code)
    k = min(1.0, (m.height + 40) / stack.height, 520 / stack.width)
    blocks = stack.resize((round(stack.width * k), round(stack.height * k)), Image.Resampling.LANCZOS)
    w = 20 + blocks.width + 90 + m.width + 20
    h = 20 + max(blocks.height, m.height) + 20
    out = Image.new("RGB", (w, h), BG)
    out.paste(blocks, (20, (h - blocks.height) // 2))
    arrow(ImageDraw.Draw(out), 20 + blocks.width + 20, h // 2)
    out.paste(m, (w - 20 - m.width, (h - m.height) // 2), m)
    return out


def grid() -> Image.Image:
    """Grass with its 20 x 20 cells numbered: columns along the top, rows down the left, both from 0."""
    cell, margin = 30, 34
    m = pixel_art.render_map(pixel_art.built_map('fill_map("C")\nput_tile("X", 4, 2)'), LIB)
    out = Image.new("RGB", (margin + 20 * cell + 6, margin + 20 * cell + 6), BG)
    out.paste(m, (margin, margin), m)
    d = ImageDraw.Draw(out)
    font = ImageFont.load_default(size=15)
    for i in range(21):
        d.line([(margin + i * cell, margin), (margin + i * cell, margin + 20 * cell)], fill=(255, 255, 255), width=1)
        d.line([(margin, margin + i * cell), (margin + 20 * cell, margin + i * cell)], fill=(255, 255, 255), width=1)
    for i in range(20):
        d.text((margin + i * cell + cell / 2, margin / 2), str(i), fill=INK, font=font, anchor="mm")
        d.text((margin / 2, margin + i * cell + cell / 2), str(i), fill=INK, font=font, anchor="mm")
    # cột 4, hàng 2: the oak the slide talks about
    d.rectangle([margin + 4 * cell, margin + 2 * cell, margin + 5 * cell, margin + 3 * cell], outline=(230, 60, 60),
                width=3)
    return out


def main(shots: Path) -> None:
    for name, code in guide_codes().items():
        with Image.open(shots / f"{name}.png") as s:
            stack = s.convert("RGB")
        compose(stack, code).save(LIB / f"guide-{name}.png", optimize=True)
    grid().save(LIB / "guide-grid.png", optimize=True)
    for f in sorted(LIB.glob("guide-*.png")):
        print(f"{f.relative_to(ROOT)}  {f.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
