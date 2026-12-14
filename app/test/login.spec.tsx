// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import Login from "../app/routes/public/login";
import { authService } from "../app/services/authService";
import { render } from "./render";

describe("Login page", () => {
  it("shows the credentials, registration link, and an unchecked remember-me checkbox", async () => {
    const view = await render(<MemoryRouter><Login /></MemoryRouter>);

    expect(view.querySelector("h1")?.textContent).toBe("Log in");
    expect(view.querySelector<HTMLInputElement>('input[name="email"]')?.type).toBe("email");
    expect(view.querySelector<HTMLInputElement>('input[name="password"]')?.type).toBe("password");
    expect(view.querySelector<HTMLInputElement>('input[name="rememberMe"]')?.checked).toBe(false);
    expect(view.querySelector('a[href="/register"]')?.textContent).toBe("Create account");
  });

  it("submits the form with remember-me selected and navigates after successful login", async () => {
    const login = vi.spyOn(authService, "login").mockResolvedValue({
      user: { id: "test-user", name: "Test User", email: "user@example.test" },
    });
    const view = await render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<h1>Home route</h1>} />
        </Routes>
      </MemoryRouter>,
    );
    const email = view.querySelector<HTMLInputElement>('[name="email"]')!;
    const password = view.querySelector<HTMLInputElement>('[name="password"]')!;
    const rememberMe = view.querySelector<HTMLInputElement>('[name="rememberMe"]')!;
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

    await act(async () => {
      setValue.call(email, "user@example.test");
      email.dispatchEvent(new Event("input", { bubbles: true }));
      setValue.call(password, "test-password");
      password.dispatchEvent(new Event("input", { bubbles: true }));
      rememberMe.click();
    });
    await act(async () => view.querySelector("form")!.requestSubmit());

    expect(login).toHaveBeenCalledExactlyOnceWith("user@example.test", "test-password", true);
    expect(view.querySelector("h1")?.textContent).toBe("Home route");
  });

  it("renders the message returned by the API on a failed login", async () => {
    vi.spyOn(authService, "login").mockRejectedValue(new Error("Login failed", {
      cause: Response.json({ key: "invalidcredentials", message: "Invalid credentials" }, { status: 401 }),
    }));
    const view = await render(<MemoryRouter><Login /></MemoryRouter>);

    await act(async () => {
      view.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

    expect(view.querySelector('[role="alert"]')?.textContent).toBe("Invalid credentials");
  });
});
