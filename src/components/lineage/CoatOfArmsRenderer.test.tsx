import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { generateFounderCoatOfArms } from "@/lib/lineage";
import { CoatOfArmsRenderer } from "./CoatOfArmsRenderer";

describe("CoatOfArmsRenderer", () => {
  it("isolates every gradient, clip and title when shields share a page", () => {
    const coat = generateFounderCoatOfArms("one", 45);
    const { container } = render(
      <>
        <CoatOfArmsRenderer
          coatOfArms={{ ...coat, division: "per-bend" }}
          label="One shield"
        />
        <CoatOfArmsRenderer
          coatOfArms={{ ...coat, division: "per-saltire" }}
          label="Two shield"
        />
      </>,
    );
    expect(screen.getByRole("img", { name: "One shield" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Two shield" })).toBeInTheDocument();
    const ids = [...container.querySelectorAll("[id]")].map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const svg of container.querySelectorAll("svg")) {
      const markup = svg.outerHTML;
      for (const match of markup.matchAll(/url\(#([^)]*)\)/g))
        expect(svg.querySelector(`[id="${match[1]}"]`)).not.toBeNull();
    }
  });
});

it("embeds the illustrated charges and inherited markers in the printable shield", () => {
  const coat = generateFounderCoatOfArms("illustrated", 45);
  coat.charges = [{ charge: "eagle", tincture: "azure", position: { x: 46, y: 49, scale: 1.1, rotation: 25 } }];
  coat.lineageMarkers = [{ charge: "moon", tincture: "or", position: "top-left", generation: 0, side: "left" }];
  const { container, rerender } = render(<CoatOfArmsRenderer coatOfArms={coat} />);
  const images = [...container.querySelectorAll("svg.coat-of-arms image")];
  expect(images).toHaveLength(2);
  for (const image of images) expect(image).toHaveAttribute("href", expect.stringMatching(/^data:image\/webp;base64,/));
  expect(images[0].getAttribute("filter")).toMatch(/-relief-azure\)$/);
  expect(images[0].parentElement).toHaveAttribute("transform", "translate(46, 49) scale(1.1) rotate(25)");
  expect(images[1].closest(".lineage-markers")).not.toBeNull();
  rerender(<CoatOfArmsRenderer coatOfArms={coat} showMarkers={false} />);
  expect(container.querySelector(".lineage-markers")).toBeNull();
});
