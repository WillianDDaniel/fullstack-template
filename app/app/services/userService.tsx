interface IUserService {
  getUsers(search: string, signal?: AbortSignal): Promise<UsersResponse>;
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
}

export const userService = new UserService();
