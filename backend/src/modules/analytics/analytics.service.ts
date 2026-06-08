import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../core/prisma/prisma.service";

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getSystemSummary() {
    const [users, projects, trainings, quizzes, guides] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.project.count(),
      this.prisma.training.count(),
      this.prisma.quiz.count(),
      this.prisma.guide.count(),
    ]);

    return { users, projects, trainings, quizzes, guides };
  }

  async getProjectSummary(projectId: string) {
    const [members, trainings, quizzes, guides] = await Promise.all([
      this.prisma.projectMember.count({ where: { projectId } }),
      this.prisma.training.count({ where: { projectId } }),
      this.prisma.quiz.count({ where: { projectId } }),
      this.prisma.guide.count({ where: { projectId } }),
    ]);

    return { members, trainings, quizzes, guides };
  }

  async getUserSummary(userId: string) {
    const [assignedTrainings, completedLessons, quizAttempts] = await Promise.all([
      this.prisma.training.count({
        where: { project: { members: { some: { userId } } } },
      }),
      this.prisma.lessonProgress.count({ where: { userId, isCompleted: true } }),
      this.prisma.quizAttempt.count({ where: { userId } }),
    ]);

    return { assignedTrainings, completedLessons, quizAttempts };
  }
}
