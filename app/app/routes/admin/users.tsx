import { useTranslation } from "react-i18next";
import { redirect } from "react-router";
import type { Route } from "./+types/users";

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const response = await fetch("/api/users", {
    credentials: "include",
    signal: request.signal,
  });

  if (response.status === 401) throw redirect("/login");
  if (response.status === 403) throw redirect("/");
  if (!response.ok) throw new Response(null, { status: response.status });

  const { users }: { users: Pick<User, "name" | "email">[] } =
    await response.json();

  return users;
}

export default function Users({ loaderData: users }: Route.ComponentProps) {
  const { t } = useTranslation();

  return (
    <section className="mx-auto max-w-3xl p-6">
      <h1 className="mb-5 text-2xl font-semibold">
        {t("users.title", { defaultValue: "Users" })}
      </h1>

      <div className="overflow-x-auto rounded-lg border border-neutral-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-950 text-neutral-400">
            <tr>
              <th scope="col" className="px-4 py-3">
                {t("users.name", { defaultValue: "Name" })}
              </th>
              <th scope="col" className="px-4 py-3">
                {t("users.email", { defaultValue: "Email" })}
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.email} className="border-t border-neutral-800">
                <td className="px-4 py-3">{user.name}</td>
                <td className="px-4 py-3">{user.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
