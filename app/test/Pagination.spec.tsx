// @vitest-environment jsdom

import { act } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, it } from "vitest";
import { Pagination } from "../app/components/Pagination";
import "../app/i18n";
import { render } from "./render";

it("shows nearby page links and preserves filters when jumping to a page", async () => {
  const router = createMemoryRouter([{
    path: "/users",
    element: (
      <Pagination
        page={6}
        totalPages={20}
        label="Users pagination"
        pageHref={(page) => `?q=Test&page=${page}`}
        formValues={{ q: "Test", role: "REGULAR" }}
      />
    ),
  }], { initialEntries: ["/users"] });
  const view = await render(<RouterProvider router={router} />);

  expect(view.querySelector('[aria-current="page"]')?.textContent).toBe("6");
  expect(view.querySelector('a[aria-label="Page 7"]')?.getAttribute("href")).toBe("/users?q=Test&page=7");
  expect(view.querySelector('a[aria-label="Page 4"]')).toBeNull();

  const input = view.querySelector<HTMLInputElement>('input[name="page"]')!;
  input.value = "10";
  await act(async () => input.form!.requestSubmit());

  expect(Object.fromEntries(new URLSearchParams(router.state.location.search))).toEqual({
    q: "Test", role: "REGULAR", page: "10",
  });
});
