interface User {
  id: string;
  name: string;
  email: string;
  role: "REGULAR" | "MASTER_ADMIN";
  isActive: boolean;
  createdAt: Date;
}

type UserListItem = Pick<User, "id" | "name" | "email" | "role">;
type UserDetails = UserListItem & Pick<User, "isActive"> & { createdAt: string };
type UpdateUserInput = Pick<User, "name" | "email">;
type CreateUserInput = UpdateUserInput & { password: string };

type UsersResponse = {
  users: UserListItem[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
};
