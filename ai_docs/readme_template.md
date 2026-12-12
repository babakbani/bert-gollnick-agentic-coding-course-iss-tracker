# README template

The fixed structure of `README.md`. When the README is updated, keep these sections, in this order, with these headings, and fill them as described. Change the template first if the structure itself should change.

## Rules for the whole README

- **Audience:** someone who finds the repository on GitHub. They should see what the app does in the first screen, run it in the next, and find the details further down.
- **Language:** plain English, short sentences, no em dashes (use commas, colons or full stops).
- **Numbers that go stale:** feature count, test counts, object counts (satellites, debris), file sizes. Check them against the code or a test run before writing them, and update every place they appear (see the checklist at the end).
- **Images:** every image has alt text that says what is in it, not just its file name. Screenshots live in `docs/images/screenshots/`, other pictures in `docs/images/`. Screenshots are JPEG, the animation is a GIF.
- **Links inside the README** use GitHub's heading anchors (`#run-it`). Long sections end with `[Back to top](#iss-tracker)`.
- **Feature IDs** (F001 to FNNN) link the README to the specs in `ai_docs/features/`. Mention the ID when a sentence is about one feature.

## Sections

### `# ISS Tracker` (title and hero)
1. **Hero animation:** `docs/images/screenshots/iss-tracker-demo.gif`, with alt text that tells the story of the animation in one or two sentences (see "Hero animation" below).
2. **What it is:** one paragraph, what the app shows and what you can do with it, and the two parts (`apps/web`, `services/api`) in one sentence.
3. **How it was built:** one sentence: built during the Agentic Coding course with Claude Code, spec-first and test-driven, linking to the "How we built this with Claude" section.
4. **Contents line:** links to every `##` section, separated by ` · `.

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

### `## How we built this with Claude`
1. One paragraph on who did what (Claude Code wrote the code; the person set direction and reviewed).
2. Slide walkthrough thumbnails linking to `docs/iss-tracker-walkthrough.pdf`.
3. `### The workflow at a glance`: the AI-Sprint diagram, its colour note, how it maps to Scrum and CI/CD, and the practices table per step.
4. Numbered `###` steps: 1. Set up the project for Claude, 2. Follow a cookbook, 3. Write a spec with `/create-feature`, 4. Design with Claude Design, 5. Build with `/implement-feature` (with current test counts and examples of what tests and eyes caught), 6. Ship (branches, pull requests, merging), 7. Agents and parallel sessions.

### `## Credits`
Course, Earth picture, city lights picture, font, icons, time zone borders, each with source and licence. End with "This project is not affiliated with or endorsed by NASA."

### `## References`
Outside reading the README points to (for example Scrum.org on sprints).

## Hero animation

`docs/images/screenshots/iss-tracker-demo.gif`, made by `scripts/record-readme-gif.py` (the command is at the top of that file; it needs the app running and the Playwright Docker image). The script fakes the browser clock and captures every frame, so the animation is smooth however slowly the headless browser renders.

**Format:** 800 x 500 pixels (recorded at 1600 x 1000), 12 frames a second, time at 3600x throughout, exactly two turns of the view (47.9 s), so it loops without a visible jump. Aim for under 10 MB.

**Storyboard** (keep the script's `STORYBOARD` list and this list in step):
1. The wireframe globe alone, turning. Nothing else on: no ISS, orbit or spacewalker.
2. Day/night on, then off again, to show shading on the wireframe.
3. Orbit on.
4. ISS on.
5. Earth skin on at Graphics: Basic, with Day/night off, then on.
6. Graphics: Atmosphere.
7. Graphics: Full, with Day/night off, then on, to show the glow and the city lights.
8. Satellites on, first "Visible by eye" (with the ISS), then "All active".
9. Debris on (it drops in from space).
10. Sky on, then Altitude on.
11. Everything off again in reverse order, ending on the wireframe alone, so the loop closes.

When a new visible feature should be in the animation, add it to the storyboard here and in the script, keep the reverse steps matching, and keep the total at exactly two turns.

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
