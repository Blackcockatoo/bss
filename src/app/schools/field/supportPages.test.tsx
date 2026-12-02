import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import FieldTeacherGuidePage from "@/app/schools/field/guide/page";
import FieldSafetyPage from "@/app/schools/field/safety/page";
import { isPathnameAllowedByPolicy } from "@/lib/childSafeBaseline";

afterEach(cleanup);

describe("Field-owned support pages", () => {
  it("keeps the concise teacher guide available inside the Field boundary", () => {
    render(<FieldTeacherGuidePage />);

    expect(
      screen.getByRole("heading", { name: /^Teacher guide$/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Before class/i)).toBeInTheDocument();
    expect(screen.getByText(/During the lesson/i)).toBeInTheDocument();
    expect(screen.getByText(/After the lesson/i)).toBeInTheDocument();
  });

  it("gives a teacher the quick facts: time, devices, accounts, printing, evidence", () => {
    render(<FieldTeacherGuidePage />);

    expect(
      screen.getByRole("heading", { name: /^Quick facts$/i }),
    ).toBeInTheDocument();
    for (const label of ["Time per lesson", "Devices", "Accounts", "What to print", "Evidence"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByText(/Students never sign in/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Behind the Picture pack/i }),
    ).toHaveAttribute("href", "/schools/field/print/behind-the-picture");
  });

  it("keeps safeguarding, retention and parent information offline", () => {
    render(<FieldSafetyPage />);

    expect(
      screen.getByRole("heading", { name: /Safety and privacy at a glance/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Parent and carer information/i)).toBeInTheDocument();
    expect(screen.getByText(/35 days/i)).toBeInTheDocument();
    expect(screen.getByText(/If a concern arises/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /eSafety Commissioner — educators/i }),
    ).toHaveAttribute("href", "https://www.esafety.gov.au/educators");
  });

  it("only links to routes approved by the Field profile", () => {
    for (const Page of [FieldTeacherGuidePage, FieldSafetyPage]) {
      const { container, unmount } = render(<Page />);
      for (const anchor of container.querySelectorAll("a[href]")) {
        const href = anchor.getAttribute("href");
        expect(href).not.toBeNull();
        if (href?.startsWith("http://") || href?.startsWith("https://")) {
          continue;
        }
        expect(isPathnameAllowedByPolicy(href ?? "", "field"), href ?? "").toBe(
          true,
        );
      }
      unmount();
    }
  });
});
