import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { handleApiError } from "~/errors/apiError";
import { authService } from "~/services/authService";

export function useAuth() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function login({ email, password, rememberMe }: LoginInput) {
    if (isLoggingIn) return;

    setIsLoggingIn(true);
    try {
      const response = await authService.login(email, password, rememberMe);
      if (!response.user) throw new Error("Missing user in login response");

      toast.success(t(`success.${response.key}`, { defaultValue: response.message }));
      void navigate("/", { replace: true });
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsLoggingIn(false);
    }
  }

  async function logout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      const response = await authService.logout();
      toast.success(t(`success.${response.key}`, { defaultValue: response.message }));
      await navigate("/login", { replace: true });
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsLoggingOut(false);
    }
  }

  return { login, isLoggingIn, logout, isLoggingOut };
}
