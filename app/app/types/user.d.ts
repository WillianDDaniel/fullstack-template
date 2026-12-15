interface User {
  id: string;
  name: string;
  email: string;
  role: "REGULAR" | "MASTER_ADMIN";
  isActive: boolean;
  avatarUrl?: string | null;
  createdAt: Date;
}

type UserListItem = Pick<User, "id" | "name" | "email" | "role">;
type UserDetails = UserListItem & Pick<User, "isActive"> & { createdAt: string };
type UpdateUserInput = Pick<User, "name" | "email">;
type CreateUserInput = UpdateUserInput & { password: string };
type ProfileInput = { name: string; avatarUrl: string | null };

type UsersResponse = {
  users: UserListItem[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
};
