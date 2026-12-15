// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { useAuth } from "../app/hooks/useAuth";
import { authService } from "../app/services/authService";
import "../app/i18n";
import { render } from "./render";

function LogoutAction() {
  const { logout, isLoggingOut } = useAuth();
  return <button type="button" disabled={isLoggingOut} onClick={logout}>Log out</button>;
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
    await act(async () => button.click());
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
