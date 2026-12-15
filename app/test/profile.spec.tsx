// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { Notifications } from "../app/components/Notifications";
import { ApiError } from "../app/errors/apiError";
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
    const update = vi.spyOn(userService, "updateProfile").mockResolvedValue({
      key: "profileupdated", message: "Profile updated", user: profile,
    });
    const view = await render(
      <MemoryRouter>
        <AuthProvider><Profile /><CurrentProfile /></AuthProvider>
        <Notifications />
      </MemoryRouter>,
    );

    const form = view.querySelector<HTMLFormElement>('form[aria-label="Profile details"]')!;
    expect(form.querySelector<HTMLInputElement>('input[name="name"]')?.value).toBe(user.name);
    form.querySelector<HTMLInputElement>('input[name="name"]')!.value = profile.name;
    form.querySelector<HTMLInputElement>('input[name="avatarUrl"]')!.value = profile.avatarUrl;
    await act(async () => form.requestSubmit());

    expect(update).toHaveBeenCalledExactlyOnceWith(profile);
    expect(view.querySelector('[data-testid="current-name"]')?.textContent).toBe(profile.name);
    await act(async () => vi.waitFor(() => {
      expect(view.querySelector('[data-sonner-toast][data-type="success"]')?.textContent).toBe("Profile updated.");
    }));
  });

  it("reports an incorrect password and returns to login after a successful change", async () => {
    vi.spyOn(authService, "me").mockResolvedValue({ ...user, role: "MASTER_ADMIN" });
    const change = vi.spyOn(authService, "changePassword")
      .mockRejectedValueOnce(new ApiError("incorrectcurrentpassword", 403, "Current password is incorrect"))
      .mockResolvedValueOnce({ key: "passwordupdated", message: "Password changed" });
    const view = await render(
      <MemoryRouter initialEntries={["/profile"]}>
        <AuthProvider>
          <Routes>
            <Route path="/profile" element={<Profile />} />
            <Route path="/login" element={<h1>Login route</h1>} />
          </Routes>
        </AuthProvider>
        <Notifications />
      </MemoryRouter>,
    );

    const form = view.querySelector<HTMLFormElement>('form[aria-label="Change password"]')!;
    form.querySelector<HTMLInputElement>('input[name="currentPassword"]')!.value = "wrong-password";
    form.querySelector<HTMLInputElement>('input[name="newPassword"]')!.value = "new-test-password";
    await act(async () => form.requestSubmit());

    await act(async () => vi.waitFor(() => {
      expect(view.querySelector('[data-sonner-toast][data-type="error"]')?.textContent).toBe("Current password is incorrect.");
    }));

    form.querySelector<HTMLInputElement>('input[name="currentPassword"]')!.value = "current-test-password";
    await act(async () => form.requestSubmit());

    expect(change).toHaveBeenLastCalledWith({ currentPassword: "current-test-password", newPassword: "new-test-password" });
    expect(view.querySelector("h1")?.textContent).toBe("Login route");
    await act(async () => vi.waitFor(() => {
      expect(view.querySelector('[data-sonner-toast][data-type="success"]')?.textContent).toBe("Password changed.");
    }));
  });

  it("converts whitespace avatarUrl to null", async () => {
    vi.spyOn(authService, "me").mockResolvedValue(user);
    const update = vi.spyOn(userService, "updateProfile").mockResolvedValue({
      key: "profileupdated", message: "Profile updated", user: { name: user.name, avatarUrl: null },
    });

    const view = await render(
      <MemoryRouter>
        <AuthProvider><Profile /></AuthProvider>
      </MemoryRouter>,
    );

    const profileForm = view.querySelector<HTMLFormElement>('form[aria-label="Profile details"]')!;
    profileForm.querySelector<HTMLInputElement>('input[name="avatarUrl"]')!.value = "   ";
    await act(async () => profileForm.requestSubmit());
    expect(update).toHaveBeenCalledWith({ name: user.name, avatarUrl: null });
  });

  it("handles missing form fields with fallback defaults", async () => {
    vi.spyOn(authService, "me").mockResolvedValue(user);
    const update = vi.spyOn(userService, "updateProfile").mockResolvedValue({
      key: "profileupdated", message: "Profile updated", user: { name: "", avatarUrl: null },
    });
    const change = vi.spyOn(authService, "changePassword").mockResolvedValue({
      key: "passwordupdated", message: "Password changed",
    });

    const view = await render(
      <MemoryRouter>
        <AuthProvider><Profile /></AuthProvider>
      </MemoryRouter>,
    );

    const profileForm = view.querySelector<HTMLFormElement>('form[aria-label="Profile details"]')!;
    profileForm.innerHTML = "";
    await act(async () => {
      profileForm.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(update).toHaveBeenCalledWith({ name: "", avatarUrl: null });

    const passwordForm = view.querySelector<HTMLFormElement>('form[aria-label="Change password"]')!;
    passwordForm.innerHTML = "";
    await act(async () => {
      passwordForm.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(change).toHaveBeenCalledWith({ currentPassword: "", newPassword: "" });
  });

  it("renders null when user is not present", async () => {
    vi.spyOn(authService, "me").mockResolvedValue(null);
    const view = await render(
      <MemoryRouter>
        <AuthProvider><Profile /></AuthProvider>
      </MemoryRouter>,
    );
    expect(view.querySelector("h1")).toBeNull();
  });

  it("disables submit buttons while pending", async () => {
    vi.spyOn(authService, "me").mockResolvedValue(user);
    let resolveUpdate: (val: any) => void;
    const updatePromise = new Promise((resolve) => { resolveUpdate = resolve; });
    vi.spyOn(userService, "updateProfile").mockReturnValue(updatePromise as any);

    const view = await render(
      <MemoryRouter>
        <AuthProvider><Profile /></AuthProvider>
      </MemoryRouter>,
    );

    const profileForm = view.querySelector<HTMLFormElement>('form[aria-label="Profile details"]')!;
    const buttons = view.querySelectorAll<HTMLButtonElement>('button[type="submit"]');
    expect(buttons[0].disabled).toBe(false);
    expect(buttons[1].disabled).toBe(false);

    await act(async () => {
      profileForm.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

    expect(buttons[0].disabled).toBe(true);
    expect(buttons[1].disabled).toBe(true);

    await act(async () => {
      resolveUpdate!({ key: "profileupdated", message: "Profile updated", user });
      await updatePromise;
    });

    expect(buttons[0].disabled).toBe(false);
    expect(buttons[1].disabled).toBe(false);
  });
});
