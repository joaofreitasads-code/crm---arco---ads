/** Evita syncs Meta paralelos que bloqueiam o servidor e o SQLite por ~40s. */

let syncing = false;
let lastFinishedAt = 0;

const COOLDOWN_MS = 3 * 60 * 1000;

export type MetaSyncGuardResult =
  | { acquired: true }
  | { acquired: false; reason: "in_progress" | "recent" };

export function tryAcquireMetaSync(force: boolean): MetaSyncGuardResult {
  if (syncing) return { acquired: false, reason: "in_progress" };
  if (!force && Date.now() - lastFinishedAt < COOLDOWN_MS) {
    return { acquired: false, reason: "recent" };
  }
  syncing = true;
  return { acquired: true };
}

export function releaseMetaSync() {
  syncing = false;
  lastFinishedAt = Date.now();
}

export function isMetaSyncInProgress() {
  return syncing;
}
