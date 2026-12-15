// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { AuthProvider, useAuth } from "../app/contexts/authContext";
import { useProfile } from "../app/hooks/useProfile";
import { authService } from "../app/services/authService";
import { userService } from "../app/services/userService";
import "../app/i18n";
import { render } from "./render";

const dummyUser: User = {
  id: "test-user",
  name: "Test User",
  email: "user@example.test",
  role: "REGULAR",
  isActive: true,
  createdAt: new Date("2026-01-01"),
};

let profileActions!: ReturnType<typeof useProfile>;

function ProfileConsumer() {
  profileActions = useProfile();
  return (
    <div>
      <span data-testid="pending">{String(profileActions.pending)}</span>
      <span data-testid="username">{profileActions.user?.name ?? "no-user"}</span>
    </div>
  );
}

describe("useProfile", () => {
  it("does nothing when saveProfile is called without a logged-in user", async () => {
    vi.spyOn(authService, "me").mockResolvedValue(null);
    const updateProfile = vi.spyOn(userService, "updateProfile");

    await render(
      <MemoryRouter>
        <AuthProvider>
          <ProfileConsumer />
        </AuthProvider>
      </MemoryRouter>,
    );

    await act(async () => {
      await profileActions.saveProfile({ name: "New Name" });
    });

    expect(updateProfile).not.toHaveBeenCalled();
  });

  it("handles saveProfile success, error, and concurrent pending guard", async () => {
    vi.spyOn(authService, "me").mockResolvedValue(dummyUser);
    const notifySuccess = vi.spyOn(toast, "success");
    const notifyError = vi.spyOn(toast, "error");

    let resolveUpdate!: (val: any) => void;
    const pendingUpdate = new Promise((res) => { resolveUpdate = res; });
    const updateMock = vi.spyOn(userService, "updateProfile").mockReturnValueOnce(pendingUpdate as any);

    const view = await render(
      <MemoryRouter>
        <AuthProvider>
          <ProfileConsumer />
        </AuthProvider>
      </MemoryRouter>,
    );

    // Call saveProfile while idle
    let savePromise: Promise<void>;
    act(() => {
      savePromise = profileActions.saveProfile({ name: "Updated Name" });
    });

    expect(view.querySelector('[data-testid="pending"]')?.textContent).toBe("profile");

    // Try calling saveProfile again while pending
    await act(async () => {
      await profileActions.saveProfile({ name: "Ignored Name" });
    });
    expect(updateMock).toHaveBeenCalledOnce();

    // Resolve update
    await act(async () => {
      resolveUpdate({
        key: "profileupdated",
        message: "Profile updated",
        user: { name: "Updated Name" },
      });
      await savePromise;
    });

    expect(notifySuccess).toHaveBeenCalled();
    expect(view.querySelector('[data-testid="pending"]')?.textContent).toBe("null");

    // Test error branch
    vi.spyOn(userService, "updateProfile").mockRejectedValueOnce(new Error("Update failed"));
    await act(async () => {
      await profileActions.saveProfile({ name: "Failed Name" });
    });
    expect(notifyError).toHaveBeenCalled();
    expect(view.querySelector('[data-testid="pending"]')?.textContent).toBe("null");
  });

  it("handles changePassword success, error, and pending guard", async () => {
    vi.spyOn(authService, "me").mockResolvedValue(dummyUser);
    const notifySuccess = vi.spyOn(toast, "success");
    const notifyError = vi.spyOn(toast, "error");

    let resolvePassword!: (val: any) => void;
    const pendingPassword = new Promise((res) => { resolvePassword = res; });
    const changeMock = vi.spyOn(authService, "changePassword").mockReturnValueOnce(pendingPassword as any);

    const view = await render(
      <MemoryRouter initialEntries={["/profile"]}>
        <AuthProvider>
          <Routes>
            <Route path="/profile" element={<ProfileConsumer />} />
            <Route path="/login" element={<h1>Login route</h1>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    // Trigger change password
    let passwordPromise: Promise<void>;
    act(() => {
      passwordPromise = profileActions.changePassword({ currentPassword: "old", newPassword: "new" });
    });
    expect(view.querySelector('[data-testid="pending"]')?.textContent).toBe("password");

    // Try calling again while pending
    await act(async () => {
      await profileActions.changePassword({ currentPassword: "old", newPassword: "new" });
    });
    expect(changeMock).toHaveBeenCalledOnce();

    // Resolve password change
    await act(async () => {
      resolvePassword({ key: "passwordupdated", message: "Password changed" });
      await passwordPromise;
    });

    expect(notifySuccess).toHaveBeenCalled();
    expect(view.querySelector("h1")?.textContent).toBe("Login route");

    // Test error branch
    vi.spyOn(authService, "changePassword").mockRejectedValueOnce(new Error("Password change failed"));
    await act(async () => {
      await profileActions.changePassword({ currentPassword: "wrong", newPassword: "new" });
    });
    expect(notifyError).toHaveBeenCalled();
  });
});
