import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "~/contexts/authContext";
import { authService } from "~/services/authService";
import { userService } from "~/services/userService";

export function useProfile() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState<"profile" | "password" | null>(null);
  const [profileStatus, setProfileStatus] = useState<"saved" | "error">();
  const [passwordError, setPasswordError] = useState<"incorrect" | "request">();

  async function saveProfile(input: ProfileInput) {
    if (!user || pending) return;

    setPending("profile");
    setProfileStatus(undefined);
    try {
      const profile = await userService.updateProfile(input);
      setUser({ ...user, ...profile });
      setProfileStatus("saved");
    } catch {
      setProfileStatus("error");
    } finally {
      setPending(null);
    }
  }

  async function changePassword(input: ChangePasswordInput) {
    if (pending) return;

    setPending("password");
    setPasswordError(undefined);
    try {
      await authService.changePassword(input);
      void navigate("/login", { replace: true });
    } catch (error) {
      const response = error instanceof Error ? error.cause : undefined;
      setPasswordError(response instanceof Response && response.status === 403 ? "incorrect" : "request");
    } finally {
      setPending(null);
    }
  }

  return { user, pending, profileStatus, passwordError, saveProfile, changePassword };
}
