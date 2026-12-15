// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "../app/contexts/authContext";
import { authService } from "../app/services/authService";
import { render } from "./render";

const user: User = {
  id: "test-user", name: "Test User", email: "user@example.test",
  role: "REGULAR", isActive: true, createdAt: new Date("2026-01-01"),
};

function SessionStatus() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <p>Loading session</p>;
  return <p>{user?.name ?? "No session"}</p>;
}

describe("AuthProvider", () => {
  it("exposes pending and loaded sessions to its consumers", async () => {
    const me = vi.spyOn(authService, "me").mockReturnValueOnce(new Promise(() => {}));

    const loading = await render(<AuthProvider key="loading"><SessionStatus /></AuthProvider>);
    expect(loading.textContent).toBe("Loading session");

    me.mockResolvedValueOnce(user);

    const loaded = await render(<AuthProvider key="loaded"><SessionStatus /></AuthProvider>);
    expect(loaded.textContent).toBe(user.name);
    expect(me).toHaveBeenCalledTimes(2);
  });

  it("clears the loading state when reading the session fails", async () => {
    vi.spyOn(authService, "me").mockRejectedValue(new Error("Unavailable"));

    const view = await render(<AuthProvider><SessionStatus /></AuthProvider>);

    expect(view.textContent).toBe("No session");
  });

  it("throws an error when useAuth is called outside AuthProvider", async () => {
    await expect(render(<SessionStatus />)).rejects.toThrow("useAuth must be used inside AuthProvider");
  });
});
