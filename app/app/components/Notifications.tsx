import { useTranslation } from "react-i18next";
import { Toaster } from "sonner";

export function Notifications() {
  const { t } = useTranslation();

  return (
    <Toaster
      theme="dark"
      position="top-center"
      visibleToasts={2}
      duration={5000}
      closeButton
      className="app-toaster"
      containerAriaLabel={t("notifications.label", { defaultValue: "Notifications" })}
      toastOptions={{
        closeButtonAriaLabel: t("notifications.dismiss", { defaultValue: "Dismiss notification" }),
      }}
    />
  );
}
