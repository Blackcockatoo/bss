import { afterEach, expect, it, vi } from "vitest";
import { blankMemory, createMemory } from "./memory";

const key = "metapet:interests:v1:a";
const locks = { request: async (_: string, callback: () => void) => callback() };
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("starts off, keeps eight bounded scores per creature and erases only the chosen one", async () => {
  vi.stubGlobal("navigator", { locks });
  const a = createMemory("a"), b = createMemory("b");
  const stop = a.subscribe(() => {});
  expect(a.read()).toBeNull();
  a.learn("light");
  await a.edit("light", 5);
  expect(localStorage.getItem(key)).toBeNull();
  await a.enable();
  await b.enable();
  for (let i = 0; i < 40; i++) { a.learn("light"); await Promise.resolve(); }
  await a.edit("stone", 6);
  for (const value of [NaN, 0.3, -1, 13]) await a.edit("stone", value);
  expect(a.read()).toEqual({ ...blankMemory, light: 12, stone: 6 });
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual(a.read());
  expect(localStorage.getItem(key)!.length).toBeLessThanOrEqual(160);
  await a.edit("stone", 0);
  expect(a.read()?.stone).toBe(0);
  await b.edit("rhythm", 3);
  await a.erase();
  expect(localStorage.getItem(key)).toBeNull();
  expect(b.read()?.rhythm).toBe(3);
  stop();
});

it("merges independent tab edits and ignores stale writes after another tab erases", async () => {
  vi.stubGlobal("navigator", { locks });
  const a = createMemory("a"), b = createMemory("a");
  const stop = a.subscribe(() => {});
  await a.enable();
  await b.enable();
  await b.edit("rhythm", 10);
  await a.edit("play", 4);
  expect(a.read()).toEqual({ ...blankMemory, play: 4, rhythm: 10 });
  await b.erase();
  a.learn("seed");
  expect(a.read()).toBeNull();
  expect(localStorage.getItem(key)).toBeNull();
  await b.enable();
  window.dispatchEvent(new StorageEvent("storage", { key, newValue: localStorage.getItem(key) }));
  expect(a.read()).toEqual(blankMemory);
  localStorage.clear();
  window.dispatchEvent(new StorageEvent("storage", { key: null }));
  expect(a.read()).toBeNull();
  stop();
});

it("bounds the pending updates under contention and invalidates them before erasure", async () => {
  vi.stubGlobal("navigator", { locks });
  const a = createMemory("a");
  await a.enable();
  const callbacks: (() => void)[] = [];
  vi.stubGlobal("navigator", { locks: { request: (_: string, cb: () => void) => callbacks.push(cb) } });
  for (let i = 0; i < 1000; i++) a.learn("play");
  expect(callbacks).toHaveLength(8);
  void a.erase();
  callbacks.pop()?.();
  callbacks.forEach(cb => cb());
  expect(localStorage.getItem(key)).toBeNull();
});

it("rejects damaged data, preserves the original record, and allows erasure without Web Locks", async () => {
  vi.stubGlobal("navigator", { locks });
  const a = createMemory("a");
  for (const raw of ["{", "[]", "null", "0".repeat(161), JSON.stringify({ ...blankMemory, light: 22 }),
    JSON.stringify({ ...blankMemory, rawTrace: [] })]) {
    localStorage.setItem(key, raw);
    await a.enable();
    expect(a.read()).toBeNull();
    expect(a.snapshot().error).toBeTruthy();
    expect(localStorage.getItem(key)).toBe(raw);
  }
  vi.stubGlobal("navigator", {});
  await a.erase();
  await a.enable();
  expect(a.snapshot().error).toContain("Web Locks");
  expect(localStorage.getItem(key)).toBeNull();
});

it("reports storage failures and keeps the last committed scores visible", async () => {
  vi.stubGlobal("navigator", { locks });
  const scores = { ...blankMemory, seed: 6 };
  vi.stubGlobal("localStorage", {
    getItem: () => JSON.stringify(scores),
    setItem: () => { throw Error("quota"); },
    removeItem: () => { throw Error("blocked"); },
  });
  const a = createMemory("a");
  await a.enable();
  await a.edit("seed", 8);
  expect(a.snapshot().error).toContain("save");
  expect(a.read()).toEqual(scores);
  await a.erase();
  expect(a.snapshot().error).toContain("Erasure failed");
  expect(a.read()).toEqual(scores);
});
