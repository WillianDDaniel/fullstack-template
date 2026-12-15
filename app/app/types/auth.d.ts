type LoginInput = { email: string; password: string; rememberMe: boolean };
type RegisterInput = { name: string; email: string; password: string; confirmPassword: string };

type ChangePasswordInput = { currentPassword: string; newPassword: string };

type ApiMessage = { key: string; message: string };

type AuthResponse = ApiMessage & { user?: Pick<User, "id" | "name" | "email"> };
