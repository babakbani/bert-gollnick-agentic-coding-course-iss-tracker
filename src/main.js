import { createScene } from './scene/createScene.js';

createScene(document.getElementById('app'));

const status = document.getElementById('status');
fetch('/api/health')
  .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
  .then((body) => { status.textContent = `api ${body.status}`; })
  .catch(() => { status.textContent = 'api offline'; });
