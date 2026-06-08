import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../core/prisma/prisma.service";

@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService) {}

  async findAllForUser(userId: string) {
    return this.prisma.project.findMany({
      where: {
        members: {
          some: { userId },
        },
        deletedAt: null,
      },
    });
  }

  async create(userId: string, data: { name: string; description?: string }) {
    return this.prisma.$transaction(async (tx: any) => {
      const project = await tx.project.create({
        data: {
          name: data.name,
          description: data.description,
        },
      });

      let adminRole = await tx.role.findUnique({ where: { name: "PROJECT_ADMIN" } });
      if (!adminRole) {
        adminRole = await tx.role.create({ data: { name: "PROJECT_ADMIN" } });
      }

      await tx.projectMember.create({
        data: {
          userId,
          projectId: project.id,
          roleId: adminRole.id,
        },
      });

      return project;
    });
  }
}
