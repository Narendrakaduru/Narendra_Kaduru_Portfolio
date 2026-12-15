import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Navbar from "../../../src/components/Navbar/Navbar.jsx";

function renderNavbar(initialEntries = ["/"]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Navbar />
    </MemoryRouter>
  );
}

describe("Navbar", () => {
  it("renders a link for every primary navigation item", () => {
    renderNavbar();

    const labels = screen
      .getAllByRole("link")
      .map((link) => link.textContent.trim())
      .filter((label) => label && !label.startsWith("Narendra Kaduru"));

    expect(labels).toEqual([
      "Home",
      "Engineering",
      "Experience",
      "Technologies",
      "Projects",
      "Blog",
      "Contact",
    ]);
  });

  it("only exposes hash targets that can exist on the home page", () => {
    renderNavbar();

    const hashLinks = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"))
      .filter((href) => href?.startsWith("/#"));

    expect(hashLinks.length).toBeGreaterThan(0);
    for (const href of hashLinks) {
      expect(href).toMatch(/^\/#[\w-]+$/);
    }
  });

  it("marks the active section with aria-current", () => {
    renderNavbar(["/#projects"]);

    expect(screen.getByRole("link", { name: "Projects" })).toHaveAttribute(
      "aria-current",
      "location"
    );
    expect(screen.getByRole("link", { name: "Contact" })).not.toHaveAttribute(
      "aria-current"
    );
  });

  it("marks the blog route as the current page", () => {
    renderNavbar(["/blogs"]);

    expect(screen.getByRole("link", { name: "Blog" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("opens the mobile menu, focuses the first link, and closes on Escape", async () => {
    const user = userEvent.setup();
    renderNavbar();

    const toggle = screen.getByRole("button", { name: /open navigation menu/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("primary-nav-menu")).not.toHaveClass(
      "eng-nav-links--open"
    );

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAccessibleName(/close navigation menu/i);
    expect(document.getElementById("primary-nav-menu")).toHaveClass(
      "eng-nav-links--open"
    );
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Home" })).toHaveFocus()
    );

    await user.keyboard("{Escape}");

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
  });
});
