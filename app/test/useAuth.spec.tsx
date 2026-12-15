// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { useAuth } from "../app/hooks/useAuth";
import { authService } from "../app/services/authService";
import "../app/i18n";
import { render } from "./render";

let triggerLogout!: () => void;
function LogoutAction() {
  const { logout, isLoggingOut } = useAuth();
  triggerLogout = logout;
  return <button type="button" disabled={isLoggingOut} onClick={logout}>Log out</button>;
}

let triggerLogin!: (input: LoginInput) => void;
function LoginAction() {
  const { login, isLoggingIn } = useAuth();
  triggerLogin = login;
  return (
    <button
      type="button"
      disabled={isLoggingIn}
      onClick={() => login({ email: "user@example.test", password: "password123", rememberMe: false })}
    >
      Log in
    </button>
  );
}

describe("useAuth logout", () => {
  it("disables logout while pending and navigates after success", async () => {
    const notify = vi.spyOn(toast, "success");
    let finishLogout!: (response: ApiMessage) => void;
    const pending = new Promise<ApiMessage>((resolve) => { finishLogout = resolve; });
    const logout = vi.spyOn(authService, "logout").mockReturnValueOnce(pending);
    const view = await render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<LogoutAction />} />
          <Route path="/login" element={<h1>Login route</h1>} />
        </Routes>
      </MemoryRouter>,
    );
    const button = view.querySelector("button")!;

    await act(async () => button.click());
    expect(button.disabled).toBe(true);
    await act(async () => triggerLogout());
    expect(logout).toHaveBeenCalledOnce();

    await act(async () => finishLogout({ key: "loggedout", message: "Logged out" }));
    expect(view.querySelector("h1")?.textContent).toBe("Login route");
    expect(notify).toHaveBeenCalledExactlyOnceWith("Logged out.");
  });

  it("reports a logout failure and enables a retry", async () => {
    const notify = vi.spyOn(toast, "error");
    vi.spyOn(authService, "logout").mockRejectedValueOnce(new Error("Unavailable"));
    const view = await render(<MemoryRouter><LogoutAction /></MemoryRouter>);

    await act(async () => view.querySelector("button")!.click());

    expect(notify).toHaveBeenCalledExactlyOnceWith("An unexpected error occurred.");
    expect(view.querySelector("button")?.disabled).toBe(false);
  });
});

describe("useAuth login", () => {
  it("disables login while pending and navigates to home after success", async () => {
    const notify = vi.spyOn(toast, "success");
    let finishLogin!: (response: any) => void;
    const pending = new Promise<any>((resolve) => { finishLogin = resolve; });
    const loginMock = vi.spyOn(authService, "login").mockReturnValueOnce(pending);
    const view = await render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<LoginAction />} />
          <Route path="/" element={<h1>Home route</h1>} />
        </Routes>
      </MemoryRouter>,
    );
    const button = view.querySelector("button")!;

    await act(async () => button.click());
    expect(button.disabled).toBe(true);
    await act(async () => triggerLogin({ email: "user@example.test", password: "password123", rememberMe: false }));
    expect(loginMock).toHaveBeenCalledOnce();

    await act(async () => finishLogin({
      key: "loggedin",
      message: "Logged in",
      user: { id: "u1", name: "User", email: "user@example.test", role: "REGULAR", isActive: true, createdAt: new Date() },
    }));
    expect(view.querySelector("h1")?.textContent).toBe("Home route");
    expect(notify).toHaveBeenCalled();
  });

  it("handles login failure via handleApiError and enables retry", async () => {
    const notify = vi.spyOn(toast, "error");
    vi.spyOn(authService, "login").mockRejectedValueOnce(new Error("Login failed"));
    const view = await render(<MemoryRouter><LoginAction /></MemoryRouter>);

    await act(async () => view.querySelector("button")!.click());

    expect(notify).toHaveBeenCalled();
    expect(view.querySelector("button")?.disabled).toBe(false);
  });

  it("handles response with missing user and reports error", async () => {
    const notify = vi.spyOn(toast, "error");
    vi.spyOn(authService, "login").mockResolvedValueOnce({
      key: "loggedin",
      message: "Logged in",
      user: null as any,
    });
    const view = await render(<MemoryRouter><LoginAction /></MemoryRouter>);

    await act(async () => view.querySelector("button")!.click());

    expect(notify).toHaveBeenCalled();
    expect(view.querySelector("button")?.disabled).toBe(false);
  });
});
