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
});

describe("UserActionDialog", () => {
  it("shows the selected user's details in a read-only view", async () => {
    const view = await render(<UserActionDialog
      selection={{ action: "view", user }}
      details={user}
      error={null}
      saving={false}
      onClose={vi.fn()}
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
      error="duplicate"
      saving={false}
      onClose={vi.fn()}
      onSubmit={submit}
    />);

    view.querySelector<HTMLInputElement>('input[name="name"]')!.value = "Updated Name";
    view.querySelector<HTMLInputElement>('input[name="email"]')!.value = "updated@example.test";
    await act(async () => view.querySelector("form")!.requestSubmit());

    expect(view.querySelector('[role="alert"]')?.textContent).toBe("Email already in use.");
    expect(submit).toHaveBeenCalledExactlyOnceWith({ name: "Updated Name", email: "updated@example.test" });
  });

  it("waits for confirmation before submitting a deletion", async () => {
    const close = vi.fn();
    const submit = vi.fn().mockResolvedValue(undefined);
    const view = await render(<UserActionDialog
      selection={{ action: "delete", user }}
      details={null}
      error={null}
      saving={false}
      onClose={close}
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
});
