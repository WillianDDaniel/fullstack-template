// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { describe, expect, it, vi } from "vitest";
import Register from "../app/routes/public/register";
import { authService } from "../app/services/authService";
import { render } from "./render";

const input = {
  name: "Test User", email: "user@example.test",
  password: "test-password", confirmPassword: "test-password",
};

function LoginRoute() {
  const { state } = useLocation();
  return <h1>{state?.accountCreated ? "Account created" : "Login route"}</h1>;
}

describe("Register page", () => {
  it("renders the required fields and a link back to login", async () => {
    const view = await render(<MemoryRouter><Register /></MemoryRouter>);

    expect(view.querySelector("h1")?.textContent).toBe("Create account");
    expect(Array.from(view.querySelectorAll("input[required]"), (field) => field.getAttribute("name"))).toEqual(
      ["name", "email", "password", "confirmPassword"],
    );
    expect(view.querySelector('a[href="/login"]')?.textContent).toBe("Back to login");
  });

  it("submits an account and returns to login with the success state", async () => {
    const register = vi.spyOn(authService, "register").mockResolvedValue({ message: "Account created" });
    const view = await render(
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<LoginRoute />} />
        </Routes>
      </MemoryRouter>,
    );

    for (const [name, value] of Object.entries(input)) {
      view.querySelector<HTMLInputElement>(`input[name="${name}"]`)!.value = value;
    }
    await act(async () => view.querySelector("form")!.requestSubmit());

    expect(register).toHaveBeenCalledExactlyOnceWith(input);
    expect(view.querySelector("h1")?.textContent).toBe("Account created");
  });

  it("shows an error for mismatched passwords without calling the API", async () => {
    const register = vi.spyOn(authService, "register").mockResolvedValue({});
    const view = await render(<MemoryRouter><Register /></MemoryRouter>);

    for (const [name, value] of Object.entries({ ...input, confirmPassword: "different-password" })) {
      view.querySelector<HTMLInputElement>(`input[name="${name}"]`)!.value = value;
    }
    await act(async () => view.querySelector("form")!.requestSubmit());

    expect(view.querySelector('[role="alert"]')?.textContent).toBe("Passwords do not match.");
    expect(register).not.toHaveBeenCalled();
  });
});
