import i18n from "~/i18n";
import { toast } from "sonner";

export class ApiError extends Error {
  constructor(
    public readonly key: string,
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function handleApiError(error: unknown) {
  if (error instanceof ApiError) {
    toast.error(
      i18n.t(`errors.${error.key}`, {
        defaultValue: error.message,
      }),
    );

    return;
  }

  toast.error(i18n.t("errors.unexpectederror"));
}
