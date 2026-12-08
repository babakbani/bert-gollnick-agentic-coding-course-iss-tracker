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
PANEL_DEAD = (92, 106, 142, 255)
WHITE_DULL = (200, 203, 211, 255)
FOIL_LIGHT = (255, 211, 110, 255)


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


def poly(img, points, color):
    """Fill a polygon (pixel centres inside, even-odd rule)."""
    for y in range(SIZE):
        for x in range(SIZE):
            inside = False
            for (ax, ay), (bx, by) in zip(points, points[1:] + points[:1]):
                if (ay > y + 0.5) != (by > y + 0.5) and x + 0.5 < (bx - ax) * (y + 0.5 - ay) / (by - ay) + ax:
                    inside = not inside
            if inside:
                img[y][x] = color


def recolor(img, old, new, where=lambda x, y: True):
    for y in range(SIZE):
        for x in range(SIZE):
            if img[y][x] == old and where(x, y):
                img[y][x] = new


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


def dead():
    """The satellite without power: grey, one panel snapped off, the dish bent."""
    img = canvas()
    box(img, 1, 12, 10, 19, PANEL_DEAD)  # the panel that is left
    for x in (4, 7):
        rect(img, x, 13, x, 18, GREY_DARK)
    rect(img, 2, 15, 9, 15, GREY_DARK)
    rect(img, 11, 15, 12, 16, GREY)
    rect(img, 19, 15, 20, 16, GREY)  # strut to nothing
    rect(img, 21, 16, 21, 17, GREY)
    poly(img, [(24, 20), (31, 22), (29, 25), (30, 29), (26, 27), (23, 28)], PANEL_DEAD)  # the snapped-off panel
    rect(img, 26, 22, 26, 26, GREY_DARK)
    box(img, 13, 10, 18, 21, GREY)  # body
    rect(img, 17, 11, 17, 20, GREY_DARK)
    rect(img, 14, 13, 16, 13, GREY_DARK)
    rect(img, 14, 17, 15, 18, OUTLINE)  # a hole
    rect(img, 15, 7, 16, 9, GREY)  # bent antenna and dish
    rect(img, 17, 5, 18, 7, GREY)
    poly(img, [(16, 2), (18, 1), (24, 7), (23, 9)], WHITE)
    outline(img)
    return img


def wreck():
    """Half a satellite body, torn open, with a stub of solar panel."""
    img = canvas()
    poly(img, [(11, 5), (24, 5), (24, 18), (21, 22), (20, 18), (17, 25), (15, 20), (12, 23), (11, 18)], GOLD)
    recolor(img, GOLD, GOLD_DARK, lambda x, y: x >= 21)
    rect(img, 11, 9, 23, 9, GOLD_DARK)
    poly(img, [(13, 14), (19, 13), (18, 18), (16, 19), (14, 17)], OUTLINE)  # torn open
    rect(img, 15, 15, 16, 16, GREY_DARK)
    rect(img, 8, 11, 10, 12, GREY)  # strut and panel stub
    poly(img, [(1, 8), (8, 8), (8, 16), (5, 15), (4, 17), (2, 14), (3, 12)], PANEL)
    recolor(img, PANEL, PANEL_LINE, lambda x, y: x == 5 or y == 11)
    rect(img, 18, 25, 18, 28, GREY)  # loose cable
    rect(img, 19, 28, 21, 28, GREY)
    outline(img)
    return img


def panel():
    """A broken piece of solar panel."""
    img = canvas()
    poly(img, [(5, 5), (26, 5), (23, 10), (27, 14), (21, 18), (23, 23), (17, 22), (14, 27), (11, 23), (5, 25)], PANEL)
    recolor(img, PANEL, PANEL_LINE, lambda x, y: x % 6 == 4 or y % 6 == 4)
    recolor(img, PANEL_LINE, GREY, lambda x, y: x <= 5 or y <= 5)
    recolor(img, PANEL, GREY, lambda x, y: x <= 5 or y <= 5)  # metal frame on the two whole sides
    outline(img)
    return img


def plate():
    """A bent metal plate with rivet holes."""
    img = canvas()
    poly(img, [(4, 10), (17, 5), (17, 22), (12, 25), (9, 23), (4, 27)], WHITE_DULL)
    poly(img, [(17, 5), (28, 12), (26, 17), (28, 21), (23, 27), (17, 22)], GREY_DARK)  # the side folded away
    poly(img, [(16, 5), (18, 5), (18, 22), (16, 22)], GREY)
    for x, y in ((6, 12), (10, 10), (14, 9), (6, 22), (13, 21), (21, 11), (25, 14), (22, 22)):
        rect(img, x, y, x + 1, y + 1, OUTLINE)
    rect(img, 8, 16, 12, 16, GREY)  # scratches
    rect(img, 7, 18, 9, 18, GREY)
    outline(img)
    return img


def foil():
    """A crumpled piece of gold insulation foil."""
    img = canvas()
    poly(img, [(4, 11), (10, 6), (16, 7), (22, 5), (26, 9), (28, 15), (26, 20), (27, 24), (20, 26), (14, 25), (9, 27), (4, 23), (6, 17)], GOLD)
    poly(img, [(4, 11), (10, 6), (16, 7), (13, 13), (6, 17)], FOIL_LIGHT)  # folds
    poly(img, [(22, 5), (26, 9), (28, 15), (19, 14)], GOLD_DARK)
    poly(img, [(13, 13), (19, 14), (17, 20), (11, 18)], FOIL_LIGHT)
    poly(img, [(6, 17), (11, 18), (9, 27), (4, 23)], GOLD_DARK)
    poly(img, [(17, 20), (26, 20), (27, 24), (20, 26), (14, 25)], GOLD_DARK)
    poly(img, [(19, 14), (24, 16), (22, 19), (18, 18)], FOIL_LIGHT)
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
    for draw in (satellite, rocket, rock, dead, wreck, panel, plate, foil):
        name = f"card-{draw.__name__}"
        data = png(draw())
        with open(f"{out}/{name}.png", "wb") as f:
            f.write(data)
        print(f"{out}/{name}.png: {len(data)} bytes")


if __name__ == "__main__":
    main()
