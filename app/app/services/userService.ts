interface IUserService {
  getUsers(search: string, signal?: AbortSignal): Promise<UsersResponse>;
  createUser(input: CreateUserInput): Promise<void>;
  getUser(id: string, signal?: AbortSignal): Promise<UserDetails>;
  updateUser(id: string, input: UpdateUserInput): Promise<void>;
  resetPassword(id: string): Promise<string>;
  deleteUser(id: string): Promise<void>;
  updateProfile(input: ProfileInput): Promise<ProfileInput>;
}

class UserService implements IUserService {
  async getUsers(search: string, signal?: AbortSignal): Promise<UsersResponse> {
    const query = new URLSearchParams(search).toString();
    const response = await fetch(`/api/users${query ? `?${query}` : ""}`, {
      method: "GET",
      credentials: "include",
      signal,
    });

    if (!response.ok) throw new Error("Failed to fetch users", { cause: response });

    return response.json();
  }
  async createUser(input: CreateUserInput): Promise<void> {
    const response = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });

    if (!response.ok) throw new Error("Failed to create user", { cause: response });
  }

  async getUser(id: string, signal?: AbortSignal): Promise<UserDetails> {
    const response = await fetch(`/api/users/${encodeURIComponent(id)}`, {
      credentials: "include",
      signal,
    });

    if (!response.ok) throw new Error("Failed to fetch user", { cause: response });

    const data: { user: UserDetails } = await response.json();
    return data.user;
  }

  async updateUser(id: string, input: UpdateUserInput): Promise<void> {
    const response = await fetch(`/api/users/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });

    if (!response.ok) throw new Error("Failed to update user", { cause: response });
  }

  async resetPassword(id: string): Promise<string> {
    const response = await fetch(`/api/users/${encodeURIComponent(id)}/reset-password`, {
      method: "POST",
      credentials: "include",
    });

    if (!response.ok) throw new Error("Failed to reset password", { cause: response });

    const data: { password: string } = await response.json();
    return data.password;
  }

  async deleteUser(id: string): Promise<void> {
    const response = await fetch(`/api/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (!response.ok) throw new Error("Failed to delete user", { cause: response });
  }

  async updateProfile(input: ProfileInput): Promise<ProfileInput> {
    const response = await fetch("/api/users/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });

    if (!response.ok) throw new Error("Profile update failed", { cause: response });

    const data: { user: ProfileInput } = await response.json();
    return data.user;
  }

}

export const userService = new UserService();
