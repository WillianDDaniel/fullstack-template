// @vitest-environment jsdom

import { act } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { Notifications } from "../app/components/Notifications";
import Users from "../app/routes/admin/users";
import "../app/i18n";
import { render } from "./render";

const users = [{ id: "regular-user", name: "Test User", email: "user@example.test", role: "REGULAR" }];
const data = { users, pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 } };

function createUsersRouter(initialEntry = "/admin/users") {
  return createMemoryRouter([
    { path: "/admin/users", Component: Users },
    { path: "/login", element: <h1>Login route</h1> },
    { path: "/", element: <h1>Home route</h1> },
  ], { initialEntries: [initialEntry] });
}

describe("Users page", () => {
  beforeAll(() => {
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
      configurable: true,
      value(this: HTMLDialogElement) { this.open = true; },
    });
    Object.defineProperty(HTMLDialogElement.prototype, "close", {
      configurable: true,
      value(this: HTMLDialogElement) { this.open = false; },
    });
  });
  it("requests the active filters and shows the users and their roles", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(data));
    vi.stubGlobal("fetch", fetchMock);
    const router = createUsersRouter("/admin/users?q=Test&role=REGULAR");
    const view = await render(<RouterProvider router={router} />);

    expect(fetchMock).toHaveBeenCalledWith("/api/users?q=Test&role=REGULAR", {
      method: "GET", credentials: "include", signal: expect.any(AbortSignal),
    });
    expect(view.querySelector("h1")?.textContent).toBe("Users");
    expect(Array.from(view.querySelectorAll("td"), (cell) => cell.textContent)).toEqual([
      "Test User", "user@example.test", "Regular", "",
    ]);
    expect(view.querySelector<HTMLInputElement>('input[type="search"]')?.value).toBe("Test");
    expect(view.querySelector("select")?.value).toBe("REGULAR");
    expect(view.querySelector('[aria-live="polite"]')?.textContent).toBe("Page 1 of 1 · 1 user");
  });

  it("exposes actions only for regular user rows", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      ...data,
      users: [...users, { id: "admin-user", name: "Admin User", email: "admin@example.test", role: "MASTER_ADMIN" }],
    })));
    const router = createUsersRouter();
    const view = await render(<RouterProvider router={router} />);

    const [regularRow, adminRow] = view.querySelectorAll("tbody tr");
    const buttons = regularRow.querySelectorAll("button");
    expect(Array.from(buttons, (button) => button.getAttribute("aria-label"))).toEqual([
      "View Test User", "Edit Test User", "Delete Test User",
    ]);
    expect(adminRow.querySelector("button")).toBeNull();

    await act(async () => buttons[0].click());
    await act(async () => buttons[1].click());
    await act(async () => buttons[2].click());
  });

  it("keeps filters when moving pages", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ ...data, pagination: { ...data.pagination, total: 21, totalPages: 2 } }))
      .mockResolvedValueOnce(Response.json({ ...data, pagination: { ...data.pagination, page: 2, total: 21, totalPages: 2 } }));
    vi.stubGlobal("fetch", fetchMock);
    const router = createUsersRouter("/admin/users?q=Test&role=REGULAR");
    const view = await render(<RouterProvider router={router} />);

    expect(view.querySelector('nav [aria-disabled="true"]')?.textContent).toContain("Previous");
    const next = view.querySelector<HTMLAnchorElement>('a[aria-label="Page 2"]')!;
    await act(async () => next.click());

    expect(fetchMock).toHaveBeenNthCalledWith(
      2, "/api/users?q=Test&role=REGULAR&page=2", expect.objectContaining({ credentials: "include" }),
    );
    expect(view.querySelector('[aria-current="page"]')?.textContent).toBe("2");
    expect(view.querySelector('nav [aria-disabled="true"]')?.textContent).toContain("Next");

  });

  it("applies a role change immediately and resets to the first page", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ ...data, pagination: { ...data.pagination, page: 2, total: 21, totalPages: 2 } }))
      .mockResolvedValueOnce(Response.json(data));
    vi.stubGlobal("fetch", fetchMock);
    const router = createUsersRouter("/admin/users?q=Test&role=REGULAR&page=2");
    const view = await render(<RouterProvider router={router} />);
    const select = view.querySelector("select")!;

    await act(async () => {
      select.value = "MASTER_ADMIN";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      2, "/api/users?q=Test&role=MASTER_ADMIN", expect.objectContaining({ credentials: "include" }),
    );
    expect(router.state.location.search).not.toContain("page=");
    expect(view.textContent).not.toContain("Apply filters");
  });

  it("debounces search input and retains the selected role", async () => {
    vi.useFakeTimers();
    try {
      const fetchMock = vi.fn()
        .mockResolvedValueOnce(Response.json(data))
        .mockResolvedValueOnce(Response.json(data));
      vi.stubGlobal("fetch", fetchMock);
      const router = createUsersRouter("/admin/users?role=REGULAR&page=2");
      const view = await render(<RouterProvider router={router} />);
      const input = view.querySelector<HTMLInputElement>('input[type="search"]')!;
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

      await act(async () => {
        setValue.call(input, "Al");
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await act(async () => vi.advanceTimersByTimeAsync(800));
      expect(fetchMock).toHaveBeenCalledTimes(1);

      await act(async () => {
        setValue.call(input, "Alex");
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await act(async () => vi.advanceTimersByTimeAsync(1199));
      expect(fetchMock).toHaveBeenCalledTimes(1);

      await act(async () => vi.advanceTimersByTimeAsync(1));
      expect(fetchMock).toHaveBeenNthCalledWith(
        2, "/api/users?q=Alex&role=REGULAR", expect.objectContaining({ credentials: "include" }),
      );
      expect(input.value).toBe("Alex");
      expect(router.state.location.search).not.toContain("page=");
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows an empty message for a search without results", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      users: [], pagination: { page: 1, pageSize: 20, total: 0, totalPages: 1 },
    })));
    const router = createUsersRouter("/admin/users?q=missing");
    const view = await render(<RouterProvider router={router} />);

    expect(view.querySelector("tbody")?.textContent).toBe("No users found.");
    expect(view.querySelector('nav[aria-label="Users pagination"]')).toBeNull();
  });

  it("ignores a response for a search that has already been replaced", async () => {
    let resolvePrevious!: (response: Response) => void;
    const previous = new Promise<Response>((resolve) => { resolvePrevious = resolve; });
    const fetchMock = vi.fn()
      .mockReturnValueOnce(previous)
      .mockResolvedValueOnce(Response.json(data));
    vi.stubGlobal("fetch", fetchMock);
    const router = createUsersRouter("/admin/users?q=Previous");
    const view = await render(<RouterProvider router={router} />);

    expect(view.querySelector("tbody")?.textContent).toBe("Loading users…");
    await act(async () => router.navigate("/admin/users?q=Test"));
    await act(async () => {
      resolvePrevious(Response.json({ ...data, users: [{ ...users[0], name: "Previous user" }] }));
    });

    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
    expect(view.querySelector("tbody")?.textContent).toContain("Test User");
    expect(view.querySelector("tbody")?.textContent).not.toContain("Previous user");
  });

  it.each([
    { status: 401, destination: "/login", title: "Login route" },
    { status: 403, destination: "/", title: "Home route" },
  ])("redirects to $destination on status $status", async ({ status, destination, title }) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status })));
    const router = createUsersRouter();
    const view = await render(<RouterProvider router={router} />);

    expect(router.state.location.pathname).toBe(destination);
    expect(view.querySelector("h1")?.textContent).toBe(title);
  });

  it("displays an error when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
    const router = createUsersRouter();
    const view = await render(<RouterProvider router={router} />);

    expect(view.querySelector('[role="alert"]')?.textContent).toBe("An unexpected error occurred.");
  });

  it("shows a create error inside the dialog and confirmation after a successful retry", async () => {
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
      configurable: true,
      value(this: HTMLDialogElement) { this.open = true; },
    });
    try {
      vi.stubGlobal("fetch", vi.fn()
        .mockResolvedValueOnce(Response.json(data))
        .mockResolvedValueOnce(Response.json({ key: "emailalreadyinuse", message: "Email already in use" }, { status: 409 }))
        .mockResolvedValueOnce(Response.json({ key: "usercreated", message: "User created" }, { status: 201 }))
        .mockResolvedValueOnce(Response.json(data)));
      const view = await render(<><RouterProvider router={createUsersRouter()} /><Notifications /></>);
      await act(async () => view.querySelector<HTMLButtonElement>("header button")!.click());

      const dialog = view.querySelector("dialog")!;
      const form = dialog.querySelector("form")!;
      form.querySelector<HTMLInputElement>('input[name="name"]')!.value = "New User";
      form.querySelector<HTMLInputElement>('input[name="email"]')!.value = "new@example.test";
      form.querySelector<HTMLInputElement>('input[name="password"]')!.value = "test-password";
      await act(async () => form.requestSubmit());
      await act(async () => vi.waitFor(() => {
        expect(dialog.querySelector('[data-sonner-toast][data-type="error"]')?.textContent).toBe("Email already in use.");
      }));

      await act(async () => form.requestSubmit());
      expect(view.querySelector("dialog")).toBeNull();
      await act(async () => vi.waitFor(() => {
        expect(view.querySelector('[data-sonner-toast][data-type="success"]')?.textContent).toBe("User created.");
      }));
    } finally {
      Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    }
  });
});
