// @vitest-environment jsdom

import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UserActionDialog } from "../app/components/UserActionDialog";
import "../app/i18n";
import { render } from "./render";

const user: UserDetails = {
  id: "regular-user", name: "Test User", email: "user@example.test",
  role: "REGULAR", isActive: true, createdAt: "2026-01-01T00:00:00.000Z",
};

beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value(this: HTMLDialogElement) { this.open = true; },
  });
});

afterEach(() => {
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(navigator, "clipboard");
});

describe("UserActionDialog", () => {
  it("shows the selected user's details in a read-only view", async () => {
    const view = await render(<UserActionDialog
      selection={{ action: "view", user }}
      details={user}
      saving={false}
      onClose={vi.fn()}
      onResetPassword={vi.fn()}
      onSubmit={vi.fn()}
    />);

    expect(view.querySelector("dialog")?.open).toBe(true);
    expect(view.querySelector("h2")?.textContent).toBe("User details");
    expect(view.querySelector("dl")?.textContent).toContain(user.email);
    expect(view.querySelector("input")).toBeNull();
    expect(view.querySelector('button[type="submit"]')).toBeNull();
  });

  it("submits only the edited name and email", async () => {
    const submit = vi.fn().mockResolvedValue(undefined);
    const view = await render(<UserActionDialog
      selection={{ action: "edit", user }}
      details={user}
      saving={false}
      onClose={vi.fn()}
      onResetPassword={vi.fn()}
      onSubmit={submit}
    />);

    view.querySelector<HTMLInputElement>('input[name="name"]')!.value = "Updated Name";
    view.querySelector<HTMLInputElement>('input[name="email"]')!.value = "updated@example.test";
    await act(async () => view.querySelector("form")!.requestSubmit());

    expect(submit).toHaveBeenCalledExactlyOnceWith({ name: "Updated Name", email: "updated@example.test" });
  });

  it("collects name, email and the initial password when adding a user", async () => {
    const submit = vi.fn().mockResolvedValue(undefined);
    const view = await render(<UserActionDialog
      selection={{ action: "create" }}
      details={null}
      saving={false}
      onClose={vi.fn()}
      onResetPassword={vi.fn()}
      onSubmit={submit}
    />);

    view.querySelector<HTMLInputElement>('input[name="name"]')!.value = "New User";
    view.querySelector<HTMLInputElement>('input[name="email"]')!.value = "new@example.test";
    view.querySelector<HTMLInputElement>('input[name="password"]')!.value = "initial-password";
    await act(async () => view.querySelector("form")!.requestSubmit());

    expect(submit).toHaveBeenCalledExactlyOnceWith({
      name: "New User", email: "new@example.test", password: "initial-password",
    });
  });

  it("copies the reset password and removes it when the dialog closes", async () => {
    const writeText = vi.fn().mockRejectedValueOnce(new Error("Clipboard denied")).mockResolvedValueOnce(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const reset = vi.fn().mockResolvedValue("one-time-test-password");
    const dialog = (
      <UserActionDialog
        selection={{ action: "edit", user }}
        details={user}
        saving={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        onResetPassword={reset}
      />
    );
    const view = await render(dialog);
    const button = Array.from(view.querySelectorAll("button")).find((item) => item.textContent === "Reset password")!;

    expect(view.querySelector("input[readonly]")).toBeNull();
    await act(async () => button.click());

    expect(reset).toHaveBeenCalledOnce();
    const field = view.querySelector<HTMLInputElement>("input[readonly]")!;
    const copy = Array.from(view.querySelectorAll("button")).find((item) => item.textContent === "Copy")!;
    expect(field.value).toBe("one-time-test-password");
    expect(view.querySelector('[role="status"]')?.textContent).toContain("shown only once");
    expect(button.disabled).toBe(true);

    await act(async () => copy.click());
    expect(field.selectionStart).toBe(0);
    expect(field.selectionEnd).toBe(field.value.length);
    expect(view.textContent).toContain("Password selected. Copy it manually.");

    await act(async () => copy.click());
    expect(writeText).toHaveBeenLastCalledWith("one-time-test-password");
    expect(copy.textContent).toBe("Copied");

    await render(null);
    await render(dialog);

    expect(view.querySelector("input[readonly]")).toBeNull();
    expect(reset).toHaveBeenCalledOnce();
  });

  it("waits for confirmation before submitting a deletion", async () => {
    const close = vi.fn();
    const submit = vi.fn().mockResolvedValue(undefined);
    const view = await render(<UserActionDialog
      selection={{ action: "delete", user }}
      details={null}
      saving={false}
      onClose={close}
      onResetPassword={vi.fn()}
      onSubmit={submit}
    />);

    expect(view.querySelector("p")?.textContent).toContain(user.email);
    expect(submit).not.toHaveBeenCalled();

    await act(async () => view.querySelector<HTMLButtonElement>('button[type="button"]')!.click());
    expect(close).toHaveBeenCalledOnce();
    expect(submit).not.toHaveBeenCalled();

    await act(async () => view.querySelector("form")!.requestSubmit());
    expect(submit).toHaveBeenCalledExactlyOnceWith();
  });

  it("handles native dialog cancel event by preventing default and closing", async () => {
    const close = vi.fn();
    const view = await render(
      <UserActionDialog
        selection={{ action: "edit", user }}
        details={user}
        saving={false}
        onClose={close}
        onResetPassword={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const dialog = view.querySelector("dialog")!;
    const cancelEvent = new Event("cancel", { cancelable: true });
    await act(async () => {
      dialog.dispatchEvent(cancelEvent);
    });

    expect(cancelEvent.defaultPrevented).toBe(true);
    expect(close).toHaveBeenCalledOnce();
  });

  it("displays detailsError alert message", async () => {
    const view = await render(
      <UserActionDialog
        selection={{ action: "view", user }}
        details={null}
        detailsError="Failed to load details"
        saving={false}
        onClose={vi.fn()}
        onResetPassword={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(view.querySelector('[role="alert"]')?.textContent).toBe("Failed to load details");
  });

  it("shows loading message and inactive user status in view mode", async () => {
    const viewLoading = await render(
      <UserActionDialog
        selection={{ action: "view", user }}
        details={null}
        saving={false}
        onClose={vi.fn()}
        onResetPassword={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );
    expect(viewLoading.querySelector('[role="status"]')?.textContent).toBe("Loading user…");

    const viewInactive = await render(
      <UserActionDialog
        selection={{ action: "view", user }}
        details={{ ...user, isActive: false }}
        saving={false}
        onClose={vi.fn()}
        onResetPassword={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );
    expect(viewInactive.querySelector("dl")?.textContent).toContain("Inactive");
  });

  it("does not set new password when reset returns undefined", async () => {
    const reset = vi.fn().mockResolvedValue(undefined);
    const view = await render(
      <UserActionDialog
        selection={{ action: "edit", user }}
        details={user}
        saving={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        onResetPassword={reset}
      />,
    );
    const button = Array.from(view.querySelectorAll("button")).find((item) => item.textContent === "Reset password")!;
    await act(async () => button.click());
    expect(reset).toHaveBeenCalledOnce();
    expect(view.querySelector("input[readonly]")).toBeNull();
  });

  it("ignores form submit in view mode when editingFields is false", async () => {
    const submit = vi.fn();
    const view = await render(
      <UserActionDialog
        selection={{ action: "view", user }}
        details={user}
        saving={false}
        onClose={vi.fn()}
        onResetPassword={vi.fn()}
        onSubmit={submit}
      />,
    );

    await act(async () => {
      view.querySelector("form")!.requestSubmit();
    });

    expect(submit).not.toHaveBeenCalled();
  });

  it("does not call showModal if dialog is already open", async () => {
    const showModalSpy = vi.fn();
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
      configurable: true,
      value: showModalSpy,
    });
    Object.defineProperty(HTMLDialogElement.prototype, "open", {
      configurable: true,
      value: true,
    });
    try {
      await render(
        <UserActionDialog
          selection={{ action: "view", user }}
          details={user}
          saving={false}
          onClose={vi.fn()}
          onResetPassword={vi.fn()}
          onSubmit={vi.fn()}
        />,
      );
      expect(showModalSpy).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(HTMLDialogElement.prototype, "open", {
        configurable: true,
        value: false,
      });
    }
  });
});
