interface IUserService {
  getUsers(search: string, signal?: AbortSignal): Promise<UsersResponse>;
  getUser(id: string, signal?: AbortSignal): Promise<UserDetails>;
  updateUser(id: string, input: UpdateUserInput): Promise<void>;
  deleteUser(id: string): Promise<void>;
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

  async deleteUser(id: string): Promise<void> {
    const response = await fetch(`/api/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (!response.ok) throw new Error("Failed to delete user", { cause: response });
  }

}

export const userService = new UserService();
