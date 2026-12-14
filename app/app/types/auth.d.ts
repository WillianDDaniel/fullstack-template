type LoginInput = { email: string; password: string; rememberMe: boolean };
type RegisterInput = { name: string; email: string; password: string; confirmPassword: string };

type AuthResponse = {
  user?: Pick<User, "id" | "name" | "email">;
  message?: string;
  errors?: Partial<Record<keyof RegisterInput, string[]>>;
};
