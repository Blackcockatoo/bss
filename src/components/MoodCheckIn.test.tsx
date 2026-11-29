import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MoodCheckIn } from "./MoodCheckIn";

vi.mock("./living-genome/LivingScene", () => ({ LivingCompanion: () => <div>Your pet</div> }));
afterEach(() => localStorage.clear());
const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("Check-in", () => {
  it("offers support for two feelings and discards answers when closed", () => {
    render(<MoodCheckIn />);
    tap("Rough day");
    tap("Tired");
    tap("Worried");
    expect(screen.getByRole("button", { name: "Sad" })).toBeDisabled();
    tap("Continue");
    tap("Help me find the words");
    expect(screen.getByText(/show it to a trusted adult/i)).toBeVisible();
    tap("Done for now");
    tap("Start check-in");
    tap("Skip question");
    expect(screen.queryByText(/you picked/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Try a battle" })).toBeVisible();
    expect(localStorage.length).toBe(0);
  });

  it("prompts once per day and keeps the manual entry point", () => {
    const first = render(<MoodCheckIn daily />);
    expect(screen.getByRole("heading", { name: "How’s it going today?" })).toBeVisible();
    tap("Skip check-in");
    first.unmount();
    render(<MoodCheckIn daily />);
    expect(screen.getByRole("button", { name: "Start check-in" })).toBeVisible();
  });
});
