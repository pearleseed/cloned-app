import { Controller, Get, Post, Body, Req, ForbiddenException } from "@nestjs/common";
import type { Request } from "express";
import { GuideService } from "./guide.service";
import { RequirePermissions } from "../../common/decorators/require-permissions.decorator";

@Controller("api/v1/guides")
export class GuideController {
  constructor(private readonly guideService: GuideService) {}

  @RequirePermissions("guide", "read")
  @Get()
  async findAll(@Req() req: Request) {
    const projectId = req.headers["x-project-id"] as string;
    if (!projectId) throw new ForbiddenException("x-project-id header missing");
    const guides = await this.guideService.findAll(projectId);
    return { data: guides };
  }

  @RequirePermissions("guide", "create")
  @Post()
  async create(@Req() req: Request, @Body() body: { title: string; content: string }) {
    const projectId = req.headers["x-project-id"] as string;
    if (!projectId) throw new ForbiddenException("x-project-id header missing");
    const guide = await this.guideService.create(projectId, body);
    return { data: guide };
  }
}
