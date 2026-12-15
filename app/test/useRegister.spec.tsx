// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { useRegister } from "../app/hooks/useRegister";
import { authService } from "../app/services/authService";
import "../app/i18n";
import { render } from "./render";

let triggerRegister!: (input: RegisterInput) => void;

function RegisterAction() {
  const { register, isRegistering } = useRegister();
  triggerRegister = register;
  return (
    <button
      type="button"
      disabled={isRegistering}
      onClick={() => register({
        name: "Test User",
        email: "user@example.test",
        password: "password123",
        confirmPassword: "password123",
      })}
    >
      Register
    </button>
  );
}

describe("useRegister", () => {
  it("disables registration while pending, ignores concurrent calls, and navigates after success", async () => {
    const notify = vi.spyOn(toast, "success");
    let finishRegister!: (response: ApiMessage) => void;
    const pending = new Promise<ApiMessage>((resolve) => { finishRegister = resolve; });
    const registerMock = vi.spyOn(authService, "register").mockReturnValueOnce(pending);

    const view = await render(
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<RegisterAction />} />
          <Route path="/login" element={<h1>Login route</h1>} />
        </Routes>
      </MemoryRouter>,
    );
    const button = view.querySelector("button")!;

    await act(async () => button.click());
    expect(button.disabled).toBe(true);
    await act(async () => triggerRegister({
      name: "Test User",
      email: "user@example.test",
      password: "password123",
      confirmPassword: "password123",
    }));
    expect(registerMock).toHaveBeenCalledOnce();

    await act(async () => finishRegister({ key: "usercreated", message: "Account created" }));
    expect(view.querySelector("h1")?.textContent).toBe("Login route");
    expect(notify).toHaveBeenCalled();
  });

  it("handles registration failure via handleApiError and enables retry", async () => {
    const notify = vi.spyOn(toast, "error");
    vi.spyOn(authService, "register").mockRejectedValueOnce(new Error("Email taken"));
    const view = await render(<MemoryRouter><RegisterAction /></MemoryRouter>);

    await act(async () => view.querySelector("button")!.click());

    expect(notify).toHaveBeenCalled();
    expect(view.querySelector("button")?.disabled).toBe(false);
  });
});
