// @vitest-environment jsdom

import { expect, it } from "vitest";
import { SearchInput } from "../app/components/SearchInput";
import { render } from "./render";

it("submits its named search value with the associated label", async () => {
  const view = await render(
    <form>
      <SearchInput name="q" label="Search users" defaultValue="Test" placeholder="Name or email" maxLength={100} />
    </form>,
  );
  const input = view.querySelector("input")!;

  expect(input.type).toBe("search");
  expect(input.labels?.[0]?.textContent).toBe("Search users");
  expect(input.placeholder).toBe("Name or email");
  expect(input.maxLength).toBe(100);
  expect(new FormData(view.querySelector("form")!).get("q")).toBe("Test");
});
