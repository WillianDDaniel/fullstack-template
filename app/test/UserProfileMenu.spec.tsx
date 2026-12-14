// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { UserProfileMenu } from "../app/components/UserProfileMenu";
import { authService } from "../app/services/authService";
import "../app/i18n";
import { render } from "./render";

const user: User = {
  id: "test-user", name: "Test User", email: "user@example.test",
  role: "REGULAR", isActive: true, createdAt: new Date("2026-01-01"),
};

describe("UserProfileMenu", () => {
  it("shows initials in both states and account details when expanded", async () => {
    const collapsed = await render(<MemoryRouter><UserProfileMenu user={user} expanded={false} /></MemoryRouter>);
    expect(collapsed.textContent).toBe("TU");
    expect(collapsed.querySelector("button")?.getAttribute("aria-label")).toBe("Profile options for Test User");

    const expanded = await render(<MemoryRouter><UserProfileMenu user={user} expanded /></MemoryRouter>);
    expect(expanded.textContent).toContain(user.name);
    expect(expanded.textContent).toContain(user.email);
  });

  it("opens on click and closes on a second click, Escape, or an outside pointer event", async () => {
    const view = await render(<MemoryRouter><UserProfileMenu user={user} expanded /></MemoryRouter>);
    const trigger = view.querySelector("button")!;

    await act(async () => {
      trigger.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    await act(async () => trigger.click());
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement?.textContent).toBe("Log out");

    await act(async () => trigger.click());
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    await act(async () => trigger.click());
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);

    await act(async () => trigger.click());
    await act(async () => {
      document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("calls logout from the profile menu and returns to the login route", async () => {
    const logout = vi.spyOn(authService, "logout").mockResolvedValue(undefined);
    const view = await render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<UserProfileMenu user={user} expanded />} />
          <Route path="/login" element={<h1>Login route</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    await act(async () => view.querySelector("button")!.click());
    await act(async () => view.querySelectorAll("button")[1].click());

    expect(logout).toHaveBeenCalledOnce();
    expect(view.querySelector("h1")?.textContent).toBe("Login route");
  });
});
