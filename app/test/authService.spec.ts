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

  it("registers an account successfully", async () => {
    const success = { key: "accountcreated", message: "Account created" };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(success));
    vi.stubGlobal("fetch", fetchMock);

    const input = { name: "Test User", email: "test@example.com", password: "Password123!", confirmPassword: "Password123!" };
    await expect(authService.register(input)).resolves.toEqual(success);
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });
  });

  it("throws ApiError when registration fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ key: "emailalreadyinuse", message: "In use" }, { status: 409 })));

    const input = { name: "Test User", email: "test@example.com", password: "Password123!", confirmPassword: "Password123!" };
    await expect(authService.register(input)).rejects.toMatchObject({
      key: "emailalreadyinuse", status: 409, message: "In use",
    });
  });

  it("throws ApiError with default key and message when registration fails without json", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("error", { status: 500 })));

    const input = { name: "Test User", email: "test@example.com", password: "Password123!", confirmPassword: "Password123!" };
    await expect(authService.register(input)).rejects.toMatchObject({
      key: "unexpectederror", status: 500, message: "Unexpected error",
    });
  });

  it("logs out successfully", async () => {
    const success = { key: "loggedout", message: "Logged out" };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(success));
    vi.stubGlobal("fetch", fetchMock);

    await expect(authService.logout()).resolves.toEqual(success);
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", { method: "POST" });
  });

  it("throws ApiError when logout fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ key: "noactivesession", message: "No session" }, { status: 400 })));

    await expect(authService.logout()).rejects.toMatchObject({
      key: "noactivesession", status: 400, message: "No session",
    });
  });

  it("throws ApiError with default message when logout fails without json", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("fail", { status: 500 })));

    await expect(authService.logout()).rejects.toMatchObject({
      key: "unexpectederror", status: 500, message: "Unexpected error",
    });
  });

  it("changes password successfully", async () => {
    const success = { key: "passwordupdated", message: "Password updated" };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(success));
    vi.stubGlobal("fetch", fetchMock);

    const input = { currentPassword: "OldPassword1!", newPassword: "NewPassword1!" };
    await expect(authService.changePassword(input)).resolves.toEqual(success);
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/password", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });
  });

  it("throws ApiError when changePassword fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ key: "incorrectcurrentpassword", message: "Wrong" }, { status: 403 })));

    await expect(authService.changePassword({ currentPassword: "wrong", newPassword: "new" })).rejects.toMatchObject({
      key: "incorrectcurrentpassword", status: 403, message: "Wrong",
    });
  });

  it("throws ApiError with default message when changePassword fails without json", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("fail", { status: 500 })));

    await expect(authService.changePassword({ currentPassword: "wrong", newPassword: "new" })).rejects.toMatchObject({
      key: "unexpectederror", status: 500, message: "Unexpected error",
    });
  });
});
