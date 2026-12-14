import type { Key, ReactNode } from "react";

export type DataTableColumn<Row> = {
  key: string;
  label: ReactNode;
  render: (row: Row) => ReactNode;
  className?: string;
};

type DataTableProps<Row> = {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  getRowKey: (row: Row) => Key;
  loading?: boolean;
  error?: boolean;
  actions?: { label: ReactNode; render: (row: Row) => ReactNode };
  messages: { loading: string; error: string; empty: string };
};

const messageRoles = { loading: "status", error: "alert", empty: undefined } as const;

export function DataTable<Row>({ columns, rows, getRowKey, loading, error, actions, messages }: DataTableProps<Row>) {
  let message: keyof typeof messages | undefined;
  if (loading) message = "loading";
  else if (error) message = "error";
  else if (rows.length === 0) message = "empty";

  return (
    <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-neutral-800">
      <table className="w-full text-left text-sm">

        <thead className="sticky top-0 bg-neutral-950 text-neutral-400">
          <tr>
            {columns.map(({ key, label }) => (
              <th key={key} scope="col" className="px-4 py-3">{label}</th>
            ))}
            {actions && <th scope="col" className="px-4 py-3 text-right">{actions.label}</th>}
          </tr>
        </thead>

        <tbody>
          {message ? (
            <tr className="border-t border-neutral-800">
              <td colSpan={columns.length + (actions ? 1 : 0)} role={messageRoles[message]} className="px-4 py-8 text-center text-neutral-400">
                {messages[message]}
              </td>
            </tr>
          ) : rows.map((row) => (
            <tr key={getRowKey(row)} className="border-t border-neutral-800">
              {columns.map((column) => (
                <td key={column.key} className={`px-4 py-3 ${column.className ?? ""}`}>
                  {column.render(row)}
                </td>
              ))}
              {actions && <td className="px-4 py-3">{actions.render(row)}</td>}
            </tr>
          ))}
        </tbody>

      </table>
    </div>
  );
}
