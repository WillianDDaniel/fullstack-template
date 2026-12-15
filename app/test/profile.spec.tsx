// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "../app/contexts/authContext";
import Profile from "../app/routes/private/profile";
import { authService } from "../app/services/authService";
import { userService } from "../app/services/userService";
import "../app/i18n";
import { render } from "./render";

const user: User = {
  id: "test-user", name: "Test User", email: "user@example.test", role: "REGULAR",
  isActive: true, createdAt: new Date("2026-01-01"), avatarUrl: null,
};

function CurrentProfile() {
  const { user } = useAuth();
  return <span data-testid="current-name">{user?.name}</span>;
}

describe("Profile page", () => {
  it("saves the name and photo URL and updates the session profile", async () => {
    const profile = { name: "Updated User", avatarUrl: "https://example.test/photo.png" };
    vi.spyOn(authService, "me").mockResolvedValue(user);
    const update = vi.spyOn(userService, "updateProfile").mockResolvedValue(profile);
    const view = await render(<MemoryRouter><AuthProvider><Profile /><CurrentProfile /></AuthProvider></MemoryRouter>);

    const form = view.querySelector<HTMLFormElement>('form[aria-label="Profile details"]')!;
    expect(form.querySelector<HTMLInputElement>('input[name="name"]')?.value).toBe(user.name);
    form.querySelector<HTMLInputElement>('input[name="name"]')!.value = profile.name;
    form.querySelector<HTMLInputElement>('input[name="avatarUrl"]')!.value = profile.avatarUrl;
    await act(async () => form.requestSubmit());

    expect(update).toHaveBeenCalledExactlyOnceWith(profile);
    expect(view.querySelector('[data-testid="current-name"]')?.textContent).toBe(profile.name);
    expect(view.querySelector('[role="status"]')?.textContent).toBe("Profile updated.");
  });

  it("reports an incorrect password and returns to login after a successful change", async () => {
    vi.spyOn(authService, "me").mockResolvedValue({ ...user, role: "MASTER_ADMIN" });
    const change = vi.spyOn(authService, "changePassword")
      .mockRejectedValueOnce(new Error("Incorrect password", { cause: new Response(null, { status: 403 }) }))
      .mockResolvedValueOnce(undefined);
    const view = await render(
      <MemoryRouter initialEntries={["/profile"]}>
        <AuthProvider>
          <Routes>
            <Route path="/profile" element={<Profile />} />
            <Route path="/login" element={<h1>Login route</h1>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    const form = view.querySelector<HTMLFormElement>('form[aria-label="Change password"]')!;
    form.querySelector<HTMLInputElement>('input[name="currentPassword"]')!.value = "wrong-password";
    form.querySelector<HTMLInputElement>('input[name="newPassword"]')!.value = "new-test-password";
    await act(async () => form.requestSubmit());

    expect(view.querySelector('[role="alert"]')?.textContent).toBe("Current password is incorrect.");

    form.querySelector<HTMLInputElement>('input[name="currentPassword"]')!.value = "current-test-password";
    await act(async () => form.requestSubmit());

    expect(change).toHaveBeenLastCalledWith({ currentPassword: "current-test-password", newPassword: "new-test-password" });
    expect(view.querySelector("h1")?.textContent).toBe("Login route");
  });
});
