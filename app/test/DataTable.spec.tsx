import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { DataTable, type DataTableColumn } from "../app/components/DataTable";

const rows = [{ name: "Test User", role: "Regular" }];
const columns: DataTableColumn<(typeof rows)[number]>[] = [
  { key: "name", label: "Name", render: (row) => row.name },
  { key: "role", label: "Role", render: (row) => row.role, className: "whitespace-nowrap" },
];
const messages = { loading: "Loading records", error: "Could not load records", empty: "No records found" };

it("renders scoped headings and fills the cells using the column definitions", () => {
  const markup = renderToStaticMarkup(
    <DataTable columns={columns} rows={rows} getRowKey={(row) => row.name} messages={messages} />,
  );

  expect(markup).toMatch(/<th scope="col"[^>]*>Name<\/th>/);
  expect(markup).toMatch(/<th scope="col"[^>]*>Role<\/th>/);
  expect(markup).toMatch(/<td[^>]*>Test User<\/td>/);
  expect(markup).toMatch(/<td class="[^"]*whitespace-nowrap">Regular<\/td>/);
});

it.each([
  { loading: true, error: false, message: messages.loading, role: "status" },
  { loading: false, error: true, message: messages.error, role: "alert" },
  { loading: false, error: false, message: messages.empty, role: undefined },
])("renders '$message' across all columns", ({ loading, error, message, role }) => {
  const markup = renderToStaticMarkup(
    <DataTable
      columns={columns}
      rows={[]}
      getRowKey={(row) => row.name}
      loading={loading}
      error={error}
      messages={messages}
    />,
  );

  expect(markup).toMatch(/<td colSpan="2"[^>]*>/i);
  expect(markup).toContain(message);
  if (role) expect(markup).toContain(`role="${role}"`);
});

it("adds a custom action column and accounts for it in the empty row", () => {
  const actions = { label: "Actions", render: (row: (typeof rows)[number]) => <button>View {row.name}</button> };
  const getRowKey = (row: (typeof rows)[number]) => row.name;
  const populated = renderToStaticMarkup(
    <DataTable columns={columns} rows={rows} getRowKey={getRowKey} actions={actions} messages={messages} />,
  );
  const empty = renderToStaticMarkup(
    <DataTable columns={columns} rows={[]} getRowKey={getRowKey} actions={actions} messages={messages} />,
  );

  expect(populated).toMatch(/<th scope="col"[^>]*>Actions<\/th>/);
  expect(populated).toContain("<button>View Test User</button>");
  expect(empty).toMatch(/<td colSpan="3"[^>]*>/i);
});
