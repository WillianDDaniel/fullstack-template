import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { useAuth } from "~/contexts/authContext";
import { handleApiError } from "~/errors/apiError";
import { authService } from "~/services/authService";
import { userService } from "~/services/userService";

export function useProfile() {
  const { t } = useTranslation();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState<"profile" | "password" | null>(null);

  async function saveProfile(input: ProfileInput) {
    if (!user || pending) return;

    setPending("profile");
    try {
      const response = await userService.updateProfile(input);
      setUser({ ...user, ...response.user });
      toast.success(t(`success.${response.key}`, { defaultValue: response.message }));
    } catch (error) {
      handleApiError(error);
    } finally {
      setPending(null);
    }
  }

  async function changePassword(input: ChangePasswordInput) {
    if (pending) return;

    setPending("password");
    try {
      const response = await authService.changePassword(input);
      toast.success(t(`success.${response.key}`, { defaultValue: response.message }));
      void navigate("/login", { replace: true });
    } catch (error) {
      handleApiError(error);
    } finally {
      setPending(null);
    }
  }

  return { user, pending, saveProfile, changePassword };
}
