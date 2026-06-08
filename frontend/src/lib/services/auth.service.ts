export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  projects?: Project[];
}

export interface Project {
  id: string;
  name: string;
  description?: string | null;
}

export interface LoginResponse {
  accessToken: string;
  user: User;
}

export interface LoginCredentials {
  email: string;
  password?: string;
}

class AuthService {
  private readonly baseUrl = "/api/v1/auth";

  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await fetch(`${this.baseUrl}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "Login failed");
    }

    return response.json();
  }

  // Logout is typically handled on the client by clearing tokens,
  // but if backend invalidation is needed, it goes here.
}

export const authService = new AuthService();
