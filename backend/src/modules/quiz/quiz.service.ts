import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../core/prisma/prisma.service";

@Injectable()
export class QuizService {
  constructor(private prisma: PrismaService) {}

  async create(projectId: string, data: { title: string; description?: string }) {
    return this.prisma.quiz.create({
      data: {
        projectId,
        title: data.title,
        description: data.description,
      },
    });
  }

  async findAll(projectId: string) {
    return this.prisma.quiz.findMany({
      where: { projectId },
      include: { questions: { include: { options: true } } },
    });
  }

  async submitAttempt(
    quizId: string,
    userId: string,
    answers: { questionId: string; selectedOptionId?: string; textAnswer?: string }[],
  ) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: { questions: { include: { options: true } } },
    });

    if (!quiz) throw new Error("Quiz not found");

    let score = 0;
    const answerRecords = [];

    for (const ans of answers) {
      const q = quiz.questions.find((q: any) => q.id === ans.questionId);
      if (!q) continue;

      let isCorrect = false;
      if (q.type === "SINGLE_CHOICE" || q.type === "TRUE_FALSE") {
        const correctOption = q.options.find((o: any) => o.isCorrect);
        if (correctOption && correctOption.id === ans.selectedOptionId) {
          isCorrect = true;
          score += q.points;
        }
      }

      answerRecords.push({
        questionId: ans.questionId,
        selectedOptionId: ans.selectedOptionId,
        textAnswer: ans.textAnswer,
        isCorrect,
      });
    }

    return this.prisma.quizAttempt.create({
      data: {
        quizId,
        userId,
        score,
        endedAt: new Date(),
        answers: {
          create: answerRecords,
        },
      },
    });
  }
}
