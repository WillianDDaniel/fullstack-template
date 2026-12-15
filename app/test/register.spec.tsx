// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { Notifications } from "../app/components/Notifications";
import Register, { meta } from "../app/routes/public/register";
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

    const passwordInput = view.querySelector<HTMLInputElement>('input[name="password"]')!;
    const confirmInput = view.querySelector<HTMLInputElement>('input[name="confirmPassword"]')!;
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    await act(async () => {
      setValue.call(passwordInput, "new-pass");
      passwordInput.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(view.querySelector('[role="alert"]')).toBeNull();

    await act(async () => view.querySelector("form")!.requestSubmit());
    expect(view.querySelector('[role="alert"]')).not.toBeNull();

    await act(async () => {
      setValue.call(confirmInput, "new-pass2");
      confirmInput.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(view.querySelector('[role="alert"]')).toBeNull();
  });

  it("exports route meta", () => {
    const tags = meta();
    expect(tags).toEqual([
      { title: "Create account" },
      { name: "description", content: "Create your account." },
    ]);
  });

  it("displays loading state while registration is in progress", async () => {
    let resolveRegister: (val: any) => void;
    const registerPromise = new Promise((resolve) => { resolveRegister = resolve; });
    vi.spyOn(authService, "register").mockReturnValue(registerPromise as any);

    const view = await render(<MemoryRouter><Register /></MemoryRouter>);
    const submitBtn = view.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(submitBtn.textContent).toBe("Create account");

    for (const [name, value] of Object.entries(input)) {
      view.querySelector<HTMLInputElement>(`input[name="${name}"]`)!.value = value;
    }
    await act(async () => {
      view.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

    expect(submitBtn.disabled).toBe(true);
    expect(submitBtn.textContent).toBe("Creating account…");

    await act(async () => {
      resolveRegister!({ key: "accountcreated", message: "Account created" });
      await registerPromise;
    });
  });

  it("handles empty form data with fallback defaults", async () => {
    const register = vi.spyOn(authService, "register").mockResolvedValue({ key: "accountcreated", message: "Account created" });
    const view = await render(<MemoryRouter><Register /></MemoryRouter>);
    const form = view.querySelector("form")!;
    form.innerHTML = "";
    await act(async () => {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(register).toHaveBeenCalledWith({
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    });
  });
});
