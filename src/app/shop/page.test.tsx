import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { STARTER_TEMPLATE_IDS } from "@/lib/addons/starter";
import { useAddonStore } from "@/lib/addons/store";
import ShopPage from "./page";

vi.mock("@/lib/childSafeRoute.client", () => ({ useEnforceChildSafeClientRoute: () => false }));
vi.mock("@/lib/pricing/hooks", () => ({ useSubscription: () => ({ planId: "free" }) }));

it("collects Moon Garden gear once and links the chosen piece to its pet preview", async () => {
  render(<ShopPage />);
  fireEvent.click(screen.getByRole("button", {name: /Moon Moth/}));
  expect(screen.getByRole("link", {name: "View on pet"})).toHaveAttribute("href", "/pet?wardrobe=custom-addon-1027");
  fireEvent.click(screen.getByRole("button", {name: "Collect starter kit"}));
  await screen.findByText(`Added ${STARTER_TEMPLATE_IDS.length} items to your wardrobe.`);
  const moth = useAddonStore.getState().addons["custom-addon-1027-1"];
  expect(moth.name).toBe("Moon Moth");
  fireEvent.click(screen.getByRole("button", {name: "Collect starter kit"}));
  await screen.findByText("Your starter kit is already in your wardrobe.");
  expect(useAddonStore.getState().addons[moth.id]).toBe(moth);
});
