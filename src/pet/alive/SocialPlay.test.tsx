import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { PersonalityTraits } from "@/genome/types";
import { createDirector } from "./director";
import { SocialPlay } from "./SocialPlay";

const p: PersonalityTraits = { affection: 40, curiosity: 60, discipline: 30, energy: 95, independence: 35, loyalty: 40, playfulness: 95, social: 40, temperament: "playful", quirks: [] };

describe("social play controls", () => {
  it("offers accessible turns, shows the companion response and resets without a reload", () => {
    const director = createDirector({
      form: "geometry", seed: 0, personality: p, blocked: () => false, reduced: () => false,
      socialContext: () => ({ energy: 80, mood: 80, resting: false }),
      clock: { now: () => 0, request: () => 1, cancel: () => {} },
    });
    const { rerender } = render(<SocialPlay director={director} disabled={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Say hello" }));
    expect(screen.getByRole("status")).toHaveTextContent("acknowledges");
    expect(screen.getByText(/Try next: Invite play/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Invite play" }));
    expect(screen.getByRole("status")).toHaveTextContent("returns your play invitation");
    rerender(<SocialPlay director={director} disabled />);
    expect(screen.getByRole("button", { name: "Say hello" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Reset session" }));
    expect(director.getSocial().turns).toBe(0);
  });
});
