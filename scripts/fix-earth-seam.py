#!/usr/bin/env python3
"""Repair the right edge of the Earth picture, which showed as a gray line at 180 degrees (F043).

The last 8 pixel columns are replaced by an even blend into the left edge, which they touch on the
globe. Needs Pillow (pip install pillow); only for running this by hand, the app does not use it.

    python3 scripts/fix-earth-seam.py --check   report only; exit code 1 when the edge is damaged
    python3 scripts/fix-earth-seam.py           repair the file, unless it is already good
"""
import sys

from PIL import Image, JpegImagePlugin

PATH = "apps/web/public/textures/earth_blue_marble.jpg"
COLUMNS = 8  # JPEG stores 8 x 8 blocks, so the damage spreads over the last block
MAX_DIFFERENCE = 5  # in average brightness (0 to 255), compared with the left edge


def brightness(img, x):
    column = img.crop((x, 0, x + 1, img.height)).tobytes()
    return sum(column) / len(column)


def damaged(img):
    """The edge columns whose brightness is too far from the left edge, with their brightness."""
    reference = brightness(img, 0)
    edge = {x: brightness(img, x) for x in range(img.width - COLUMNS, img.width)}
    return {x: round(b, 1) for x, b in edge.items() if abs(b - reference) > MAX_DIFFERENCE}


def repair(img):
    out = img.copy()
    first = img.width - COLUMNS
    for y in range(img.height):
        a = img.getpixel((first - 1, y))
        b = img.getpixel((0, y))
        for i in range(COLUMNS):
            t = (i + 1) / (COLUMNS + 1)
            out.putpixel((first + i, y), tuple(round(p + (q - p) * t) for p, q in zip(a, b)))
    return out


def main():
    with Image.open(PATH) as img:
        img.load()
        bad = damaged(img)
        print(f"{PATH}: left edge {brightness(img, 0):.1f}, damaged columns: {bad or 'none'}")
        if "--check" in sys.argv[1:]:
            return 1 if bad else 0
        if not bad:
            return 0
        fixed = repair(img)
        # The original's own quality settings keep the rest of the picture almost identical.
        options = {"qtables": img.quantization, "subsampling": JpegImagePlugin.get_sampling(img), "optimize": True}
    fixed.save(PATH, "JPEG", **options)
    print("repaired")
    return 0


if __name__ == "__main__":
    sys.exit(main())
