# F023: Clear Docker container names

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05
**Related specs:** F003, F014 (Phase 1 walking skeleton)

## Goal
In Docker Desktop and `docker ps`, the app's group, containers, images and volume have short, readable names that say what each part is (web front-end, back-end and API), instead of the long folder name with `api-1` and `web-1`.

## User story
As a developer looking at Docker Desktop, I want the containers to be named after what they do so that I can tell at a glance which one is the web front-end and which is the back-end and API.

## Current behaviour
`docker-compose.yml` sets no project name, container names or image names, so Compose derives them from the folder:
- Group (project): `bert-gollnick-agentic-coding-course-iss-tracker`
- Containers: `bert-gollnick-agentic-coding-course-iss-tracker-api-1` and `...-web-1` (Docker Desktop shows `api-1`, `web-1`)
- Images: `bert-gollnick-agentic-coding-course-iss-tracker-api` and `...-web`
- Volume: `bert-gollnick-agentic-coding-course-iss-tracker_sat-data` (the SQLite satellite cache, F014)

The service names `api` and `web` are used elsewhere: `apps/web/nginx.conf` proxies to `http://api:8000`, and the README uses `docker compose logs -f api` and `docker compose restart api`.

## Requirements
- **Docker naming rule:** container, image and project names may only use letters, digits, `_`, `.` and `-` (project names: lower case). Spaces and `&` are not allowed, so "Web Front-end" and "Back-end & API" become:

  | Part | New name | Readable title (label) |
  |---|---|---|
  | Project (group) | `iss-tracker` | |
  | Web container | `iss-tracker-web-frontend` | Web Front-end |
  | API container | `iss-tracker-backend-api` | Back-end & API |
  | Web image | `iss-tracker-web` | |
  | API image | `iss-tracker-api` | |
  | Volume | `iss-tracker-sat-data` | |

- Set them in `docker-compose.yml`: top-level `name: iss-tracker`, `container_name` and `image` per service, and `name` on the volume.
- Each service gets the labels `org.opencontainers.image.title` ("Web Front-end" / "Back-end & API") and `org.opencontainers.image.description` (one line each), so the friendly titles show in `docker inspect` and in tools that read labels.
- **Service names stay `api` and `web`**, so nginx's `proxy_pass http://api:8000`, `depends_on` and the README's `docker compose logs -f api` keep working unchanged.
- The new volume starts empty; the API rebuilds the satellite cache on the first request (F014). The README says how to remove the old volume: `docker volume rm bert-gollnick-agentic-coding-course-iss-tracker_sat-data`.
- Running `./scripts/down.sh` once **before** switching branches removes the old containers; the README notes this so the old group does not linger in Docker Desktop.

## Acceptance criteria
- [x] After `./scripts/down.sh` (old names) and `./scripts/up.sh` (new), Docker Desktop shows a group `iss-tracker` with `iss-tracker-web-frontend` and `iss-tracker-backend-api`.
- [x] `docker ps --format '{{.Names}} {{.Image}}'` lists the new container and image names.
- [x] `docker inspect iss-tracker-backend-api --format '{{index .Config.Labels "org.opencontainers.image.title"}}'` prints `Back-end & API`.
- [x] http://localhost:8081 and http://localhost:8081/api/health work as before.
- [x] `docker compose logs -f api` still works.
- [x] Typecheck and the full test suite are green.

## Affected files
- `docker-compose.yml`: project name, `container_name`, `image`, labels, volume name.
- `services/api/tests/compose.test.ts` (new): reads `docker-compose.yml` and `apps/web/nginx.conf` as text.
- `README.md`: the new names, the one-time `down.sh` before upgrading, removing the old volume.

## Out of scope
- Renaming the services `api` and `web` (would break nginx and the README commands).
- The test-stage image tags in `scripts/test.sh --docker` (`iss-tracker-web:test`, `iss-tracker-api:test`): already short and clear.
- Copying data from the old volume into the new one.

## Tests
- **Level:** unit (config checks on text files)
- **Runner and location:** Vitest, `services/api/tests/compose.test.ts`
- **Cases:**
  - [x] `docker-compose.yml` has top-level `name: iss-tracker`.
  - [x] Service `web` has `container_name: iss-tracker-web-frontend` and `image: iss-tracker-web`; service `api` has `container_name: iss-tracker-backend-api` and `image: iss-tracker-api`.
  - [x] Every `container_name` and `image` value matches `^[a-zA-Z0-9][a-zA-Z0-9_.-]*$` (Docker's rule; `image` may also contain `/` and `:`).
  - [x] The labels `org.opencontainers.image.title` are `"Web Front-end"` for `web` and `"Back-end & API"` for `api`.
  - [x] The volume `sat-data` has `name: iss-tracker-sat-data`.
  - [x] Regression: `apps/web/nginx.conf` still contains `proxy_pass http://api:8000;`, and the services are still called `api` and `web`.
- **Red first:** all of the above except the nginx regression case (already true).
- **Visual check:** Docker Desktop's container list after `./scripts/up.sh`.

## Implementation notes
- Verified 2026-12-05: `docker compose ls` shows `iss-tracker`; `docker ps` shows `iss-tracker-web-frontend iss-tracker-web` and `iss-tracker-backend-api iss-tracker-api`; the label prints `Back-end & API`.
- In the API image build, `compose.test.ts` is reported as 6 skipped (the files are outside the build context); locally all 6 run and pass.

## Implementation ideas (optional)
- No YAML library (no new dependencies): read the file as text and check the lines inside each service block with simple regular expressions, or split on the top-level `services:` keys.
- The API image's build context is `services/api`, so `docker-compose.yml` is not inside it. In the image build, `compose.test.ts` cannot find the file; use `it.skipIf(!existsSync(composePath))` with a clear test name, so the check runs locally (`./scripts/test.sh`) and is reported as skipped, not passed, in the image build.

## Open questions and dependencies
- `container_name` means only one copy of the app can run at a time on a machine (for example not two git worktrees at once). Fine for this project?
- Are `iss-tracker-web-frontend` and `iss-tracker-backend-api` the names you want, or something shorter such as `iss-web` and `iss-api`?
