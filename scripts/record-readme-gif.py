"""Record the README animation (docs/images/screenshots/iss-tracker-demo.gif) frame by frame.

The browser's clock is faked (Playwright's page.clock), so every frame is exactly 1/FPS seconds of
app time apart however slowly the headless browser renders. Calm style, like the 8 December
animation: time runs at 60x, so the ISS creeps along its orbit, the dots barely move (no TV snow at
GIF size) and the view stays almost still. The scene builds up and holds at the end, then the GIF
starts over.

Run with the app up (./scripts/up.sh), from the repository root:

  docker run --rm --network host -v "$PWD:/repo" -w /repo \\
    mcr.microsoft.com/playwright/python:v1.55.0-noble \\
    sh -c "pip install -q playwright==1.55.0 && apt-get -qq update && apt-get -qq install -y ffmpeg gifsicle >/dev/null && python scripts/record-readme-gif.py"

Storyboard (the README template, ai_docs/readme_template.md, keeps it in step): the wireframe
with the ISS and its orbit; Earth skin; Graphics: Full (atmosphere glow); Day/night (twilight and
city lights); debris raining in and bouncing into place; all active satellites; hold.
"""

import base64
import datetime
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
# Full-resolution video from the same frames, for YouTube or a GitHub video upload (not committed).
MP4_OUT = os.environ.get("MP4_OUT", "/tmp/iss-tracker-demo.mp4")
FPS = int(os.environ.get("FPS", "15"))  # frames captured per second of animation
GIF_FPS = int(os.environ.get("GIF_FPS", "10"))  # frames kept in the GIF
VIEWPORT = {"width": 1600, "height": 1000}
GIF_WIDTH = 720

SIDEREAL_DAY_S = 86164.0905
RATE = 60
# UTC time of day the page loads (today's date). The view starts from the same angle on every load
# (facing Europe and Africa) and barely turns at 60x, so this decides where day and night fall:
# 17:30 puts the evening line across Europe and Africa, with city lights on the night side.
START_UTC = os.environ.get("START_UTC", "17:30")
DURATION_S = float(os.environ.get("DURATION_S", "13"))

# Seconds into the animation, and what happens then.
ZOOM_OUT_STEPS = 3  # "-" presses before the first frame: the debris and satellite shells fit around the globe

STORYBOARD = [
    # 0 to 1.5 s: the wireframe globe with the ISS and its orbit
    (1.5, "toggle", "Earth skin"),  # Graphics menu is at Basic
    (3.0, "menu", "Graphics", "Full"),  # atmosphere glow
    (4.4, "toggle", "Day/night"),  # twilight band and city lights on the night side
    (6.0, "toggle", "Debris"),  # rains in from space and bounces into place
    (9.6, "toggle", "Satellites"),  # All active
    # 9.6 to 13 s: hold on everything, then the GIF starts over
]

START_LAYERS = {
    "iss": True, "spacewalk": False, "orbits": True, "earthSkin": True, "dayNight": False,
    "timeZones": False, "debris": False, "satellites": False, "sky": False, "altitude": False,
    "astronauts": False,
}


def act(page, step):
    kind = step[1]
    if kind in ("toggle", "speed"):  # a layer button, or a time button such as "3600x"
        page.get_by_role("button", name=step[2], exact=True).click()
    elif kind == "key":  # a keyboard shortcut, such as "-" to zoom out one step
        page.keyboard.press(step[2])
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
        hh, mm = (int(x) for x in START_UTC.split(":"))
        start = datetime.datetime.now(datetime.timezone.utc).replace(hour=hh, minute=mm, second=0, microsecond=0)
        page.clock.install(time=start)
        page.goto(URL)
        page.evaluate(
            """(layers) => {
                localStorage.setItem('iss-tracker.layers', JSON.stringify(layers));
                localStorage.setItem('iss-tracker.graphics', 'basic');
                localStorage.setItem('iss-tracker.satellite-group', 'active');
                localStorage.setItem('iss-tracker.spinPaused', 'false');
            }""",
            START_LAYERS,
        )
        page.reload()
        time.sleep(12)  # real time: textures, TLEs and the first ISS fix load
        # The faked clock runs a day ahead, so live ISS data soon looks out of date and the
        # stale-data notice would pop up near the end and break the loop. Hide it for the recording.
        page.add_style_tag(content="#notice { display: none !important; }")
        page.get_by_role("button", name="Earth skin", exact=True).click()  # always on at start (F040)
        page.get_by_role("button", name=f"{RATE}x", exact=True).click()
        for _ in range(ZOOM_OUT_STEPS):
            page.keyboard.press("-")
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
        f"fps={GIF_FPS},scale={GIF_WIDTH}:-1:flags=area,split[a][b];"
        "[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle"
    )
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{FRAMES_DIR}/f%04d.png", "-vf", vf, "-loop", "0", tmp], check=True)
    subprocess.run(["gifsicle", "-O3", "--lossy=60", "-o", OUT, tmp], check=True)
    os.remove(tmp)
    print(f"{OUT}: {os.path.getsize(OUT) / 1e6:.1f} MB, {DURATION_S:.2f} s")

    # MP4: every frame at full size, H.264, playable in browsers and accepted by YouTube and GitHub.
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{FRAMES_DIR}/f%04d.png",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", MP4_OUT], check=True)
    print(f"{MP4_OUT}: {os.path.getsize(MP4_OUT) / 1e6:.1f} MB, {VIEWPORT['width']} x {VIEWPORT['height']}, {FPS} fps")
    return 0


if __name__ == "__main__":
    sys.exit(main())
