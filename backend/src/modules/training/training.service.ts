import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../core/prisma/prisma.service";

@Injectable()
export class TrainingService {
  constructor(private prisma: PrismaService) {}

  private toResponseDto(training: any) {
    return {
      ...training,
      related_quiz_ids: training.relatedQuizIds
        ? training.relatedQuizIds.split("|").filter(Boolean)
        : [],
    };
  }

  async create(projectId: string, data: { title: string; description?: string; relatedQuizIds?: string }) {
    const created = await this.prisma.training.create({
      data: {
        projectId,
        title: data.title,
        description: data.description,
        relatedQuizIds: data.relatedQuizIds,
      },
    });
    return this.toResponseDto(created);
  }

  async findAll(projectId: string) {
    const trainings = await this.prisma.training.findMany({
      where: { projectId, deletedAt: null },
      include: {
        lessons: true,
      },
    });
    return trainings.map((t) => this.toResponseDto(t));
  }
}
