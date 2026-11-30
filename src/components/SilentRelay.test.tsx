import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SilentRelay } from "./SilentRelay";

vi.mock("./living-genome/LivingScene", () => ({ LivingCompanion: () => <div>Your pet</div> }));
afterEach(() => localStorage.clear());

function Flight() {
  const [scanner, setScanner] = useState(false);
  return <SilentRelay scanner={scanner} setScanner={setScanner} />;
}

it.each([
  ["Drift", ["Left", "Right", "Centre"]],
  ["Signal", ["Short", "Short", "Long"]],
])("lets the %s route unlock the scanner and restores it on return", (route, answers) => {
  const first = render(<Flight />);
  fireEvent.click(screen.getByRole("button", { name: new RegExp("^" + route) }));
  for (const answer of answers) fireEvent.click(screen.getByRole("button", { name: answer }));
  expect(screen.getByText(/Pulse Scanner online/)).toBeVisible();
  first.unmount();
  render(<Flight />);
  expect(screen.getByText(/Pulse Scanner online/)).toBeVisible();
});

it("lets the pet show a clue again after a missed lane", () => {
  render(<Flight />);
  const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
  press(/^Drift/);
  press("Right");
  expect(screen.getByText(/wobbles, then steadies/)).toBeVisible();
  press("Ask your pet for a clue");
  expect(screen.getByText(/looks toward the left gap/)).toBeVisible();
  press("Left");
  press("Ask your pet for a clue");
  expect(screen.getByText(/looks toward the right gap/)).toBeVisible();
});
