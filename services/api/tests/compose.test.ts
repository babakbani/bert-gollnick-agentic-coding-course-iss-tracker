// F023: readable Docker names. Reads docker-compose.yml and nginx.conf as text (no YAML library).
// The API image builds from services/api, where these files are not present: there the checks
// are reported as skipped, and they run locally with ./scripts/test.sh.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../../../', import.meta.url);
const composePath = fileURLToPath(new URL('docker-compose.yml', root));
const nginxPath = fileURLToPath(new URL('apps/web/nginx.conf', root));
const haveFiles = existsSync(composePath) && existsSync(nginxPath);
const compose = haveFiles ? readFileSync(composePath, 'utf8') : '';

/** The lines of one service block under `services:` (two-space indented key). */
function service(name: string): string {
  const m = new RegExp(`^  ${name}:\\n((?:    .*\\n|\\s*\\n)*)`, 'm').exec(compose);
  return m?.[1] ?? '';
}
const value = (block: string, key: string) => new RegExp(`^\\s*${key}:\\s*"?([^"\\n]+)"?\\s*$`, 'm').exec(block)?.[1];
const DOCKER_NAME = /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/;

describe.skipIf(!haveFiles)('docker-compose names (F023, needs the repo root)', () => {
  it('names the project iss-tracker', () => {
    expect(compose).toMatch(/^name: iss-tracker$/m);
  });
  it('names the containers and images after what they do', () => {
    expect(value(service('web'), 'container_name')).toBe('iss-tracker-web-frontend');
    expect(value(service('web'), 'image')).toBe('iss-tracker-web');
    expect(value(service('api'), 'container_name')).toBe('iss-tracker-backend-api');
    expect(value(service('api'), 'image')).toBe('iss-tracker-api');
  });
  it('uses only characters Docker allows', () => {
    for (const s of ['web', 'api']) {
      expect(value(service(s), 'container_name')).toMatch(DOCKER_NAME);
      expect(value(service(s), 'image')).toMatch(/^[a-zA-Z0-9][a-zA-Z0-9_.\/:-]*$/);
    }
  });
  it('keeps the readable titles as labels', () => {
    expect(value(service('web'), 'org.opencontainers.image.title')).toBe('Web Front-end');
    expect(value(service('api'), 'org.opencontainers.image.title')).toBe('Back-end & API');
  });
  it('names the satellite cache volume', () => {
    expect(compose).toMatch(/^volumes:\n {2}sat-data:\n {4}name: iss-tracker-sat-data$/m);
  });
  it('regression: services are still called api and web, and nginx still proxies to api', () => {
    expect(service('api')).not.toBe('');
    expect(service('web')).not.toBe('');
    expect(readFileSync(nginxPath, 'utf8')).toContain('proxy_pass http://api:8000;');
  });
});
