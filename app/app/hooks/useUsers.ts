import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { ApiError, handleApiError } from "~/errors/apiError";
import { userService } from "~/services/userService";

export type UserAction = "view" | "edit" | "delete";
export type UserSelection = { action: "create" } | { action: UserAction; user: UserListItem };

export function useUsers(query: string) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [result, setResult] = useState<{ query: string; data: UsersResponse | null; error?: string }>();
  const [revision, setRevision] = useState(0);
  const [selection, setSelection] = useState<UserSelection | null>(null);
  const [details, setDetails] = useState<UserDetails | null>(null);
  const [detailsError, setDetailsError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      try {
        const data = await userService.getUsers(query, controller.signal);
        if (!controller.signal.aborted) setResult({ query, data });
      } catch (error) {
        if (controller.signal.aborted) return;

        if (error instanceof ApiError && error.status === 401) {
          void navigate("/login", { replace: true });
          return;
        }
        if (error instanceof ApiError && error.status === 403) {
          void navigate("/", { replace: true });
          return;
        }

        const message = error instanceof ApiError
          ? t(`errors.${error.key}`, { defaultValue: error.message })
          : t("errors.unexpectederror", { defaultValue: "An unexpected error occurred." });
        setResult({ query, data: null, error: message });
      }
    }

    void loadUsers();
    return () => controller.abort();
  }, [navigate, query, revision, t]);

  useEffect(() => {
    if (!selection || selection.action === "create" || selection.action === "delete") return;

    const controller = new AbortController();
    userService.getUser(selection.user.id, controller.signal)
      .then((user) => {
        if (!controller.signal.aborted) setDetails(user);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setDetailsError(error instanceof ApiError
          ? t(`errors.${error.key}`, { defaultValue: error.message })
          : t("errors.unexpectederror", { defaultValue: "An unexpected error occurred." }));
      });

    return () => controller.abort();
  }, [selection, t]);

  function openAction(next: UserSelection) {
    setDetails(null);
    setDetailsError(undefined);
    setSelection(next);
  }

  function closeAction() {
    if (!isSaving) setSelection(null);
  }

  async function resetPassword() {
    if (selection?.action !== "edit" || isSaving) return;

    setIsSaving(true);
    try {
      const password = await userService.resetPassword(selection.user.id);
      toast.success(t("users.actions.passwordReset", { defaultValue: "Password reset." }));
      return password;
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsSaving(false);
    }
  }

  async function submitAction(input?: UpdateUserInput | CreateUserInput) {
    if (!selection || selection.action === "view" || isSaving) return;

    const { action } = selection;
    setIsSaving(true);

    try {
      let response: ApiMessage;
      if (action === "create" && input && "password" in input) response = await userService.createUser(input);
      else if (action === "delete") response = await userService.deleteUser(selection.user.id);
      else if (action === "edit" && input) response = await userService.updateUser(selection.user.id, input);
      else return;

      setSelection(null);
      setResult(undefined);
      setRevision((current) => current + 1);
      toast.success(t(`success.${response.key}`, { defaultValue: response.message }));
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsSaving(false);
    }
  }

  return {
    activeResult: result?.query === query ? result : undefined,
    selection,
    details,
    detailsError,
    isSaving,
    openAction,
    closeAction,
    submitAction,
    resetPassword,
  };
}
