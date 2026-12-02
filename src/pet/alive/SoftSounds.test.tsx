import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SoftSounds } from "./SoftSounds";

afterEach(() => vi.unstubAllGlobals());

function openPanel() {
  const director = { play: vi.fn(() => true) };
  render(<SoftSounds director={director} />);
  const panel = screen.getByText("Soft Sounds", { selector: "summary" }).closest("details")!;
  panel.open = true;
  return { director, toggle: screen.getByRole("button", { name: "Sound" }) };
}

it("plays a visual reaction without creating an audio context by default", () => {
  const createAudio = vi.fn();
  vi.stubGlobal("AudioContext", createAudio);
  const { director, toggle } = openPanel();
  expect(toggle).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(screen.getByRole("button", { name: "Soft brush" }));
  expect(director.play).toHaveBeenCalledWith("peace", { source: "touch", intensity: 0.55, record: false });
  expect(screen.getByRole("status")).toHaveTextContent("Your pet relaxes.");
  expect(createAudio).not.toHaveBeenCalled();
});

it("drops pending audio if the learner mutes before the context resumes", async () => {
  let resume!: () => void;
  const audio = {
    state: "suspended",
    resume: vi.fn(() => new Promise<void>(resolve => { resume = resolve; })),
    createBuffer: vi.fn(),
    close: vi.fn(async () => {}),
  };
  vi.stubGlobal("AudioContext", class { constructor() { return audio; } });
  const { toggle } = openPanel();
  fireEvent.click(toggle);
  fireEvent.click(screen.getByRole("button", { name: "Little purr" }));
  expect(audio.resume).toHaveBeenCalledOnce();
  fireEvent.click(toggle);
  await act(async () => resume());
  expect(toggle).toHaveAttribute("aria-pressed", "false");
  expect(audio.createBuffer).not.toHaveBeenCalled();
});
