// @vitest-environment jsdom

import { act } from "react";
import { describe, expect, it } from "vitest";
import { AuthField } from "../app/components/AuthField";
import "../app/i18n";
import { render } from "./render";

describe("AuthField", () => {
  it("renders a required email field with its associated label", async () => {
    const view = await render(<AuthField name="email" label="Email" type="email" autoComplete="email" />);
    const input = view.querySelector("input")!;

    expect(input.type).toBe("email");
    expect(input.required).toBe(true);
    expect(input.autocomplete).toBe("email");
    expect(input.labels?.[0]?.textContent).toBe("Email");
    expect(view.querySelector("button")).toBeNull();
  });

  it("toggles the password field while retaining its value", async () => {
    const view = await render(<AuthField name="password" label="Password" type="password" value="secret" onChange={() => {}} />);
    const input = view.querySelector("input")!;
    const toggle = view.querySelector("button")!;

    expect(input.type).toBe("password");
    expect(toggle.getAttribute("aria-controls")).toBe(input.id);
    expect(toggle.getAttribute("aria-label")).toBe("Show password");

    await act(async () => toggle.click());

    expect(input.type).toBe("text");
    expect(input.value).toBe("secret");
    expect(toggle.getAttribute("aria-label")).toBe("Hide password");

    await act(async () => toggle.click());

    expect(input.type).toBe("password");
    expect(input.value).toBe("secret");
  });
});
