#!/usr/bin/env python3
"""Draw the hover-card pictures (F030): 32 x 32 pixel-art PNGs, our own art.

Writes apps/web/public/icons/card-satellite.png, card-rocket.png and card-rock.png.
Standard library only (PNG written with zlib). Usage: python3 scripts/make-card-icons.py [out_dir]
"""
import math
import struct
import sys
import zlib

SIZE = 32
CLEAR = (0, 0, 0, 0)
# Palette, matching the Quiet Glass tokens (F012) where it can.
OUTLINE = (27, 29, 38, 255)
GOLD = (245, 165, 36, 255)
GOLD_DARK = (192, 125, 16, 255)
PANEL = (47, 95, 208, 255)
PANEL_LINE = (122, 184, 255, 255)
WHITE = (242, 242, 244, 255)
GREY = (163, 166, 176, 255)
GREY_DARK = (91, 95, 107, 255)
BAND = (224, 112, 95, 255)
ROCK = (138, 122, 106, 255)
ROCK_DARK = (98, 86, 74, 255)
ROCK_LIGHT = (176, 160, 142, 255)
CRATER = (78, 68, 59, 255)


def canvas():
    return [[CLEAR] * SIZE for _ in range(SIZE)]


def rect(img, x0, y0, x1, y1, color):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            img[y][x] = color


def box(img, x0, y0, x1, y1, fill):
    rect(img, x0, y0, x1, y1, OUTLINE)
    rect(img, x0 + 1, y0 + 1, x1 - 1, y1 - 1, fill)


def disc(img, cx, cy, r, color):
    for y in range(SIZE):
        for x in range(SIZE):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                img[y][x] = color


def outline(img):
    """Dark outline around every filled shape (4-neighbours of transparent pixels)."""
    edge = [[False] * SIZE for _ in range(SIZE)]
    for y in range(SIZE):
        for x in range(SIZE):
            if img[y][x] != CLEAR:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < SIZE and 0 <= ny < SIZE and img[ny][nx] not in (CLEAR, OUTLINE):
                    edge[y][x] = True
    for y in range(SIZE):
        for x in range(SIZE):
            if edge[y][x]:
                img[y][x] = OUTLINE


def satellite():
    img = canvas()
    for x0 in (1, 21):  # solar panels with a grid
        box(img, x0, 12, x0 + 9, 19, PANEL)
        for x in range(x0 + 3, x0 + 9, 3):
            rect(img, x, 13, x, 18, PANEL_LINE)
        rect(img, x0 + 1, 15, x0 + 8, 15, PANEL_LINE)
    rect(img, 11, 15, 12, 16, GREY)  # struts
    rect(img, 19, 15, 20, 16, GREY)
    box(img, 13, 10, 18, 21, GOLD)  # body
    rect(img, 17, 11, 17, 20, GOLD_DARK)
    rect(img, 14, 13, 16, 13, GOLD_DARK)
    rect(img, 15, 6, 16, 9, GREY)  # antenna and dish
    rect(img, 12, 4, 19, 5, WHITE)
    rect(img, 13, 3, 18, 3, WHITE)
    rect(img, 15, 2, 16, 2, GREY)
    outline(img)
    return img


def rocket():
    img = canvas()
    rect(img, 12, 3, 19, 3, WHITE)  # rounded top
    rect(img, 11, 4, 20, 22, WHITE)  # cylinder
    rect(img, 18, 4, 20, 22, GREY)  # shading
    rect(img, 11, 9, 20, 11, BAND)  # band
    rect(img, 11, 17, 20, 17, GREY_DARK)  # seam
    for i, y in enumerate(range(23, 29)):  # nozzle, widening
        rect(img, 13 - i // 2, y, 18 + i // 2, y, GREY_DARK)
    rect(img, 14, 23, 17, 23, GREY)
    outline(img)
    return img


def rock():
    img = canvas()
    for y in range(SIZE):
        for x in range(SIZE):
            a = math.atan2(y - 16, x - 16)
            r = 11 + 1.6 * math.sin(3 * a) + 1.1 * math.cos(5 * a + 1)  # lumpy edge
            d = math.hypot((x - 16) / 1.1, y - 16)
            if d <= r:
                shade = (x - 16) + (y - 16)  # light from the upper left
                img[y][x] = ROCK_LIGHT if shade < -9 else ROCK_DARK if shade > 7 else ROCK
    for cx, cy, cr in ((12, 13, 2.2), (20, 18, 2.6), (15, 22, 1.6), (21, 10, 1.4)):  # craters
        disc(img, cx, cy, cr, CRATER)
        disc(img, cx - 0.6, cy - 0.6, max(0.0, cr - 1.2), ROCK_DARK)
    outline(img)
    return img


def png(img):
    def chunk(kind, data):
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    rows = b"".join(b"\x00" + bytes(c for px in row for c in px) for row in img)
    header = struct.pack(">IIBBBBB", SIZE, SIZE, 8, 6, 0, 0, 0)  # RGBA, 8 bits
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else "apps/web/public/icons"
    for name, draw in (("card-satellite", satellite), ("card-rocket", rocket), ("card-rock", rock)):
        data = png(draw())
        with open(f"{out}/{name}.png", "wb") as f:
            f.write(data)
        print(f"{out}/{name}.png: {len(data)} bytes")


if __name__ == "__main__":
    main()
