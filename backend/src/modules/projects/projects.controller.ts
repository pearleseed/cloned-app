import { Controller, Get, Post, Body } from "@nestjs/common";
import { ProjectsService } from "./projects.service";
import { CurrentUser } from "../../common/decorators/current-user.decorator";

@Controller("api/v1/projects")
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  async findAll(@CurrentUser() user: any) {
    const projects = await this.projectsService.findAllForUser(user.sub);
    return { data: projects };
  }

  @Post()
  async create(@CurrentUser() user: any, @Body() body: { name: string; description?: string }) {
    const project = await this.projectsService.create(user.sub, body);
    return { data: project };
  }
}
