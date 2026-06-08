import { Controller, Get, Post, Body, Req, ForbiddenException, Param } from "@nestjs/common";
import type { Request } from "express";
import { QuizService } from "./quiz.service";
import { RequirePermissions } from "../../common/decorators/require-permissions.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";

@Controller("api/v1/quizzes")
export class QuizController {
  constructor(private readonly quizService: QuizService) {}

  @RequirePermissions("quiz", "read")
  @Get()
  async findAll(@Req() req: Request) {
    const projectId = req.headers["x-project-id"] as string;
    if (!projectId) throw new ForbiddenException("x-project-id header missing");
    const quizzes = await this.quizService.findAll(projectId);
    return { data: quizzes };
  }

  @RequirePermissions("quiz", "create")
  @Post()
  async create(@Req() req: Request, @Body() body: { title: string; description?: string }) {
    const projectId = req.headers["x-project-id"] as string;
    if (!projectId) throw new ForbiddenException("x-project-id header missing");
    const quiz = await this.quizService.create(projectId, body);
    return { data: quiz };
  }

  @RequirePermissions("quiz", "attempt")
  @Post(":id/attempts/submit")
  async submit(
    @Param("id") quizId: string,
    @CurrentUser() user: any,
    @Body() body: {
      answers: { questionId: string; selectedOptionId?: string; textAnswer?: string }[];
    },
  ) {
    const attempt = await this.quizService.submitAttempt(quizId, user.sub, body.answers);
    return { data: attempt };
  }
}
