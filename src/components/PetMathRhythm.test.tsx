import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PetMathRhythm } from "./PetMathRhythm";

vi.mock("@/lib/registry/runtime", () => ({ usePetRegistryStore: () => ({}) }));
vi.mock("@/lib/moss60/embodiment", () => ({
  deriveMoss60Embodiment: () => ({ motif: [2, 3, 1], beatMs: 480, restMs: 200, expressionStrength: 1 }),
}));
vi.mock("./living-genome/LivingScene", () => ({ LivingCompanion: () => null }));

it("echoes the player's count, adds the strand and advances to blue", () => {
  vi.useFakeTimers();
  try {
    const { container } = render(<PetMathRhythm />);
    const details = container.querySelector("details")!;
    details.open = true;
    fireEvent(details, new Event("toggle"));
    const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    press("Use your pet’s Moss60 rhythm");
    press("Trade beats with your pet");
    press("Start a duet");
    act(() => vi.runAllTimers());
    press("Tap a beat");
    press("Let my pet reply");
    expect(screen.getByText(/Together you made 3 beats/)).toBeTruthy();
    act(() => vi.runAllTimers());
    press("Play the blue strand");
    expect(screen.getByText(/blue strand play 3/)).toBeTruthy();
    press("End duet");
    expect(screen.getByRole("button", { name: "Start a duet" })).toBeTruthy();
  } finally {
    vi.useRealTimers();
  }
});
