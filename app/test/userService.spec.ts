import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../app/errors/apiError";
import { userService } from "../app/services/userService";

afterEach(() => vi.unstubAllGlobals());

describe("userService", () => {
  const user = { id: "u-1", name: "User One", email: "one@example.test", role: "REGULAR" as const, isActive: true, createdAt: "2026-01-01" };

  describe("getUsers", () => {
    it("fetches users with search query params", async () => {
      const mockResult = { users: [user], pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 } };
      const fetchMock = vi.fn().mockResolvedValue(Response.json(mockResult));
      vi.stubGlobal("fetch", fetchMock);

      const res = await userService.getUsers("q=test&page=1");
      expect(res).toEqual(mockResult);
      expect(fetchMock).toHaveBeenCalledWith("/api/users?q=test&page=1", {
        method: "GET",
        credentials: "include",
        signal: undefined,
      });
    });

    it("fetches users without query string when search is empty", async () => {
      const mockResult = { users: [], pagination: { page: 1, pageSize: 20, total: 0, totalPages: 1 } };
      const fetchMock = vi.fn().mockResolvedValue(Response.json(mockResult));
      vi.stubGlobal("fetch", fetchMock);

      const res = await userService.getUsers("");
      expect(res).toEqual(mockResult);
      expect(fetchMock).toHaveBeenCalledWith("/api/users", {
        method: "GET",
        credentials: "include",
        signal: undefined,
      });
    });

    it("throws ApiError when getUsers fails with json error", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ key: "forbidden", message: "Forbidden" }, { status: 403 })));

      await expect(userService.getUsers("")).rejects.toMatchObject({
        key: "forbidden",
        status: 403,
        message: "Forbidden",
      });
    });

    it("throws ApiError with defaults when getUsers fails without json", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("error", { status: 500 })));

      await expect(userService.getUsers("")).rejects.toMatchObject({
        key: "unexpectederror",
        status: 500,
        message: "Unexpected error",
      });
    });
  });

  describe("createUser", () => {
    const input = { name: "New User", email: "new@example.com", password: "Password1!" };

    it("posts new user and returns message on success", async () => {
      const success = { key: "usercreated", message: "User created" };
      const fetchMock = vi.fn().mockResolvedValue(Response.json(success));
      vi.stubGlobal("fetch", fetchMock);

      await expect(userService.createUser(input)).resolves.toEqual(success);
      expect(fetchMock).toHaveBeenCalledWith("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(input),
      });
    });

    it("throws ApiError when createUser fails", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ key: "emailalreadyinuse", message: "In use" }, { status: 409 })));

      await expect(userService.createUser(input)).rejects.toMatchObject({
        key: "emailalreadyinuse",
        status: 409,
        message: "In use",
      });
    });

    it("throws ApiError with defaults when createUser fails without json", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("fail", { status: 500 })));

      await expect(userService.createUser(input)).rejects.toMatchObject({
        key: "unexpectederror",
        status: 500,
        message: "Unexpected error",
      });
    });
  });

  describe("getUser", () => {
    it("gets user details by encoded id", async () => {
      const fetchMock = vi.fn().mockResolvedValue(Response.json({ user }));
      vi.stubGlobal("fetch", fetchMock);

      await expect(userService.getUser("user/1")).resolves.toEqual(user);
      expect(fetchMock).toHaveBeenCalledWith("/api/users/user%2F1", {
        credentials: "include",
        signal: undefined,
      });
    });

    it("throws ApiError when getUser fails", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ key: "usernotfound", message: "Not found" }, { status: 404 })));

      await expect(userService.getUser("u-1")).rejects.toMatchObject({
        key: "usernotfound",
        status: 404,
        message: "Not found",
      });
    });

    it("throws ApiError with defaults when getUser fails without json", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("fail", { status: 500 })));

      await expect(userService.getUser("u-1")).rejects.toMatchObject({
        key: "unexpectederror",
        status: 500,
        message: "Unexpected error",
      });
    });
  });

  describe("updateUser", () => {
    const input = { name: "Updated Name", email: "updated@example.com" };

    it("puts user update and returns message", async () => {
      const success = { key: "userupdated", message: "User updated" };
      const fetchMock = vi.fn().mockResolvedValue(Response.json(success));
      vi.stubGlobal("fetch", fetchMock);

      await expect(userService.updateUser("u-1", input)).resolves.toEqual(success);
      expect(fetchMock).toHaveBeenCalledWith("/api/users/u-1", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(input),
      });
    });

    it("throws ApiError when updateUser fails", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ key: "usernotfound", message: "Not found" }, { status: 404 })));

      await expect(userService.updateUser("u-1", input)).rejects.toMatchObject({
        key: "usernotfound",
        status: 404,
        message: "Not found",
      });
    });

    it("throws ApiError with defaults when updateUser fails without json", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("fail", { status: 500 })));

      await expect(userService.updateUser("u-1", input)).rejects.toMatchObject({
        key: "unexpectederror",
        status: 500,
        message: "Unexpected error",
      });
    });
  });

  describe("resetPassword", () => {
    it("resets password and returns generated password string", async () => {
      const fetchMock = vi.fn().mockResolvedValue(Response.json({ password: "generated-pwd" }));
      vi.stubGlobal("fetch", fetchMock);

      await expect(userService.resetPassword("u-1")).resolves.toBe("generated-pwd");
      expect(fetchMock).toHaveBeenCalledWith("/api/users/u-1/reset-password", {
        method: "POST",
        credentials: "include",
      });
    });

    it("throws ApiError when resetPassword fails", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ key: "forbidden", message: "Access denied" }, { status: 403 })));

      await expect(userService.resetPassword("u-1")).rejects.toMatchObject({
        key: "forbidden",
        status: 403,
        message: "Access denied",
      });
    });

    it("throws ApiError with defaults when resetPassword fails without json", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("fail", { status: 500 })));

      await expect(userService.resetPassword("u-1")).rejects.toMatchObject({
        key: "unexpectederror",
        status: 500,
        message: "Unexpected error",
      });
    });
  });

  describe("deleteUser", () => {
    it("deletes user and returns message", async () => {
      const success = { key: "userdeleted", message: "User deleted" };
      const fetchMock = vi.fn().mockResolvedValue(Response.json(success));
      vi.stubGlobal("fetch", fetchMock);

      await expect(userService.deleteUser("u-1")).resolves.toEqual(success);
      expect(fetchMock).toHaveBeenCalledWith("/api/users/u-1", {
        method: "DELETE",
        credentials: "include",
      });
    });

    it("throws ApiError when deleteUser fails", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ key: "usernotfound", message: "Not found" }, { status: 404 })));

      await expect(userService.deleteUser("u-1")).rejects.toMatchObject({
        key: "usernotfound",
        status: 404,
        message: "Not found",
      });
    });

    it("throws ApiError with defaults when deleteUser fails without json", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("fail", { status: 500 })));

      await expect(userService.deleteUser("u-1")).rejects.toMatchObject({
        key: "unexpectederror",
        status: 500,
        message: "Unexpected error",
      });
    });
  });

  describe("updateProfile", () => {
    const input = { name: "New Profile", avatarUrl: "https://example.com/avatar.png" };

    it("updates profile and returns user data", async () => {
      const success = { key: "profileupdated", message: "Profile updated", user: input };
      const fetchMock = vi.fn().mockResolvedValue(Response.json(success));
      vi.stubGlobal("fetch", fetchMock);

      await expect(userService.updateProfile(input)).resolves.toEqual(success);
      expect(fetchMock).toHaveBeenCalledWith("/api/users/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(input),
      });
    });

    it("throws ApiError when updateProfile fails", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ key: "validationerror", message: "Invalid URL" }, { status: 400 })));

      await expect(userService.updateProfile(input)).rejects.toMatchObject({
        key: "validationerror",
        status: 400,
        message: "Invalid URL",
      });
    });

    it("throws ApiError with defaults when updateProfile fails without json", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("fail", { status: 500 })));

      await expect(userService.updateProfile(input)).rejects.toMatchObject({
        key: "unexpectederror",
        status: 500,
        message: "Unexpected error",
      });
    });
  });
});
