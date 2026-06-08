import { Controller, Get, Post, Body, Req, ForbiddenException } from "@nestjs/common";
import type { Request } from "express";
import { TrainingService } from "./training.service";
import { RequirePermissions } from "../../common/decorators/require-permissions.decorator";

@Controller("api/v1/trainings")
export class TrainingController {
  constructor(private readonly trainingService: TrainingService) {}

  @RequirePermissions("training", "read")
  @Get()
  async findAll(@Req() req: Request) {
    const projectId = req.headers["x-project-id"] as string;
    if (!projectId) throw new ForbiddenException("x-project-id header missing");
    const trainings = await this.trainingService.findAll(projectId);
    return { data: trainings };
  }

  @RequirePermissions("training", "create")
  @Post()
  async create(@Req() req: Request, @Body() body: { title: string; description?: string }) {
    const projectId = req.headers["x-project-id"] as string;
    if (!projectId) throw new ForbiddenException("x-project-id header missing");
    const training = await this.trainingService.create(projectId, body);
    return { data: training };
  }
}
