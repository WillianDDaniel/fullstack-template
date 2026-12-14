import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { userService } from "~/services/userService";

export type UserAction = "view" | "edit" | "delete";
export type UserSelection = { action: "create" } | { action: UserAction; user: UserListItem };

export function useUsers(query: string) {
  const navigate = useNavigate();
  const [result, setResult] = useState<{ query: string; data: UsersResponse | null }>();
  const [revision, setRevision] = useState(0);
  const [selection, setSelection] = useState<UserSelection | null>(null);
  const [details, setDetails] = useState<UserDetails | null>(null);
  const [actionError, setActionError] = useState<"duplicate" | "request" | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      try {
        const data = await userService.getUsers(query, controller.signal);
        if (!controller.signal.aborted) setResult({ query, data });
      } catch (error) {
        if (controller.signal.aborted) return;

        const response = error instanceof Error ? error.cause : undefined;
        if (response instanceof Response && response.status === 401) {
          void navigate("/login", { replace: true });
          return;
        }
        if (response instanceof Response && response.status === 403) {
          void navigate("/", { replace: true });
          return;
        }

        setResult({ query, data: null });
      }
    }

    void loadUsers();
    return () => controller.abort();
  }, [navigate, query, revision]);

  useEffect(() => {
    if (!selection || selection.action === "create" || selection.action === "delete") return;

    const controller = new AbortController();
    userService.getUser(selection.user.id, controller.signal)
      .then((user) => {
        if (!controller.signal.aborted) setDetails(user);
      })
      .catch(() => {
        if (!controller.signal.aborted) setActionError("request");
      });

    return () => controller.abort();
  }, [selection]);

  function openAction(next: UserSelection) {
    setDetails(null);
    setActionError(null);
    setSelection(next);
  }

  function closeAction() {
    if (!isSaving) setSelection(null);
  }

  async function resetPassword() {
    if (selection?.action !== "edit" || isSaving) return;

    setIsSaving(true);
    setActionError(null);
    try {
      return await userService.resetPassword(selection.user.id);
    } catch {
      setActionError("request");
    } finally {
      setIsSaving(false);
    }
  }

  async function submitAction(input?: UpdateUserInput | CreateUserInput) {
    if (!selection || isSaving) return;

    const { action } = selection;
    setIsSaving(true);
    setActionError(null);

    try {
      if (action === "create" && input && "password" in input) await userService.createUser(input);
      else if (action === "delete") await userService.deleteUser(selection.user.id);
      else if (action === "edit" && input) await userService.updateUser(selection.user.id, input);
      else return;

      setSelection(null);
      setResult(undefined);
      setRevision((current) => current + 1);
    } catch (error) {
      const response = error instanceof Error ? error.cause : undefined;
      setActionError(response instanceof Response && response.status === 409 ? "duplicate" : "request");
    } finally {
      setIsSaving(false);
    }
  }

  return {
    activeResult: result?.query === query ? result : undefined,
    selection,
    details,
    actionError,
    isSaving,
    openAction,
    closeAction,
    submitAction,
    resetPassword,
  };
}
