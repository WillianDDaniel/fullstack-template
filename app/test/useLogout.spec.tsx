// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { useLogout } from "../app/hooks/useLogout";
import { authService } from "../app/services/authService";
import { render } from "./render";

function LogoutAction() {
  const { logout, isLoggingOut, hasLogoutError } = useLogout();

  return (
    <>
      <button type="button" disabled={isLoggingOut} onClick={logout}>Log out</button>
      {hasLogoutError && <p role="alert">Logout failed</p>}
    </>
  );
}

describe("useLogout", () => {
  it("disables logout while pending and navigates after success", async () => {
    let finishLogout!: () => void;
    const pending = new Promise<void>((resolve) => { finishLogout = resolve; });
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

    await act(async () => finishLogout());
    expect(view.querySelector("h1")?.textContent).toBe("Login route");
  });

  it("reports a logout failure and enables a retry", async () => {
    vi.spyOn(authService, "logout").mockRejectedValueOnce(new Error("Unavailable"));
    const view = await render(<MemoryRouter><LogoutAction /></MemoryRouter>);

    await act(async () => view.querySelector("button")!.click());

    expect(view.querySelector('[role="alert"]')?.textContent).toBe("Logout failed");
    expect(view.querySelector("button")?.disabled).toBe(false);
  });
});
