import { Controller, Get, Req, ForbiddenException } from "@nestjs/common";
import type { Request } from "express";
import { AnalyticsService } from "./analytics.service";
import { RequirePermissions } from "../../common/decorators/require-permissions.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { PrismaService } from "../../core/prisma/prisma.service";

@Controller("api/v1/analytics")
export class AnalyticsController {
  constructor(
    private readonly analyticsService: AnalyticsService,
    private prisma: PrismaService,
  ) {}

  @Get("system")
  async getSystemSummary(@CurrentUser() user: any) {
    const dbUser = await this.prisma.user.findUnique({ where: { id: user.sub } });
    if (dbUser?.globalRole !== "SUPER_ADMIN") {
      throw new ForbiddenException("Super admin only");
    }
    return { data: await this.analyticsService.getSystemSummary() };
  }

  @RequirePermissions("analytics", "read")
  @Get("project")
  async getProjectSummary(@Req() req: Request) {
    const projectId = req.headers["x-project-id"] as string;
    if (!projectId) throw new ForbiddenException("x-project-id header missing");
    return { data: await this.analyticsService.getProjectSummary(projectId) };
  }

  @Get("user/me")
  async getUserSummary(@CurrentUser() user: any) {
    return { data: await this.analyticsService.getUserSummary(user.sub) };
  }
}
