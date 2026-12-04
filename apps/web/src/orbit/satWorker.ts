// Web Worker: keeps the parsed TLEs and returns scene positions on each tick (F015, F016).
import { propagateBatch, toSatrecs, type TleLines } from './batch';

type InMsg = { type: 'load'; records: TleLines[] } | { type: 'tick'; time: number };
interface WorkerScope {
  onmessage: ((e: MessageEvent<InMsg>) => void) | null;
  postMessage(msg: unknown, transfer: Transferable[]): void;
}
const scope = self as unknown as WorkerScope;
let satrecs: ReturnType<typeof toSatrecs> = [];

scope.onmessage = (e) => {
  const msg = e.data;
  if (msg.type === 'load') {
    satrecs = toSatrecs(msg.records);
    return;
  }
  const { positions, indices, count } = propagateBatch(satrecs, new Date(msg.time));
  scope.postMessage({ type: 'positions', positions, indices, count }, [positions.buffer, indices.buffer]);
};
