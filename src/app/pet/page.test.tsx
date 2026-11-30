import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PetPage from "@/app/pet/page";
import { saveDnaImprint } from "@/lib/dnaImprint";
import { getRouteProgression } from "@/lib/routeProgression";

const startTick = vi.fn();
const stopTick = vi.fn();
const setPetType = vi.fn();
const initializeStarterAddons = vi.fn().mockResolvedValue({
  success: true,
  addonsCreated: 3,
});

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/PetRuntimeStage", () => ({
  PetRuntimeStage: ({ interactivePerformance }: { interactivePerformance?: boolean }) => (
    <div data-testid={interactivePerformance ? "pet-runtime-stage" : "compact-pet-stage"} />
  ),
}));

vi.mock("@/components/BreedingChamber", () => ({
  BreedingChamber: () => <div data-testid="saved-family">Registered companion family</div>,
}));

vi.mock("@/components/HUD", () => ({
  HUD: () => <div>HUD</div>,
  HUDAdvancedStats: () => <div>Advanced Stats</div>,
}));

vi.mock("@/components/PetResponseOverlay", () => ({
  PetResponseOverlay: () => <div data-testid="pet-response-overlay" />,
}));

vi.mock("@/components/RouteProgressionCard", () => ({
  RouteProgressionCard: () => <div data-testid="route-progression-card" />,
}));

vi.mock("@/components/RouteTutorialControls", () => ({
  RouteTutorialControls: () => <button type="button">Replay tutorial</button>,
}));

vi.mock("@/components/addons/AddonInventoryPanel", () => ({
  AddonInventoryPanel: () => <div>Addon Inventory</div>,
}));

vi.mock("@/components/addons/PetProfilePanel", () => ({
  PetProfilePanel: () => <div>Pet Profile</div>,
}));

vi.mock("@/components/EvolutionPanel", () => ({
  EvolutionPanel: () => <div data-testid="evolution-panel" />,
}));

vi.mock("@/components/WellnessSync", () => ({
  WellnessSync: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div data-testid="wellness-sync" /> : null,
}));

vi.mock("@/components/RegistrationCertificate", () => ({
  RegistrationCertificate: ({ isOpen }: { isOpen?: boolean }) =>
    isOpen ? <div data-testid="registration-certificate" /> : null,
  CertificateButton: ({ onClick }: { onClick: () => void }) => (
    <button type="button" onClick={onClick}>
      View Certificate
    </button>
  ),
}));

vi.mock("@/lib/addons/starter", () => ({
  initializeStarterAddons: () => initializeStarterAddons(),
}));

vi.mock("@/lib/journeyProgress", () => ({
  useJourneyProgressTracker: () => ({
    progress: {},
    markCompleted: vi.fn(),
  }),
}));

const storeState = {
  startTick,
  stopTick,
  evolution: {
    state: "GENETICS",
    birthTime: 1710000000000,
  },
  lastAction: null,
  lastActionAt: 0,
  petType: "auralia" as const,
  setPetType,
};

vi.mock("@/lib/store", () => ({
  useStore: (selector: (store: typeof storeState) => unknown) =>
    selector(storeState),
}));

