import { ApiError } from "~/errors/apiError";

interface IAuthService {
  login(email: string, password: string, rememberMe?: boolean): Promise<AuthResponse>;
  register(input: RegisterInput): Promise<ApiMessage>;
  logout(): Promise<ApiMessage>;
  me(): Promise<User | null>;
  changePassword(input: ChangePasswordInput): Promise<ApiMessage>;
}

class AuthService implements IAuthService {

  async login(email: string, password: string, rememberMe = false): Promise<AuthResponse> {
    const input: LoginInput = { email, password, rememberMe };
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new ApiError(data?.key ?? "unexpectederror", response.status, data?.message ?? "Unexpected error");
    }

    return response.json();
  }

  async register(input: RegisterInput): Promise<ApiMessage> {
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new ApiError(data?.key ?? "unexpectederror", response.status, data?.message ?? "Unexpected error");
    }

    return response.json();
  }

  async logout(): Promise<ApiMessage> {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new ApiError(data?.key ?? "unexpectederror", response.status, data?.message ?? "Unexpected error");
    }

    return response.json();
  }

  async me(): Promise<User | null> {
    const response = await fetch("/api/auth/me", {
      method: "GET",
      credentials: "include",
    });

    if (!response.ok) return null;

    const { user }: { user: User } = await response.json();
    return user;
  }

  async changePassword(input: ChangePasswordInput): Promise<ApiMessage> {
    const response = await fetch("/api/auth/password", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new ApiError(data?.key ?? "unexpectederror", response.status, data?.message ?? "Unexpected error");
    }

    return response.json();
  }
}

export const authService: IAuthService = new AuthService();
