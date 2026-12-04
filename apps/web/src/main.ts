import './style.css';
import { createScene } from './scene/createScene';

const app = document.getElementById('app');
const status = document.getElementById('status');
if (!app || !status) throw new Error('index.html is missing #app or #status');

createScene(app);

fetch('/api/health')
  .then((r) => (r.ok ? (r.json() as Promise<{ status: string }>) : Promise.reject(r.status)))
  .then((body) => {
    status.textContent = `api ${body.status}`;
  })
  .catch(() => {
    status.textContent = 'api offline';
  });
