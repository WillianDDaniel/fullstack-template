interface User {
  id: string;
  name: string;
  email: string;
  role: "REGULAR" | "MASTER_ADMIN";
  isActive: boolean;
  createdAt: Date;
}

type UsersResponse = {
  users: Pick<User, "name" | "email" | "role">[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
};
