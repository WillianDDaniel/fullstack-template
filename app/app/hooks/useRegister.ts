import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { handleApiError } from "~/errors/apiError";
import { authService } from "~/services/authService";

export function useRegister() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isRegistering, setIsRegistering] = useState(false);

  async function register(input: RegisterInput) {
    if (isRegistering) return;

    setIsRegistering(true);
    try {
      const response = await authService.register(input);
      toast.success(t(`success.${response.key}`, { defaultValue: response.message }));
      void navigate("/login", { replace: true });
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsRegistering(false);
    }
  }

  return { register, isRegistering };
}
