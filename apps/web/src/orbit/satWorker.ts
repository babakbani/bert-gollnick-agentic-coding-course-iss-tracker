// Web Worker: keeps the parsed TLEs and returns scene positions on each tick (F015, F016).
import { propagateBatch, toSatrecs, type TleLines } from './batch';

type InMsg = { type: 'load'; loadId: number; records: TleLines[] } | { type: 'tick'; time: number };
interface WorkerScope {
  onmessage: ((e: MessageEvent<InMsg>) => void) | null;
  postMessage(msg: unknown, transfer: Transferable[]): void;
}
const scope = self as unknown as WorkerScope;
let satrecs: ReturnType<typeof toSatrecs> = [];
let loadId = 0; // sent back with each reply, so the page can ignore replies for older objects (F037)

scope.onmessage = (e) => {
  const msg = e.data;
  if (msg.type === 'load') {
    satrecs = toSatrecs(msg.records);
    loadId = msg.loadId;
    return;
  }
  const { positions, indices, count } = propagateBatch(satrecs, new Date(msg.time));
  scope.postMessage({ type: 'positions', loadId, positions, indices, count }, [positions.buffer, indices.buffer]);
};
