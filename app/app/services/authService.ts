interface IAuthService {
  login(email: string, password: string, rememberMe?: boolean): Promise<AuthResponse>;
  register(input: RegisterInput): Promise<AuthResponse>;
  logout(): Promise<void>;
  me(): Promise<User | null>;
  changePassword(input: ChangePasswordInput): Promise<void>;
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

    if (!response.ok) throw new Error("Login failed", { cause: response });

    return response.json();
  }

  async register(input: RegisterInput): Promise<AuthResponse> {
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(input),
    });

    if (!response.ok) throw new Error("Registration failed", { cause: response });

    return response.json();
  }

  async logout() {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
    });

    if (!response.ok) throw new Error("Logout failed");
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

  async changePassword(input: ChangePasswordInput): Promise<void> {
    const response = await fetch("/api/auth/password", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });

    if (!response.ok) throw new Error("Password change failed", { cause: response });
  }
}

export const authService: IAuthService = new AuthService();
