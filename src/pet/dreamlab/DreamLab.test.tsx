import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = { paused: false, reduced: false };
vi.mock("@/pet/alive/AliveContext", () => ({
  useAlivePaused: () => state.paused,
  useAliveReducedMotion: () => state.reduced,
}));
vi.mock("next/dynamic", () => ({
  default: (loader: () => Promise<{ default: React.ComponentType }>) => {
    // Resolve the lazy pool synchronously for tests.
    const Lazy = (props: Record<string, unknown>) => {
      const [Comp, setComp] = React.useState<React.ComponentType | null>(null);
      React.useEffect(() => {
        void loader().then((m) => setComp(() => m.default));
      }, []);
      return Comp ? <Comp {...props} /> : null;
    };
    return Lazy;
  },
}));
import React from "react";
import DreamLabPanel from "./DreamLabPanel";
import DreamPool from "./DreamPool";

async function openPanel() {
  const view = render(<DreamLabPanel />);
  const details = view.container.querySelector("details[data-dream-lab]") as HTMLDetailsElement;
  expect(details.open).toBe(false);
  expect(view.container.querySelector("[data-dream-pool-panel]")).toBeNull();
  await act(async () => {
    details.open = true;
    fireEvent(details, new Event("toggle"));
  });
  await screen.findByText("Tap to place a seed.");
  return view;
}

beforeEach(() => {
  state.paused = false;
  state.reduced = false;
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("Dream laboratory panel", () => {
  it("mounts the pool only after the fold-out opens", async () => {
    await openPanel();
    expect(screen.getByRole("status")).toHaveTextContent("All three can open a seed together.");
    expect(document.querySelector("canvas[data-dream-pool]")).toHaveAttribute("aria-hidden", "true");
  });

  it("places a seed in the centre with the keyboard and updates the status", async () => {
    await openPanel();
    const water = screen.getByRole("button", { name: /Place seed in pool/ });
    water.focus();
    fireEvent.click(water, { detail: 0 });
    expect(screen.getByRole("status")).toHaveTextContent("Each visitor lights one petal.");
  });

  it("switches groups and shows that group's traits", async () => {
    await openPanel();
    const select = screen.getByLabelText("Group") as HTMLSelectElement;
    expect(select.value).toBe("19");
    fireEvent.click(screen.getByRole("button", { name: /Meet another group/ }));
    expect(select.value).toBe("20");
    fireEvent.change(select, { target: { value: "1" } });
    const traits = document.querySelector("[data-dream-traits]")!;
    expect(traits).toHaveTextContent("Curiosity58");
    expect(traits).toHaveTextContent("Social97");
  });

  it("offers Step 1s under reduced motion and advances without animating", async () => {
    state.reduced = true;
    const raf = vi.spyOn(window, "requestAnimationFrame");
    render(<DreamPool />);
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
    const step = screen.getByRole("button", { name: /Step 1s/ });
    fireEvent.click(step);
    fireEvent.click(screen.getByRole("button", { name: /Reset/ }));
    expect(screen.getByRole("status")).toHaveTextContent("All three can open a seed together.");
    expect(raf).not.toHaveBeenCalled();
    expect(screen.getByText(/Reduced motion is on/)).toBeInTheDocument();
  });

  it("pauses with the pet", () => {
    state.paused = true;
    render(<DreamPool />);
    expect(screen.getByRole("status")).toHaveTextContent("The pool is paused with your pet.");
    expect(screen.getByRole("button", { name: /Place seed in pool/ })).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Step 1s/ })).toBeNull();
  });

  it("writes nothing to storage", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    await openPanel();
    fireEvent.click(screen.getByRole("button", { name: /Place seed in pool/ }), { detail: 0 });
    fireEvent.click(screen.getByRole("button", { name: /Pause/ }));
    fireEvent.click(screen.getByRole("button", { name: /Step 1s/ }));
    fireEvent.click(screen.getByRole("button", { name: /Reset/ }));
    fireEvent.click(screen.getByRole("button", { name: /Meet another group/ }));
    fireEvent.click(screen.getByRole("button", { name: "Rain" }));
    expect(setItem).not.toHaveBeenCalled();
  });

  it("explains itself in plain words", async () => {
    await openPanel();
    const how = document.querySelector("[data-dream-how]")!;
    expect(how).toHaveTextContent("A group number always makes the same three creatures");
    expect(how).toHaveTextContent("not your pet's mind");
    expect(how).toHaveTextContent("Nothing is saved or sent anywhere");
    expect(how.textContent).not.toMatch(/conscious|intelligen|feeling/i);
  });
});
