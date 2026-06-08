export interface SystemSummary {
  users: number;
  projects: number;
  trainings: number;
  quizzes: number;
  guides: number;
}

export interface ProjectSummary {
  members: number;
  trainings: number;
  quizzes: number;
  guides: number;
}

export interface UserSummary {
  assignedTrainings: number;
  completedLessons: number;
  quizAttempts: number;
}

class AnalyticsService {
  private readonly baseUrl = "/api/v1/analytics";

  private async fetchWithAuth(url: string, projectId?: string) {
    const token = localStorage.getItem("accessToken");
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(projectId ? { "x-project-id": projectId } : {}),
    };

    const response = await fetch(url, { headers });

    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}`);
    }

    return response.json();
  }

  async getSystemSummary(): Promise<{ data: SystemSummary }> {
    return this.fetchWithAuth(`${this.baseUrl}/system`);
  }

  async getProjectSummary(projectId: string): Promise<{ data: ProjectSummary }> {
    return this.fetchWithAuth(`${this.baseUrl}/project`, projectId);
  }

  async getUserSummary(): Promise<{ data: UserSummary }> {
    return this.fetchWithAuth(`${this.baseUrl}/user/me`);
  }
}

export const analyticsService = new AnalyticsService();
