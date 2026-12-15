import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../app/errors/apiError";
import { authService } from "../app/services/authService";

afterEach(() => vi.unstubAllGlobals());

describe("authService", () => {
  const user = { id: "test-user", name: "Test User", email: "user@example.test", role: "REGULAR" };

  it.each([
    { rememberMe: undefined, expected: false },
    { rememberMe: true, expected: true },
  ])("sends rememberMe as $expected on login", async ({ rememberMe, expected }) => {
    const response = { key: "loggedin", message: "Logged in", user };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(response));
    vi.stubGlobal("fetch", fetchMock);

    await expect(authService.login(user.email, "valid-password", rememberMe)).resolves.toEqual(response);
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email: user.email, password: "valid-password", rememberMe: expected }),
    });
  });

  it("reads a failed login response once and preserves its status and message", async () => {
    const response = Response.json({ key: "invalidcredentials", message: "Invalid credentials" }, { status: 401 });
    const readBody = vi.spyOn(response, "json");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));

    const login = authService.login(user.email, "invalid-password");
    await expect(login).rejects.toBeInstanceOf(ApiError);
    await expect(login).rejects.toMatchObject({
      key: "invalidcredentials", status: 401, message: "Invalid credentials",
    });
    expect(readBody).toHaveBeenCalledOnce();
  });

  it("keeps the status when the server returns an error without JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Unavailable", { status: 503 })));

    await expect(authService.login(user.email, "test-password")).rejects.toMatchObject({
      key: "unexpectederror", status: 503, message: "Unexpected error",
    });
  });

  it("returns the user from an authenticated session", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ user }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(authService.me()).resolves.toEqual(user);
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/me", { method: "GET", credentials: "include" });
  });

  it("returns null for an unauthorized session", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));

    await expect(authService.me()).resolves.toBeNull();
  });
});
