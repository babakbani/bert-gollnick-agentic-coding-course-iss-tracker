// Web Worker: keeps the parsed TLEs and returns scene positions for the requested moments:
// one keyframe, or a first pair of them (F015, F016, F047).
import { propagateBatch, toSatrecs, type TleLines } from './batch';

type InMsg = { type: 'load'; loadId: number; records: TleLines[] } | { type: 'tick'; reqId: number; times: number[] };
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
  const frames = msg.times.map((time) => ({ time, ...propagateBatch(satrecs, new Date(time)) }));
  const transfer = frames.flatMap((f) => [f.positions.buffer, f.indices.buffer]);
  scope.postMessage({ type: 'positions', loadId, reqId: msg.reqId, frames }, transfer);
};
