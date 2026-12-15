// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { Notifications } from "../app/components/Notifications";
import Register from "../app/routes/public/register";
import { authService } from "../app/services/authService";
import { render } from "./render";

const input = {
  name: "Test User", email: "user@example.test",
  password: "test-password", confirmPassword: "test-password",
};

describe("Register page", () => {
  it("renders the required fields and a link back to login", async () => {
    const view = await render(<MemoryRouter><Register /></MemoryRouter>);

    expect(view.querySelector("h1")?.textContent).toBe("Create account");
    expect(Array.from(view.querySelectorAll("input[required]"), (field) => field.getAttribute("name"))).toEqual(
      ["name", "email", "password", "confirmPassword"],
    );
    expect(view.querySelector('a[href="/login"]')?.textContent).toBe("Back to login");
  });

  it("submits an account and shows a success toast after returning to login", async () => {
    const register = vi.spyOn(authService, "register").mockResolvedValue({ key: "accountcreated", message: "Account created" });
    const view = await render(
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<h1>Login route</h1>} />
        </Routes>
        <Notifications />
      </MemoryRouter>,
    );

    for (const [name, value] of Object.entries(input)) {
      view.querySelector<HTMLInputElement>(`input[name="${name}"]`)!.value = value;
    }
    await act(async () => view.querySelector("form")!.requestSubmit());

    expect(register).toHaveBeenCalledExactlyOnceWith(input);
    expect(view.querySelector("h1")?.textContent).toBe("Login route");
    await act(async () => vi.waitFor(() => {
      expect(view.querySelector('[data-sonner-toast][data-type="success"]')?.textContent).toBe("Account created.");
    }));
  });

  it("shows an error for mismatched passwords without calling the API", async () => {
    const register = vi.spyOn(authService, "register");
    const view = await render(<MemoryRouter><Register /></MemoryRouter>);

    for (const [name, value] of Object.entries({ ...input, confirmPassword: "different-password" })) {
      view.querySelector<HTMLInputElement>(`input[name="${name}"]`)!.value = value;
    }
    await act(async () => view.querySelector("form")!.requestSubmit());

    expect(view.querySelector('[role="alert"]')?.textContent).toBe("Passwords do not match.");
    expect(register).not.toHaveBeenCalled();
  });
});
