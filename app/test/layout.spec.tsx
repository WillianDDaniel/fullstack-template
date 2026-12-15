// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Layout from "../app/layout";
import { authService } from "../app/services/authService";
import "../app/i18n";
import { render } from "./render";

const user: User = {
  id: "test-user", name: "Test User", email: "user@example.test",
  role: "REGULAR", isActive: true, createdAt: new Date("2026-01-01"),
};

describe("Sidebar layout", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders the sidebar expanded by default without a temporary regular menu", async () => {
    vi.spyOn(authService, "me").mockReturnValue(new Promise(() => {}));
    const view = await render(<MemoryRouter><Layout /></MemoryRouter>);

    expect(view.querySelector('aside header button')?.getAttribute("aria-expanded")).toBe("true");
    expect(view.querySelector("aside nav")).toBeNull();
    expect(view.querySelector("main")?.getAttribute("aria-busy")).toBe("true");
  });

  it("starts collapsed when stored and saves both toggle states", async () => {
    vi.spyOn(authService, "me").mockResolvedValue(user);
    localStorage.setItem("sidebar-expanded", "false");

    const view = await render(<MemoryRouter><Layout /></MemoryRouter>);
    const toggle = view.querySelector<HTMLButtonElement>("aside header button")!;

    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(view.querySelector('aside nav a[href="/"]')).not.toBeNull();

    await act(async () => toggle.click());
    expect(localStorage.getItem("sidebar-expanded")).toBe("true");

    await act(async () => toggle.click());
    expect(localStorage.getItem("sidebar-expanded")).toBe("false");
  });

  it("redirects unauthenticated visitors to login", async () => {
    vi.spyOn(authService, "me").mockResolvedValue(null);
    const view = await render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<Layout />} />
          <Route path="/login" element={<h1>Login route</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(view.querySelector("h1")?.textContent).toBe("Login route");
  });

  it("opens the users page and admin navigation for the master admin", async () => {
    vi.spyOn(authService, "me").mockResolvedValue({ ...user, role: "MASTER_ADMIN" });
    const view = await render(
      <MemoryRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<h1>Home route</h1>} />
            <Route path="/admin/users" element={<h1>Users route</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(view.querySelector("h1")?.textContent).toBe("Users route");
    expect(view.querySelector('aside nav a[href="/admin/users"]')).not.toBeNull();
    expect(view.querySelector('aside nav a[href="/"]')).toBeNull();
  });

  it("defaults to expanded when localStorage.getItem throws, and ignores localStorage.setItem failure", async () => {
    vi.spyOn(authService, "me").mockResolvedValue(user);
    const getItemSpy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    const view = await render(<MemoryRouter><Layout /></MemoryRouter>);
    const toggle = view.querySelector<HTMLButtonElement>("aside header button")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("true");

    await act(async () => toggle.click());
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    getItemSpy.mockRestore();
    setItemSpy.mockRestore();
  });
});
