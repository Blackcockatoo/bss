// The complete on-device schema. Only an explicit enable can create the key.
// Scores describe the creature's interests, with no event history or timestamps.
export type Memory = Record<"hello" | "play" | "discover" | "quiet" | "rhythm" | "light" | "stone" | "seed", number>;
export const blankMemory: Memory = Object.freeze({
  hello: 0, play: 0, discover: 0, quiet: 0, rhythm: 0, light: 0, stone: 0, seed: 0,
});
const fields = Object.keys(blankMemory) as (keyof Memory)[];
type Snapshot = { memory: Memory | null; error: string };
const off: Snapshot = { memory: null, error: "" };
const valid = (n: number) => Number.isInteger(n) && n >= 0 && n <= 12;

function decode(raw: string | null): Snapshot {
  if (raw === null) return off;
  if (raw.length <= 160) {
    try {
      const data = JSON.parse(raw);
      if (data && typeof data === "object" && !Array.isArray(data) &&
        Object.keys(data).length === fields.length && fields.every(k => valid(data[k]))) {
        return { memory: Object.freeze(data), error: "" };
      }
    } catch { /* Leave unreadable data intact for explicit erasure. */ }
  }
  return { memory: null, error: "These interests can’t be read. Erase them to start again." };
}

type Change = "enable" | "erase" | { field: keyof Memory; value?: number };

export function createMemory(petId: string) {
  const key = "metapet:interests:v1:" + petId;
  let snapshot = off;
  let revision = 0;
  let pending = 0;
  const listeners = new Set<() => void>();
  function publish(next: Snapshot) {
    snapshot = next;
    listeners.forEach(notify => notify());
  }
  function refresh(event?: StorageEvent | PageTransitionEvent) {
    if (event && "key" in event && event.key !== null && event.key !== key) return;
    if (event && "newValue" in event && event.newValue === null) revision++;
    try { publish(decode(localStorage.getItem(key))); }
    catch { publish({ memory: null, error: "Browser storage is unavailable. Play can continue without saved interests." }); }
  }

  async function change(action: Change) {
    if (typeof action === "object" && (!snapshot.memory || !fields.includes(action.field) ||
      (action.value !== undefined && !valid(action.value)))) return;
    // No automatic backlog if a suspended tab holds the lock.
    if (typeof action === "object" && action.value === undefined && pending >= 8) return;
    if (action === "erase") revision++;
    const requested = revision;
    pending++;
    try {
      if (!navigator.locks) {
        if (action === "erase") { localStorage.removeItem(key); refresh(); }
        else publish({ ...snapshot, error: "This browser needs Web Locks to save interests safely." });
        return;
      }
      await navigator.locks.request(key, () => {
        if (action !== "erase" && requested !== revision) return;
        if (action === "erase") localStorage.removeItem(key);
        else {
          // Re-read inside the per-pet lock so an edit in another tab survives.
          const current = decode(localStorage.getItem(key));
          if (action === "enable" && current === off) {
            localStorage.setItem(key, JSON.stringify(blankMemory));
          } else if (typeof action === "object" && current.memory) {
            const { field, value } = action;
            const score = value ?? Math.min(12, current.memory[field] + 1);
            if (score !== current.memory[field]) {
              localStorage.setItem(key, JSON.stringify({ ...current.memory, [field]: score }));
            } else if (!snapshot.error && snapshot.memory && fields.every(k => snapshot.memory?.[k] === current.memory?.[k])) return;
          }
        }
        refresh();
      });
    } catch {
      refresh();
      publish({ ...snapshot, error: action === "erase"
        ? "Erasure failed. Check browser storage and retry."
        : "Couldn’t save those interests. Check browser storage and retry." });
    } finally { pending--; }
  }

  return {
    read: () => snapshot.memory,
    snapshot: () => snapshot,
    server: () => off,
    enable: () => change("enable"),
    erase: () => change("erase"),
    edit: (field: keyof Memory, value: number) => change({ field, value }),
    learn(field: keyof Memory) { if (snapshot.memory) void change({ field }); },
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (listeners.size === 1) {
        window.addEventListener("storage", refresh);
        window.addEventListener("pageshow", refresh);
        refresh();
      }
      return () => {
        listeners.delete(listener);
        if (!listeners.size) {
          window.removeEventListener("storage", refresh);
          window.removeEventListener("pageshow", refresh);
        }
      };
    },
  };
}
