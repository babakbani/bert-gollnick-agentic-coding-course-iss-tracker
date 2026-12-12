"""Record the README animation (docs/images/screenshots/iss-tracker-demo.gif) frame by frame.

The browser's clock is faked (Playwright's page.clock), so every frame is exactly 1/FPS seconds of
app time apart however slowly the headless browser renders. Time runs at 3600x the whole way, so
the view turns once every 23.93 s; the animation lasts exactly two turns, and it starts and ends
on the bare wireframe globe, so it loops without a visible jump.

Run with the app up (./scripts/up.sh), from the repository root:

  docker run --rm --network host -v "$PWD:/repo" -w /repo \\
    mcr.microsoft.com/playwright/python:v1.55.0-noble \\
    sh -c "pip install -q playwright==1.55.0 && apt-get -qq update && apt-get -qq install -y ffmpeg gifsicle >/dev/null && python scripts/record-readme-gif.py"

Storyboard (the README template, ai_docs/readme_template.md, keeps it in step):
  wireframe alone, spinning; Day/night on and off; Orbit; ISS; Earth skin at Basic, Day/night
  off then on; Graphics: Atmosphere; Graphics: Full, Day/night off then on; Satellites (Visible
  by eye, then All active); Debris (drops in); Sky; Altitude; then everything off again in
  reverse order, back to the wireframe alone.
"""

import base64
import os
import re
import shutil
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright

URL = os.environ.get("URL", "http://localhost:8081/")
OUT = os.environ.get("OUT", "docs/images/screenshots/iss-tracker-demo.gif")
FRAMES_DIR = os.environ.get("FRAMES_DIR", "/tmp/readme-gif-frames")
FPS = int(os.environ.get("FPS", "15"))  # frames captured per second of animation
GIF_FPS = int(os.environ.get("GIF_FPS", "12"))  # frames kept in the GIF
VIEWPORT = {"width": 1600, "height": 1000}
GIF_WIDTH = 800

SIDEREAL_DAY_S = 86164.0905
RATE = 3600
DURATION_S = float(os.environ.get("DURATION_S", 2 * SIDEREAL_DAY_S / RATE))  # two full turns of the view: 47.87 s

# Seconds into the animation, and what happens then.
STORYBOARD = [
    (1.5, "toggle", "Day/night"),  # shading on the wireframe
    (3.5, "toggle", "Day/night"),  # off again
    (5.0, "toggle", "Orbit"),
    (6.8, "toggle", "ISS"),
    (8.6, "toggle", "Earth skin"),  # Graphics menu is at Basic
    (10.6, "toggle", "Day/night"),  # night side on the Basic Earth
    (12.6, "menu", "Graphics", "Atmosphere"),
    (15.4, "menu", "Graphics", "Full"),
    (17.0, "toggle", "Day/night"),  # off: glow even all round, no city lights
    (18.8, "toggle", "Day/night"),  # on: night side, twilight and city lights
    (21.4, "toggle", "Satellites"),  # Visible by eye
    (23.6, "menu", "Satellite group", "All active"),
    (26.4, "toggle", "Debris"),  # drops in from space and bounces into place
    (30.4, "toggle", "Sky"),
    (32.0, "toggle", "Altitude"),
    # Back to the start, in reverse order
    (35.6, "toggle", "Altitude"),
    (36.4, "toggle", "Sky"),
    (37.2, "toggle", "Debris"),
    (38.0, "toggle", "Satellites"),
    (39.0, "toggle", "Earth skin"),
    (40.2, "toggle", "ISS"),
    (41.2, "toggle", "Orbit"),
    (42.4, "toggle", "Day/night"),
]

START_LAYERS = {
    "iss": False, "spacewalk": False, "orbits": False, "earthSkin": True, "dayNight": False,
    "timeZones": False, "debris": False, "satellites": False, "sky": False, "altitude": False,
    "astronauts": False,
}


def act(page, step):
    kind = step[1]
    if kind == "toggle":
        page.get_by_role("button", name=step[2], exact=True).click()
    else:
        _, _, menu, option = step
        page.get_by_role("button", name=re.compile(f"^{re.escape(menu)}: ")).click()
        page.locator(".colour-menu:popover-open").get_by_text(option, exact=True).click()
    page.mouse.move(60, 40)  # rest the pointer on the title, away from the dots


def main():
    shutil.rmtree(FRAMES_DIR, ignore_errors=True)
    os.makedirs(FRAMES_DIR)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport=VIEWPORT)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.clock.install()
        page.goto(URL)
        page.evaluate(
            """(layers) => {
                localStorage.setItem('iss-tracker.layers', JSON.stringify(layers));
                localStorage.setItem('iss-tracker.graphics', 'basic');
                localStorage.setItem('iss-tracker.satellite-group', 'brightest');
                localStorage.setItem('iss-tracker.spinPaused', 'false');
            }""",
            START_LAYERS,
        )
        page.reload()
        time.sleep(12)  # real time: textures, TLEs and the first ISS fix load
        page.get_by_role("button", name="Earth skin", exact=True).click()  # always on at start (F040)
        page.get_by_role("button", name=f"{RATE}x", exact=True).click()
        page.mouse.move(60, 40)
        page.clock.run_for(2000)
        page.clock.pause_at((page.evaluate("Date.now()") + 500) / 1000)  # seconds in the Python API, a little ahead

        total = round(DURATION_S * FPS)
        cdp = page.context.new_cdp_session(page)
        steps = list(STORYBOARD)
        for i in range(total):
            t = i / FPS
            while steps and steps[0][0] <= t:
                act(page, steps.pop(0))
            page.clock.run_for(round((i + 1) * 1000 / FPS) - round(i * 1000 / FPS))  # whole ms, adding up exactly
            time.sleep(0.03)  # let worker replies (real time) land
            # Straight from Chromium: page.screenshot waits for the page's (faked) animation frame.
            png = cdp.send("Page.captureScreenshot", {"format": "png"})["data"]
            with open(f"{FRAMES_DIR}/f{i:04d}.png", "wb") as f:
                f.write(base64.b64decode(png))
            if i % FPS == 0:
                print(f"{t:5.1f} s", flush=True)
        browser.close()
    if errors:
        print("Browser errors:", *errors[:10], sep="\n  ")

    # GIF: one palette for the whole animation, scaled to GIF_WIDTH, then optimised.
    tmp = OUT + ".tmp.gif"
    vf = (
        f"fps={GIF_FPS},scale={GIF_WIDTH}:-1:flags=lanczos,split[a][b];"
        "[a]palettegen=max_colors=192:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle"
    )
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{FRAMES_DIR}/f%04d.png", "-vf", vf, "-loop", "0", tmp], check=True)
    subprocess.run(["gifsicle", "-O3", "--lossy=60", "-o", OUT, tmp], check=True)
    os.remove(tmp)
    print(f"{OUT}: {os.path.getsize(OUT) / 1e6:.1f} MB, {DURATION_S:.2f} s")
    return 0


if __name__ == "__main__":
    sys.exit(main())
