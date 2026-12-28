import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createMemory } from "./memory";
import { MemoryControls } from "./MemoryControls";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("shows opt-in, editable scores and a cancellable erase confirmation", () => {
  vi.stubGlobal("navigator", { locks: { request: async (_: string, task: () => void) => task() } });
  const store = createMemory("demo");
  render(<MemoryControls store={store}/>);
  const summary = screen.getByText(/Creature memory/);
  expect(summary.closest("details")?.open).toBe(false);
  fireEvent.click(summary);
  fireEvent.click(screen.getByRole("button", { name: "Remember interests" }));
  expect(screen.getAllByRole("combobox")).toHaveLength(8);
  fireEvent.change(screen.getByRole("combobox", { name: "Light" }), { target: { value: "7" } });
  expect(store.read()?.light).toBe(7);
  fireEvent.click(screen.getByRole("button", { name: "Erase interests" }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(store.read()?.light).toBe(7);
  fireEvent.click(screen.getByRole("button", { name: "Erase interests" }));
  fireEvent.click(screen.getByRole("button", { name: "Erase all eight and turn off" }));
  expect(store.read()).toBeNull();
});
