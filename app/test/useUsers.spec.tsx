// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { ApiError } from "../app/errors/apiError";
import { useUsers } from "../app/hooks/useUsers";
import { userService } from "../app/services/userService";
import "../app/i18n";
import { render } from "./render";

const dummyUser: UserListItem = {
  id: "user-1",
  name: "User One",
  email: "user1@example.test",
  role: "REGULAR",
};

const dummyDetails: UserDetails = {
  ...dummyUser,
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};

let usersHook!: ReturnType<typeof useUsers>;

function UsersConsumer({ query = "" }: { query?: string }) {
  usersHook = useUsers(query);
  return (
    <div>
      <span data-testid="status">{usersHook.activeResult ? "loaded" : "loading"}</span>
      <span data-testid="error">{usersHook.activeResult?.error ?? ""}</span>
      <span data-testid="selection">{usersHook.selection?.action ?? "none"}</span>
      <span data-testid="details-error">{usersHook.detailsError ?? ""}</span>
      <span data-testid="details-name">{usersHook.details?.name ?? ""}</span>
      <span data-testid="saving">{String(usersHook.isSaving)}</span>
    </div>
  );
}

describe("useUsers hook", () => {
  it("loads users and handles generic non-ApiError in loadUsers", async () => {
    vi.spyOn(userService, "getUsers").mockRejectedValueOnce(new Error("Network failed"));
    const view = await render(<MemoryRouter><UsersConsumer query="test" /></MemoryRouter>);

    expect(view.querySelector('[data-testid="error"]')?.textContent).toBe("An unexpected error occurred.");
  });

  it("ignores errors when loadUsers request is aborted", async () => {
    let rejectFirst!: (err: any) => void;
    vi.spyOn(userService, "getUsers")
      .mockImplementationOnce((_, signal) => {
        return new Promise((_, reject) => {
          rejectFirst = reject;
        });
      })
      .mockResolvedValueOnce({ users: [], pagination: { page: 1, pageSize: 20, total: 0, totalPages: 1 } });

    const view = await render(<MemoryRouter><UsersConsumer query="query-1" /></MemoryRouter>);
    await render(<MemoryRouter><UsersConsumer query="query-2" /></MemoryRouter>);

    await act(async () => {
      rejectFirst(new Error("Aborted network error"));
    });

    expect(view.querySelector('[data-testid="error"]')?.textContent).toBe("");
  });

  it("handles ApiError other than 401/403 in loadUsers", async () => {
    vi.spyOn(userService, "getUsers").mockRejectedValueOnce(new ApiError("customerror", 500, "Custom error"));
    const view = await render(<MemoryRouter><UsersConsumer query="test" /></MemoryRouter>);

    expect(view.querySelector('[data-testid="error"]')?.textContent).toBe("Custom error");
  });

  it.each([
    { status: 401, destination: "/login" },
    { status: 403, destination: "/" },
  ])("redirects to $destination when loadUsers fails with status $status", async ({ status, destination }) => {
    vi.spyOn(userService, "getUsers").mockRejectedValueOnce(new ApiError("auth", status, "Auth failed"));
    const view = await render(
      <MemoryRouter initialEntries={["/admin/users"]}>
        <Routes>
          <Route path="/admin/users" element={<UsersConsumer />} />
          <Route path="/login" element={<h1>Login route</h1>} />
          <Route path="/" element={<h1>Home route</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    await act(async () => {
      await vi.waitFor(() => {
        expect(view.querySelector("h1")?.textContent).toBe(destination === "/login" ? "Login route" : "Home route");
      });
    });
  });

  it("ignores responses when unmounted and request is aborted", async () => {
    let resolveGetUsers!: (val: any) => void;
    let rejectGetUsers!: (err: any) => void;
    vi.spyOn(userService, "getUsers").mockReturnValueOnce(
      new Promise((res, rej) => {
        resolveGetUsers = res;
        rejectGetUsers = rej;
      }),
    );

    let resolveGetUser!: (val: any) => void;
    let rejectGetUser!: (err: any) => void;
    vi.spyOn(userService, "getUser").mockReturnValueOnce(
      new Promise((res, rej) => {
        resolveGetUser = res;
        rejectGetUser = rej;
      }),
    );

    await render(<MemoryRouter><UsersConsumer /></MemoryRouter>);

    await act(async () => {
      usersHook.openAction({ action: "view", user: dummyUser });
    });

    // Unmount to trigger abort on both controllers
    await render(null);

    // Resolve and reject after abort
    act(() => {
      resolveGetUsers({ users: [], pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 } });
      rejectGetUsers(new Error("Aborted"));
      resolveGetUser(dummyDetails);
      rejectGetUser(new Error("Aborted"));
    });
  });

  it("loads user details for view/edit selection and handles generic error", async () => {
    vi.spyOn(userService, "getUsers").mockResolvedValue({
      users: [dummyUser],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });
    const getUserMock = vi.spyOn(userService, "getUser").mockRejectedValueOnce(new Error("Failed details"));

    const view = await render(<MemoryRouter><UsersConsumer /></MemoryRouter>);

    await act(async () => {
      usersHook.openAction({ action: "view", user: dummyUser });
    });

    expect(getUserMock).toHaveBeenCalled();
    await act(async () => {
      await vi.waitFor(() => {
        expect(view.querySelector('[data-testid="details-error"]')?.textContent).toBe("An unexpected error occurred.");
      });
    });
  });

  it("loads user details with ApiError for selection", async () => {
    vi.spyOn(userService, "getUsers").mockResolvedValue({
      users: [dummyUser],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });
    vi.spyOn(userService, "getUser").mockRejectedValueOnce(new ApiError("customdetail", 404, "Custom detail error"));

    const view = await render(<MemoryRouter><UsersConsumer /></MemoryRouter>);

    await act(async () => {
      usersHook.openAction({ action: "edit", user: dummyUser });
    });

    await act(async () => {
      await vi.waitFor(() => {
        expect(view.querySelector('[data-testid="details-error"]')?.textContent).toBe("Custom detail error");
      });
    });
  });

  it("loads user details successfully", async () => {
    vi.spyOn(userService, "getUsers").mockResolvedValue({
      users: [dummyUser],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });
    vi.spyOn(userService, "getUser").mockResolvedValueOnce(dummyDetails);

    const view = await render(<MemoryRouter><UsersConsumer /></MemoryRouter>);

    await act(async () => {
      usersHook.openAction({ action: "edit", user: dummyUser });
    });

    await act(async () => {
      await vi.waitFor(() => {
        expect(view.querySelector('[data-testid="details-name"]')?.textContent).toBe("User One");
      });
    });

    // Test closeAction
    await act(async () => {
      usersHook.closeAction();
    });
    expect(view.querySelector('[data-testid="selection"]')?.textContent).toBe("none");
  });

  it("does not fetch details when selection action is create or delete", async () => {
    vi.spyOn(userService, "getUsers").mockResolvedValue({
      users: [dummyUser],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });
    const getUserMock = vi.spyOn(userService, "getUser");

    await render(<MemoryRouter><UsersConsumer /></MemoryRouter>);

    act(() => {
      usersHook.openAction({ action: "create" });
    });
    expect(getUserMock).not.toHaveBeenCalled();

    act(() => {
      usersHook.openAction({ action: "delete", user: dummyUser });
    });
    expect(getUserMock).not.toHaveBeenCalled();
  });

  it("handles resetPassword success, error, and guards", async () => {
    vi.spyOn(userService, "getUsers").mockResolvedValue({
      users: [dummyUser],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });
    const notifySuccess = vi.spyOn(toast, "success");
    const notifyError = vi.spyOn(toast, "error");

    await render(<MemoryRouter><UsersConsumer /></MemoryRouter>);

    // Guard: selection is null
    const res1 = await usersHook.resetPassword();
    expect(res1).toBeUndefined();

    // Guard: selection action is delete (not edit)
    act(() => {
      usersHook.openAction({ action: "delete", user: dummyUser });
    });
    const res2 = await usersHook.resetPassword();
    expect(res2).toBeUndefined();

    // Valid edit selection: reset success
    act(() => {
      usersHook.openAction({ action: "edit", user: dummyUser });
    });
    vi.spyOn(userService, "resetPassword").mockResolvedValueOnce("new-temp-pass");
    let returnedPass: string | undefined;
    await act(async () => {
      returnedPass = await usersHook.resetPassword();
    });
    expect(returnedPass).toBe("new-temp-pass");
    expect(notifySuccess).toHaveBeenCalled();

    // Valid edit selection: reset error
    vi.spyOn(userService, "resetPassword").mockRejectedValueOnce(new Error("Reset fail"));
    await act(async () => {
      await usersHook.resetPassword();
    });
    expect(notifyError).toHaveBeenCalled();
  });

  it("handles submitAction for create, edit, delete, error, and guards", async () => {
    vi.spyOn(userService, "getUsers").mockResolvedValue({
      users: [dummyUser],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });
    const notifySuccess = vi.spyOn(toast, "success");
    const notifyError = vi.spyOn(toast, "error");

    await render(<MemoryRouter><UsersConsumer /></MemoryRouter>);

    // Guard: no selection
    await act(async () => {
      await usersHook.submitAction();
    });

    // Guard: action is "view"
    act(() => {
      usersHook.openAction({ action: "view", user: dummyUser });
    });
    await act(async () => {
      await usersHook.submitAction();
    });

    // Action: create without password -> else return branch
    act(() => {
      usersHook.openAction({ action: "create" });
    });
    await act(async () => {
      await usersHook.submitAction({ name: "Test", email: "test@example.test" } as any);
    });

    // Action: create with password -> success
    const createMock = vi.spyOn(userService, "createUser").mockResolvedValueOnce({
      key: "usercreated",
      message: "User created",
    });
    act(() => {
      usersHook.openAction({ action: "create" });
    });
    await act(async () => {
      await usersHook.submitAction({ name: "New", email: "new@example.test", password: "pwd" });
    });
    expect(createMock).toHaveBeenCalled();
    expect(notifySuccess).toHaveBeenCalled();
    expect(usersHook.selection).toBeNull();

    // Action: delete -> success
    const deleteMock = vi.spyOn(userService, "deleteUser").mockResolvedValueOnce({
      key: "userdeleted",
      message: "User deleted",
    });
    act(() => {
      usersHook.openAction({ action: "delete", user: dummyUser });
    });
    await act(async () => {
      await usersHook.submitAction();
    });
    expect(deleteMock).toHaveBeenCalledWith(dummyUser.id);
    expect(usersHook.selection).toBeNull();

    // Action: edit without input -> else return branch
    act(() => {
      usersHook.openAction({ action: "edit", user: dummyUser });
    });
    await act(async () => {
      await usersHook.submitAction(undefined);
    });

    // Action: edit with input -> success
    const updateMock = vi.spyOn(userService, "updateUser").mockResolvedValueOnce({
      key: "userupdated",
      message: "User updated",
    });
    act(() => {
      usersHook.openAction({ action: "edit", user: dummyUser });
    });
    await act(async () => {
      await usersHook.submitAction({ name: "Updated Name" });
    });
    expect(updateMock).toHaveBeenCalledWith(dummyUser.id, { name: "Updated Name" });
    expect(usersHook.selection).toBeNull();

    // Action: failure in submitAction
    vi.spyOn(userService, "deleteUser").mockRejectedValueOnce(new Error("Delete failed"));
    act(() => {
      usersHook.openAction({ action: "delete", user: dummyUser });
    });
    await act(async () => {
      await usersHook.submitAction();
    });
    expect(notifyError).toHaveBeenCalled();
    expect(usersHook.isSaving).toBe(false);
  });

  it("prevents closeAction, resetPassword and submitAction when isSaving is true", async () => {
    vi.spyOn(userService, "getUsers").mockResolvedValue({
      users: [dummyUser],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });
    let resolveDelete!: (v: any) => void;
    const pendingDelete = new Promise((res) => { resolveDelete = res; });
    vi.spyOn(userService, "deleteUser").mockReturnValueOnce(pendingDelete as any);

    await render(<MemoryRouter><UsersConsumer /></MemoryRouter>);

    act(() => {
      usersHook.openAction({ action: "delete", user: dummyUser });
    });

    let submitPromise: Promise<void>;
    act(() => {
      submitPromise = usersHook.submitAction();
    });

    expect(usersHook.isSaving).toBe(true);

    // Call closeAction while saving -> should NOT clear selection
    act(() => {
      usersHook.closeAction();
    });
    expect(usersHook.selection).not.toBeNull();

    // Call resetPassword while saving -> returns early
    const resetRes = await usersHook.resetPassword();
    expect(resetRes).toBeUndefined();

    // Call submitAction while saving -> returns early
    await usersHook.submitAction();

    // Resolve delete
    await act(async () => {
      resolveDelete({ key: "userdeleted", message: "Deleted" });
      await submitPromise;
    });
    expect(usersHook.isSaving).toBe(false);
  });
});
