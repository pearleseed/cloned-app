import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../core/prisma/prisma.service";

@Injectable()
export class GuideService {
  constructor(private prisma: PrismaService) {}

  async create(projectId: string, data: { title: string; content: string }) {
    return this.prisma.guide.create({
      data: {
        projectId,
        title: data.title,
        content: data.content,
      },
    });
  }

  async findAll(projectId: string) {
    return this.prisma.guide.findMany({
      where: { projectId },
      orderBy: { updatedAt: "desc" },
    });
  }
}
