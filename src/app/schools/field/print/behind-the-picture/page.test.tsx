import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import PrintBehindThePicturePage from "@/app/schools/field/print/behind-the-picture/page";
import { BEHIND_THE_PICTURE_SESSIONS } from "@/lib/schools/behindThePicturePack";

afterEach(cleanup);

describe("Behind the Picture print pack", () => {
  it("renders a teacher plan and a worksheet for every lesson", () => {
    render(<PrintBehindThePicturePage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Behind the Picture" }),
    ).toBeInTheDocument();
    for (const session of BEHIND_THE_PICTURE_SESSIONS) {
      expect(
        screen.getByRole("heading", {
          level: 2,
          name: `Lesson ${session.number}: ${session.title}`,
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 2, name: session.worksheet.title }),
      ).toBeInTheDocument();
    }
    expect(screen.getAllByRole("heading", { name: "Assessment rubric" })).toHaveLength(5);
    expect(screen.getAllByRole("heading", { name: "Teacher script" })).toHaveLength(5);
    expect(screen.getAllByRole("heading", { name: "Differentiation" })).toHaveLength(5);
    expect(screen.getAllByRole("heading", { name: "Discussion questions" })).toHaveLength(5);
    expect(screen.getAllByText(/First name or class alias/)).toHaveLength(5);
    expect(
      screen.getByRole("button", { name: /Print \/ Save as PDF/i }),
    ).toBeInTheDocument();
  });

  it("renders the Lesson 1 number grid and the drawn creature", () => {
    render(<PrintBehindThePicturePage />);
    const grid = screen.getByRole("table", {
      name: /Mystery creature number grid/i,
    });
    expect(within(grid).getAllByRole("row")).toHaveLength(12);
    expect(within(grid).getAllByRole("cell")).toHaveLength(144);
    expect(
      screen.getByRole("img", { name: /Decoded mystery creature/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /cropped to just its eyes/i }),
    ).toBeInTheDocument();
  });

  it("states that Expressions is not part of the school build and does not link to it", () => {
    const { container } = render(<PrintBehindThePicturePage />);
    expect(
      screen.getByText(/Expressions is not part of MetaPet School or Field Mode/),
    ).toBeInTheDocument();
    const hrefs = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href") ?? "");
    expect(hrefs.some((href) => href.includes("/expressions"))).toBe(false);
    expect(
      hrefs.filter((href) => href.startsWith("http")).every((href) =>
        /^https:\/\/(?:www\.australiancurriculum\.edu\.au|www\.esafety\.gov\.au|smartcopying\.edu\.au)\//.test(href),
      ),
    ).toBe(true);
  });

  it("prints official curriculum wording beside each code", () => {
    render(<PrintBehindThePicturePage />);
    expect(screen.getByText(/explain how digital systems represent all data using numbers/)).toBeInTheDocument();
    expect(
      screen.getAllByText(/rehearse and refine strategies for seeking, giving and denying permission respectfully/).length,
    ).toBeGreaterThan(0);
  });
});
