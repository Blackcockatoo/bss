import { blank, learn, type Activity, type Affinities } from "./genesis";

type Change = "enable" | "erase" | { activity: Activity; garden: boolean };
export type Snapshot = { memory: Affinities | null; error: string; retryEnable?: boolean };
const off: Snapshot = { memory: null, error: "" };
const keys = Object.keys(blank) as (keyof Affinities)[];

export function decode(raw: string | null): Snapshot {
  if (raw === null) return off;
  if (raw.length <= 128) {
    try {
      const data = JSON.parse(raw);
      if (data && Object.keys(data).length === keys.length && keys.every(key =>
        Number.isInteger(data[key]) && (key === "garden" ? Math.abs(data[key]) <= 6 : data[key] >= 0 && data[key] <= 12)
      )) return { memory: data, error: "" };
    } catch { /* Never repair a broken record by overwriting a pet. */ }
  }
  return { memory: null, error: "Unreadable habits. Erase them to start again." };
}

// Atomic single-key writes under a per-pet Web Lock. No queued gesture can
// resurrect an erased record. An unsupported browser keeps playing privately.
export function habitStore(id: string) {
  const key = "metapet:genesis:v1:" + id;
  const listeners = new Set<() => void>();
  let snapshot = off;
  const publish = (next: Snapshot) => {
    snapshot = next;
    listeners.forEach(notify => notify());
  };
  function refresh(event?: StorageEvent | PageTransitionEvent) {
    if (event && "key" in event && event.key && event.key !== key) return;
    try { publish(decode(localStorage.getItem(key))); }
    catch { publish({ memory: null, error: "Browser storage unavailable." }); }
  }
  async function change(action: Change) {
    if (typeof action !== "string" && !snapshot.memory) return;
    try {
      if (!navigator.locks) {
        if (action === "erase") { localStorage.removeItem(key); refresh(); return; }
        publish({ memory: null, error: "Saving needs a browser with Web Locks.", retryEnable: true });
        return;
      }
      await navigator.locks.request(key, () => {
        const value = decode(localStorage.getItem(key));
        if (action === "erase") localStorage.removeItem(key);
        else if (action === "enable" && !value.memory && !value.error)
          localStorage.setItem(key, JSON.stringify(blank));
        else if (typeof action !== "string" && value.memory) {
          const next = learn(value.memory, action.activity, action.garden);
          if (keys.some(k => next[k] !== value.memory![k])) localStorage.setItem(key, JSON.stringify(next));
        }
        refresh();
      });
    } catch {
      if (typeof action !== "string") {
        // Re-read under failure rather than treating an unsuccessful update as erasure.
        refresh();
        if (snapshot.memory) {
          publish({ memory: snapshot.memory, error: "Could not save this interaction. Showing the last saved habits. Check device storage and try again." });
        }
        return;
      }
      publish({ memory: null, error: action === "erase"
        ? "Could not erase habits. Check browser storage and retry."
        : "Could not enable habits. Check browser storage and try again.", retryEnable: action === "enable" });
    }
  }
  return {
    change, read: () => snapshot, server: () => off,
    subscribe(notify: () => void) {
      listeners.add(notify);
      if (listeners.size === 1) {
        window.addEventListener("storage", refresh);
        window.addEventListener("pageshow", refresh);
        refresh();
      }
      return () => {
        listeners.delete(notify);
        if (!listeners.size) {
          window.removeEventListener("storage", refresh);
          window.removeEventListener("pageshow", refresh);
        }
      };
    },
  };
}
