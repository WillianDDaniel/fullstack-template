import { useState } from "react";
import { useNavigate } from "react-router";
import { authService } from "../services/authService";

export function useLogout() {
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [hasLogoutError, setHasLogoutError] = useState(false);

  async function logout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setHasLogoutError(false);

    try {
      await authService.logout();
      await navigate("/login", { replace: true });
    } catch {
      setHasLogoutError(true);
    } finally {
      setIsLoggingOut(false);
    }
  }

  return { logout, isLoggingOut, hasLogoutError };
}
