import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MirrorWorld } from "./MirrorWorld";

describe("Mirror World choices", () => {
  it("lets a player see a consequence, seek help and try a different choice", () => {
    render(<MirrorWorld />);
    fireEvent.click(screen.getByRole("button", { name: /bridge of boundaries/i }));
    expect(screen.getByRole("heading", { name: "The Bridge of Boundaries" })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: /hand over/i }));
    expect(screen.getByText(/guide was responsible/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /leave mirror world/i })).toHaveAttribute("href", "/app");
    fireEvent.click(screen.getByRole("button", { name: /ask the festival host for help/i }));
    expect(screen.getByRole("heading", { name: /after you took action/i })).toHaveFocus();
    expect(screen.getByText(/host listens and replaces/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /try another choice/i }));
    fireEvent.click(screen.getByRole("button", { name: /refuse and take the ferry/i }));
    expect(screen.getByText(/patience and respect/i)).toBeInTheDocument();
    expect(screen.queryByText(/host listens and replaces/i)).not.toBeInTheDocument();
  });

  it("keeps exit and help available before opening any scene", () => {
    render(<MirrorWorld />);
    expect(screen.getByRole("link", { name: /leave mirror world/i })).toHaveAttribute("href", "/app");
    expect(screen.getByText("Get help")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
