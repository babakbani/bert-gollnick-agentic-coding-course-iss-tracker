#!/usr/bin/env python3
"""Prepare the time zone borders for the Time zones layer (F027).

Reads Natural Earth's ne_10m_time_zones.geojson (public domain) and writes
apps/web/public/data/time_zones.json: zones grouped by UTC offset, each ring a flat
[lon, lat, lon, lat, ...] list rounded to 2 decimals, points closer than 0.05 deg dropped,
and one label anchor per offset (area-weighted centre of its largest polygon).

Usage: python3 scripts/prepare-timezones.py path/to/ne_10m_time_zones.geojson [out.json]
Source: https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_time_zones.geojson
Standard library only.
"""
import json
import sys

SOURCE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_time_zones.geojson"
LICENCE = "Natural Earth, public domain (https://www.naturalearthdata.com/about/terms-of-use/)"


def ring_area_centroid(ring):
    """Signed area and centroid of a lon/lat ring (shoelace formula, planar)."""
    a = cx = cy = 0.0
    for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]):
        cross = x0 * y1 - x1 * y0
        a += cross
        cx += (x0 + x1) * cross
        cy += (y0 + y1) * cross
    a /= 2
    if abs(a) < 1e-12:
        return 0.0, ring[0]
    return a, (cx / (6 * a), cy / (6 * a))


MIN_STEP_DEG = 0.05  # about 5 km: finer detail is invisible on the globe


def flatten(ring):
    """Round to 2 decimals and keep a point only when it is at least MIN_STEP_DEG from the last kept one."""
    out, last = [], None
    for i, (lon, lat) in enumerate(ring):
        p = (round(lon, 2), round(lat, 2))
        is_last = i == len(ring) - 1
        if last is None or (p != last and (is_last or max(abs(p[0] - last[0]), abs(p[1] - last[1])) >= MIN_STEP_DEG)):
            out.extend(p)
            last = p
    return out


def prepare(geojson):
    zones = {}
    for feature in geojson["features"]:
        offset = feature["properties"]["zone"]
        geom = feature["geometry"]
        polygons = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        z = zones.setdefault(offset, {"offset": offset, "rings": [], "best": (0.0, None)})
        for polygon in polygons:
            outer = [tuple(p[:2]) for p in polygon[0]]
            area, centre = ring_area_centroid(outer)
            if abs(area) > z["best"][0]:
                z["best"] = (abs(area), centre)
            for ring in polygon:
                flat = flatten([tuple(p[:2]) for p in ring])
                if len(flat) >= 6:  # at least 3 points
                    z["rings"].append(flat)
    out = []
    for offset in sorted(zones):
        z = zones[offset]
        lon, lat = z["best"][1]
        out.append({"offset": offset, "anchor": [round(lon, 2), round(lat, 2)], "area": round(z["best"][0], 1), "rings": z["rings"]})
    return {"source": SOURCE, "licence": LICENCE, "zones": out}


def main():
    src = sys.argv[1]
    dst = sys.argv[2] if len(sys.argv) > 2 else "apps/web/public/data/time_zones.json"
    with open(src, encoding="utf-8") as f:
        data = prepare(json.load(f))
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(data, f, separators=(",", ":"))
    points = sum(len(r) // 2 for z in data["zones"] for r in z["rings"])
    print(f"{dst}: {len(data['zones'])} offsets, {points} points")


if __name__ == "__main__":
    main()
