import { ApiError } from "~/errors/apiError";

interface IUserService {
  getUsers(search: string, signal?: AbortSignal): Promise<UsersResponse>;
  createUser(input: CreateUserInput): Promise<ApiMessage>;
  getUser(id: string, signal?: AbortSignal): Promise<UserDetails>;
  updateUser(id: string, input: UpdateUserInput): Promise<ApiMessage>;
  resetPassword(id: string): Promise<string>;
  deleteUser(id: string): Promise<ApiMessage>;
  updateProfile(input: ProfileInput): Promise<ApiMessage & { user: ProfileInput }>;
}

class UserService implements IUserService {

  async getUsers(search: string, signal?: AbortSignal): Promise<UsersResponse> {
    const query = new URLSearchParams(search).toString();
    const response = await fetch(`/api/users${query ? `?${query}` : ""}`, {
      method: "GET",
      credentials: "include",
      signal,
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new ApiError(data?.key ?? "unexpectederror", response.status, data?.message ?? "Unexpected error");
    }

    return response.json();
  }

  async createUser(input: CreateUserInput): Promise<ApiMessage> {
    const response = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new ApiError(data?.key ?? "unexpectederror", response.status, data?.message ?? "Unexpected error");
    }

    return response.json();
  }

  async getUser(id: string, signal?: AbortSignal): Promise<UserDetails> {
    const response = await fetch(`/api/users/${encodeURIComponent(id)}`, {
      credentials: "include",
      signal,
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new ApiError(data?.key ?? "unexpectederror", response.status, data?.message ?? "Unexpected error");
    }

    const data: { user: UserDetails } = await response.json();
    return data.user;
  }

  async updateUser(id: string, input: UpdateUserInput): Promise<ApiMessage> {
    const response = await fetch(`/api/users/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new ApiError(data?.key ?? "unexpectederror", response.status, data?.message ?? "Unexpected error");
    }

    return response.json();
  }

  async resetPassword(id: string): Promise<string> {
    const response = await fetch(`/api/users/${encodeURIComponent(id)}/reset-password`, {
      method: "POST",
      credentials: "include",
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new ApiError(data?.key ?? "unexpectederror", response.status, data?.message ?? "Unexpected error");
    }

    const data: { password: string } = await response.json();
    return data.password;
  }

  async deleteUser(id: string): Promise<ApiMessage> {
    const response = await fetch(`/api/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new ApiError(data?.key ?? "unexpectederror", response.status, data?.message ?? "Unexpected error");
    }

    return response.json();
  }

  async updateProfile(input: ProfileInput): Promise<ApiMessage & { user: ProfileInput }> {
    const response = await fetch("/api/users/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new ApiError(data?.key ?? "unexpectederror", response.status, data?.message ?? "Unexpected error");
    }

    return response.json();
  }
}

export const userService = new UserService();
