interface User {
  id: string;
  name: string;
  email: string;
  role: "REGULAR" | "MASTER_ADMIN";
  isActive: boolean;
  createdAt: Date;
}