describe("PetPage", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/pet");
    setPetType.mockReset();
    window.localStorage.clear();
    saveDnaImprint({
      selectedSeed: "blue",
      resonanceClass: "Tidal Orbit",
      liveMutationSeed: "2-4-6-8-0",
      dominantLattice: "2 circle · 4 square",
      completedMode: "sound",
      updatedAt: 1710000000000,
    });
  });

  it("opens the existing family panel directly without changing the companion form", () => {
    render(<PetPage />);
    fireEvent.click(screen.getByRole("link", { name: "Companion family" }));
    expect(screen.getByTestId("saved-family")).toBeInTheDocument();
    expect(within(screen.getByRole("dialog")).getByRole("heading", { name: "Systems" })).toBeInTheDocument();
    expect(setPetType).not.toHaveBeenCalled();
  });

  it("restores the family panel from its bookmarked hash", () => {
    window.history.replaceState(null, "", "/pet#family");
    render(<PetPage />);
    expect(screen.getByTestId("saved-family")).toBeInTheDocument();
    expect(setPetType).not.toHaveBeenCalled();
  });

  it("opens the certificate without entering the mechanics lab", () => {
    render(<PetPage />);
    fireEvent.click(screen.getByRole("button", { name: /View Certificate/i }));
    expect(screen.getByTestId("registration-certificate")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: /Mechanics Lab/i })).not.toBeInTheDocument();
  });

  it("surfaces the latest DNA imprint on the canonical pet route", async () => {
    render(<PetPage />);

    await waitFor(() => {
      expect(initializeStarterAddons).toHaveBeenCalled();
    });

    expect(screen.getByTestId("pet-runtime-stage")).toBeInTheDocument();
    expect(
      screen.getByText(getRouteProgression("pet").summary),
    ).toBeInTheDocument();
    expect(screen.getByText(/Latest DNA imprint/i)).toBeInTheDocument();
    expect(screen.getByText(/Tidal Orbit/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Re-open DNA Hub/i }),
    ).toBeInTheDocument();
  });

  it("switches the active body engine from the mechanics lab", async () => {
    render(<PetPage />);

    fireEvent.click(
      screen.getByRole("button", { name: /Advanced \/ Mechanics Lab/i }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Form" }));
    fireEvent.click(
      screen.getByRole("button", { name: /Evolved \/ Body Forge/i }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Geometry \/ Sri Yantra/i }),
    );

    expect(setPetType).toHaveBeenNthCalledWith(1, "evolved");
    expect(setPetType).toHaveBeenNthCalledWith(2, "geometry");
    expect(
      screen.getByRole("link", { name: /Open Body Forge/i }),
    ).toHaveAttribute("href", "/body-forge");
  });

  it("opens the registration certificate from the advanced section", async () => {
    render(<PetPage />);

    await waitFor(() => {
      expect(initializeStarterAddons).toHaveBeenCalled();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Advanced \/ Mechanics Lab/i }),
    );
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Systems" }));
    expect(
      screen.queryByTestId("registration-certificate"),
    ).not.toBeInTheDocument();

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /View Certificate/i }));
    expect(screen.getByTestId("registration-certificate")).toBeInTheDocument();
  });

  it("opens with four choices and can return from a section", async () => {
    render(<PetPage />);

    fireEvent.click(
      screen.getByRole("button", { name: /Advanced \/ Mechanics Lab/i }),
    );

    const lab = within(screen.getByRole("dialog"));
    for (const section of ["Form", "Systems", "Stats", "Links"]) {
      expect(lab.getByRole("button", { name: section })).toBeInTheDocument();
    }
    expect(lab.queryByRole("button", { name: "Auralia Companion" })).not.toBeInTheDocument();
    fireEvent.click(lab.getByRole("button", { name: "Form" }));
    expect(lab.getByRole("button", { name: "Auralia Companion" })).toBeInTheDocument();
    fireEvent.click(lab.getByRole("button", { name: "Go back" }));
    expect(lab.getByRole("button", { name: "Links" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Teacher Hub/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Links/i }));
    expect(
      screen.queryByRole("link", { name: /Teacher Hub/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Breed Geometry/i }),
    ).not.toBeInTheDocument();
  });

  it("toggles the evolution panel from the advanced section", async () => {
    render(<PetPage />);

    await waitFor(() => {
      expect(initializeStarterAddons).toHaveBeenCalled();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Advanced \/ Mechanics Lab/i }),
    );
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Systems" }));
    expect(screen.queryByTestId("evolution-panel")).not.toBeInTheDocument();

    const evolutionToggle = screen.getByRole("button", { name: /Evolution/i });
    fireEvent.click(evolutionToggle);
    expect(screen.getByTestId("evolution-panel")).toBeInTheDocument();

    fireEvent.click(evolutionToggle);
    expect(screen.queryByTestId("evolution-panel")).not.toBeInTheDocument();
  });
});
