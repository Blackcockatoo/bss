import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PetRuntimeStage } from "./PetRuntimeStage";
import { DEFAULT_VITALS, type Interaction } from "@/vitals";
import { CARE_APPEARANCE_WINDOW_MS, MEAL_SETTLE_MS } from "@/pet/careAppearance";
import { deriveSriYantraProjectionV2 } from "@/lib/geometry/projection";

type PetType = "auralia" | "evolved" | "geometry";

let petType: PetType = "auralia";
let vitals = DEFAULT_VITALS;
let lastAction: Interaction | null = null;
let lastActionAt = 0;
const genome = {
  red60: [1, 2, 3],
  blue60: [4, 5, 6],
  black60: [0, 6, 1],
};

vi.mock("@/lib/store", () => ({
  useStore: (
    selector: (state: {
      petType: PetType; genome: typeof genome; vitals: typeof vitals;
      lastAction: Interaction | null; lastActionAt: number;
    }) => unknown,
  ) => selector({ petType, genome, vitals, lastAction, lastActionAt }),
}));

vi.mock("@/components/AuraliaMetaPet", () => ({
  default: () => <div data-testid="auralia-renderer" />,
}));

vi.mock("@/components/VisualDNAPet", () => ({
  VisualDNAPet: () => <div data-testid="visual-dna-renderer" />,
}));

vi.mock("@/components/SriYantraPetDisplay", () => ({
  SriYantraPetDisplay: ({
    red,
    blue,
    black,
  }: {
    red?: string;
    blue?: string;
    black?: string;
  }) => (
    <div
      data-testid="geometry-renderer"
      data-red={red}
      data-blue={blue}
      data-black={black}
    />
  ),
}));

beforeEach(() => {
  petType = "auralia";
  vitals = DEFAULT_VITALS;
  lastAction = null;
  lastActionAt = 0;
});

describe("PetRuntimeStage", () => {
  it("uses Auralia as the default companion form", () => {
    render(<PetRuntimeStage />);

    expect(screen.getByTestId("auralia-pet-runtime")).toBeInTheDocument();
    expect(screen.getByTestId("auralia-renderer")).toBeInTheDocument();
    expect(screen.queryByTestId("visual-dna-renderer")).not.toBeInTheDocument();
  });

  it("uses Visual DNA and the forged body for the Evolved form", () => {
    petType = "evolved";
    render(<PetRuntimeStage />);

    expect(screen.getByTestId("visual-dna-pet-runtime")).toBeInTheDocument();
    expect(screen.getByTestId("visual-dna-renderer")).toBeInTheDocument();
    expect(screen.queryByTestId("auralia-renderer")).not.toBeInTheDocument();
  });

  it("projects the live Moss60 genome through the Geometry wrapper", () => {
    petType = "geometry";
    render(<PetRuntimeStage />);

    // The stage must not talk to SriYantraPetDisplay directly: the strands it
    // receives are derived (and padded to 60 digits) by GeometryAvatarRenderer.
    const renderer = screen.getByTestId("geometry-renderer");
    expect(screen.getByTestId("geometry-pet-runtime")).toBeInTheDocument();
    const expected = deriveSriYantraProjectionV2(genome);
    expect(renderer).toHaveAttribute("data-red", expected.strands.red);
    expect(renderer).toHaveAttribute("data-blue", expected.strands.blue);
    expect(renderer).toHaveAttribute("data-black", expected.strands.black);
  });

  it("looks full after a meal, settles into a cocoon, and wakes afterwards", () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(<PetRuntimeStage />);
      const stage = screen.getByTestId("auralia-pet-runtime");
      expect(stage).toHaveAttribute("data-care-appearance", "steady");

      vitals = { ...vitals, hunger: 10 };
      lastAction = "feed";
      lastActionAt = Date.now();
      rerender(<PetRuntimeStage />);
      expect(stage).toHaveAttribute("data-care-appearance", "sated");

      act(() => vi.advanceTimersByTime(MEAL_SETTLE_MS));
      expect(stage).toHaveAttribute("data-care-appearance", "cocoon");

      act(() => vi.advanceTimersByTime(CARE_APPEARANCE_WINDOW_MS.feed! - MEAL_SETTLE_MS));
      expect(stage).toHaveAttribute("data-care-appearance", "steady");
    } finally {
      vi.useRealTimers();
    }
  });

  it("cocoons when energy is low and branches into a lively look when recovered", () => {
    vitals = { ...vitals, energy: 20 };
    const { rerender } = render(<PetRuntimeStage />);
    const stage = screen.getByTestId("auralia-pet-runtime");
    expect(stage).toHaveAttribute("data-care-appearance", "cocoon");

    vitals = { ...vitals, energy: 80, mood: 85 };
    rerender(<PetRuntimeStage />);
    expect(stage).toHaveAttribute("data-care-appearance", "lively");
  });
});
