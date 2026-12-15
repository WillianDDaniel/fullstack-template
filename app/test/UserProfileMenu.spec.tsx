// @vitest-environment jsdom

import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";

let mockResolvedLanguage: string | undefined = "en";

vi.mock("react-i18next", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-i18next")>();
  return {
    ...actual,
    useTranslation: (...args: any[]) => {
      const result = (actual.useTranslation as any)(...args);
      return {
        ...result,
        i18n: {
          ...result.i18n,
          get resolvedLanguage() {
            return mockResolvedLanguage;
          },
        },
      };
    },
  };
});

let mockNullTriggerRef = false;
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useRef: <T,>(initialValue: T) => {
      const ref = actual.useRef<T>(initialValue);
      return {
        get current() {
          if (mockNullTriggerRef && ref.current instanceof HTMLButtonElement) {
            return null;
          }
          return ref.current;
        },
        set current(val: any) {
          ref.current = val;
        },
      };
    },
  };
});

import { UserProfileMenu } from "../app/components/UserProfileMenu";
import { authService } from "../app/services/authService";
import i18n from "../app/i18n";
import { render } from "./render";

const user: User = {
  id: "test-user", name: "Test User", email: "user@example.test",
  role: "REGULAR", isActive: true, createdAt: new Date("2026-01-01"),
};

describe("UserProfileMenu", () => {
  it("shows initials in both states and account details when expanded", async () => {
    const collapsed = await render(<MemoryRouter><UserProfileMenu user={user} expanded={false} /></MemoryRouter>);
    expect(collapsed.textContent).toBe("TU");
    expect(collapsed.querySelector("button")?.getAttribute("aria-label")).toBe("Profile options for Test User");

    const expanded = await render(<MemoryRouter><UserProfileMenu user={user} expanded /></MemoryRouter>);
    expect(expanded.textContent).toContain(user.name);
    expect(expanded.textContent).toContain(user.email);
  });

  it("opens on click and closes on a second click, Escape, or an outside pointer event", async () => {
    const view = await render(<MemoryRouter><UserProfileMenu user={user} expanded /></MemoryRouter>);
    const trigger = view.querySelector("button")!;

    await act(async () => {
      trigger.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    await act(async () => trigger.click());
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement?.textContent).toBe("My profile");

    await act(async () => trigger.click());
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    await act(async () => trigger.click());
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    await act(async () => {
      const nonNodeEvent = new Event("pointerdown", { bubbles: true });
      Object.defineProperty(nonNodeEvent, "target", { value: {} });
      document.dispatchEvent(nonNodeEvent);
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    const menu = view.querySelector("#" + trigger.getAttribute("aria-controls"))!;
    await act(async () => {
      menu.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);

    await act(async () => trigger.click());
    await act(async () => {
      document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("shows the photo, falls back to initials, and opens the shared profile page", async () => {
    const photo = "https://example.test/photo.png";
    const view = await render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<UserProfileMenu user={{ ...user, avatarUrl: photo }} expanded={false} />} />
          <Route path="/profile" element={<h1>Profile route</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    const avatar = view.querySelector("img")!;
    expect(avatar.getAttribute("src")).toBe(photo);
    expect(avatar.getAttribute("referrerpolicy")).toBe("no-referrer");
    await act(async () => avatar.dispatchEvent(new Event("error")));
    expect(view.querySelector("img")).toBeNull();
    expect(view.textContent).toBe("TU");

    await act(async () => view.querySelector("button")!.click());
    await act(async () => view.querySelector<HTMLAnchorElement>('a[href="/profile"]')!.click());
    expect(view.querySelector("h1")?.textContent).toBe("Profile route");
  });

  it("calls logout from the profile menu and returns to the login route", async () => {
    let resolveLogout: (value: { key: string; message: string }) => void;
    const logoutPromise = new Promise<{ key: string; message: string }>((resolve) => {
      resolveLogout = resolve;
    });
    const logout = vi.spyOn(authService, "logout").mockReturnValue(logoutPromise);
    const view = await render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<UserProfileMenu user={user} expanded />} />
          <Route path="/login" element={<h1>Login route</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    await act(async () => view.querySelector("button")!.click());
    const logoutBtn = view.querySelectorAll("button")[1];
    await act(async () => logoutBtn.click());

    expect(logout).toHaveBeenCalledOnce();
    expect(view.querySelectorAll("button")[1].textContent).toBe("Logging out…");

    await act(async () => {
      resolveLogout!({ key: "loggedout", message: "Logged out" });
      await logoutPromise;
    });
    expect(view.querySelector("h1")?.textContent).toBe("Login route");
  });

  it("falls back to question mark when user name is empty", async () => {
    const view = await render(
      <MemoryRouter>
        <UserProfileMenu user={{ ...user, name: "" }} expanded={false} />
      </MemoryRouter>,
    );
    expect(view.querySelector("span[aria-hidden]")?.textContent).toBe("?");
  });

  it("handles image error when src attribute is missing", async () => {
    const view = await render(
      <MemoryRouter>
        <UserProfileMenu user={{ ...user, avatarUrl: "https://example.test/pic.png" }} expanded={false} />
      </MemoryRouter>,
    );
    const img = view.querySelector("img")!;
    img.removeAttribute("src");
    await act(async () => {
      img.dispatchEvent(new Event("error"));
    });
    expect(view.querySelector("img")).not.toBeNull();
  });

  it("uses default language when resolvedLanguage is undefined", async () => {
    mockResolvedLanguage = undefined;
    try {
      const view = await render(
        <MemoryRouter>
          <UserProfileMenu user={user} expanded={false} />
        </MemoryRouter>,
      );
      expect(view.textContent).toBe("TU");
    } finally {
      mockResolvedLanguage = "en";
    }
  });

  it("handles triggerRef being null gracefully", async () => {
    mockNullTriggerRef = true;
    try {
      const view = await render(
        <MemoryRouter>
          <UserProfileMenu user={user} expanded={false} />
        </MemoryRouter>,
      );
      const trigger = view.querySelector("button")!;
      await act(async () => trigger.click());
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
    } finally {
      mockNullTriggerRef = false;
    }
  });
});
