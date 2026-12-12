# README template

The fixed structure of `README.md`. When the README is updated, keep these sections, in this order, with these headings, and fill them as described. Change the template first if the structure itself should change.

## Rules for the whole README

- **Audience:** someone who finds the repository on GitHub, often through my portfolio. They should see what the app does in the first screen, how I built it with Claude Code next, and how to run it after that, with the details further down.
- **Voice:** "How I built this with Claude Code" is written in the first person (I, my): it shows what I am learning about agentic coding. The technical sections can say "we" for the project (me and Claude Code).
- **Language:** plain English, short sentences, no em dashes (use commas, colons or full stops).
- **Numbers that go stale:** feature count, test counts, object counts (satellites, debris), file sizes. Check them against the code or a test run before writing them, and update every place they appear (see the checklist at the end).
- **Images:** every image has alt text that says what is in it, not just its file name. Screenshots live in `docs/images/screenshots/`, other pictures in `docs/images/`. Screenshots are JPEG, the animation is a GIF.
- **Links inside the README** use GitHub's heading anchors (`#run-it`). Long sections end with `[Back to top](#iss-tracker)`.
- **Feature IDs** (F001 to FNNN) link the README to the specs in `ai_docs/features/`. Mention the ID when a sentence is about one feature.

## Sections

### `# ISS Tracker` (title and hero)
1. **Hero animation:** `docs/images/screenshots/iss-tracker-demo.gif`, with alt text that tells the story of the animation in one or two sentences (see "Hero animation" below).
2. **What it is:** one paragraph, what the app shows and what you can do with it, and the two parts (`apps/web`, `services/api`) in one sentence.
3. **How it was built:** one sentence in the first person: I built it with Claude Code during the Agentic Coding course, spec-first and test-driven, linking to the "How I built this with Claude Code" section.
4. **Contents line:** links to every `##` section, separated by ` · `.

### `## How I built this with Claude Code`
First section after the title, because the README is part of my portfolio. Written in the first person.
1. One paragraph on who did what (Claude Code wrote the code; I set the direction, made the decisions and reviewed), and why I built it.
2. Slide walkthrough thumbnails linking to `docs/iss-tracker-walkthrough.pdf`.
3. `### The workflow at a glance`: the AI-Sprint diagram, its colour note, how it maps to Scrum and CI/CD, and the practices table per step.
4. Numbered `###` steps: 1. Set up the project for Claude, 2. Follow a cookbook, 3. Write a spec with `/create-feature`, 4. Design with Claude Design, 5. Build with `/implement-feature` (with current test counts and examples of what tests and eyes caught), 6. Ship (branches, pull requests, merging), 7. Agents and parallel sessions.

### `## Run it`
- **You need:** the tools (Docker with Compose, Git).
- **Code block:** clone, `cd`, `./scripts/up.sh`. Then the URL (http://localhost:8081) and `./scripts/down.sh`.
- **Bullets:** different port (`WEB_PORT`), what the first start does (tests in the build, first download from CelesTrak), logs, names in Docker Desktop, upgrade notes, what works on Vercel and what needs the API.
- `### Developing without Docker (optional)`: the two `npm run dev` terminals and the test commands.

### `## Features`
1. **Highlights:** 6 to 8 bullets, one per thing a visitor would notice, each starting with a bold name. Update when a feature changes what a visitor sees.
2. **Colour key:** table of layer, dots, colour. Update when a colour or group changes.
3. **All N features:** one sentence with the current count, linking to `ai_docs/features/`.
4. **Full feature table** in a `<details>` block, summary "Show the full feature table (F001 to FNNN)". Columns: ID, Feature, What you get, Data and tech. One row per spec, in number order.
5. **Default layers:** one sentence on what starts off and what is remembered.
6. **Screenshots:** two rows of clickable thumbnails (`<a href><img width="24%">`): first "from the bare wireframe to everything in orbit", then "hover card, camera views and phone".

### `## Controls`
Table of input and action: mouse, keys (`F`, `L`, `P`, `R`, arrows, `+`/`-`), time buttons, toolbar buttons, the menus (Graphics, Debris cloud, Satellite group), hover.

### `## Tools used`
- `### External APIs`: table of API, what we use from it, features. Free, no keys, only our API calls them.
- `### Development tools`: table of tool and what it was used for, then the Orca and VS Code pictures with one line each.

### `## Architecture and project constraints`
- `### How a request flows`: the ASCII diagram (browser, nginx, Express, outside services), three numbered steps, then the exceptions (computed in the browser, local development, Vercel).
- `### Live data: what is polled, and how`: table of data, upstream API, protocol, how often the browser asks, how often the API refreshes, key, cost and terms.
- `### Project constraints`: the rules from `CLAUDE.md` and the cookbook, grouped as Architecture, Stack, 3D conventions, Way of working, Scope.

### `## Decisions and trade-offs`
One `###` per big decision (SQLite cache, refresh rates, exaggerated altitudes), each with **Why**, **Drawbacks** and, where useful, **Alternatives we did not choose**. Then `### Other decisions`: table of decision, why, trade-off. Add a row when a spec settles a real choice.

### `## Credits`
Course, Earth picture, city lights picture, font, icons, time zone borders, each with source and licence. End with "This project is not affiliated with or endorsed by NASA."

### `## References`
Outside reading the README points to (for example Scrum.org on sprints).

## Hero animation

`docs/images/screenshots/iss-tracker-demo.gif`, made by `scripts/record-readme-gif.py` (the command is at the top of that file; it needs the app running and the Playwright Docker image). The script fakes the browser clock and captures every frame, so the animation is smooth however slowly the headless browser renders.

**Format:** 720 x 450 pixels at 10 frames a second (recorded at 1600 x 1000, 15 frames a second), 128 colours, time at 600x, with 4 s at 3600x while the night side is on, 31 s in all. At 600x the ISS and the dots glide and the Earth turns under day, night and the city lights; faster speeds look choppy at GIF frame rates. The view turns about 135 degrees in that time, so the loop jumps a little (accepted). The page loads at 17:30 UTC on the faked clock (`START_UTC`), which puts the day and night line and the city lights in view. Aim for under 10 MB.

**Dots in a GIF:** the app draws debris and satellites about 2.5 pixels wide. Shrinking the 1600-wide recording to 720 makes them about 1 pixel, which flickers like TV snow. So the camera zooms out (`-` five times) while debris and satellites are on, which packs them into visible shells; the GIF is shrunk by averaging pixels (`flags=area`), not sharpened; and lossy compression stays at 60. Recording at the GIF's own size instead keeps the dots sharp, but the toolbar no longer fits.

**Full-resolution video:** the script also writes an MP4 (1600 x 1000, 15 frames a second) from the same frames, to `MP4_OUT`. It is not committed: upload it to YouTube, or drag it into the README in GitHub's web editor (videos up to 10 MB on a free account), and put the link or player directly under the GIF.

**Storyboard:** it follows the order the app was built in, and shows only the key steps (keep the script's `STORYBOARD` list and this list in step):
1. The wireframe sphere alone, turning in front of the stars (the first front end).
2. ISS on, then Orbit on (the live position and the orbit from the API).
3. Zoom out, Debris on (it drops in from space), then Satellites on (All active): the data from CelesTrak, as shells around the Earth. Satellites off and zoom back in.
4. The three.js layers: Earth skin on at Graphics: Basic, then Graphics: Full (atmosphere glow), then Day/night on (night side and city lights), then 4 s at 3600x so the Earth turns under the night side, and back to 600x.
5. Everything else off again in reverse order, ending on the wireframe alone, so the loop closes.

Keep it short: a new feature goes in only if it is a key step in the story. Keep the reverse steps matching, so it starts and ends on the wireframe alone.

## Checklist when a feature ships

- [ ] Feature table: a new row for the spec, and the summary "F001 to FNNN".
- [ ] "All N features" count.
- [ ] Highlights, Controls and the Colour key, if a visitor would notice the change.
- [ ] Refresh rates and data tables, if the feature changes what is fetched or how often.
- [ ] Decisions: a row in "Other decisions" if the spec settled a real choice.
- [ ] Test counts in "Build each spec with `/implement-feature`" (from the latest test run).
- [ ] The list of where features came from in "Write a spec for every feature".
- [ ] Credits, for any new picture, font or data source.
- [ ] Screenshots or the hero animation, if the feature changes the look.
