import type { QuizResult, Question } from "./quiz-types";
import { getQuizByKey, loadQuestions, loadQuizzes } from "./quiz.service";

const UTF8_BOM = "\uFEFF";
const SPREADSHEET_FORMULA_PATTERN = /^\s*[=+\-@]/;

function sanitizeForSpreadsheet(cell: string): string {
  return SPREADSHEET_FORMULA_PATTERN.test(cell) ? `'${cell}` : cell;
}

function escapeCsvCell(cell: string): string {
  const normalized = sanitizeForSpreadsheet(cell).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (normalized.includes(",") || normalized.includes('"') || normalized.includes("\n")) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

function toCSV(rows: string[][]): string {
  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
}

function getFileTimestamp(date: Date): string {
  return date.toISOString().replace(/:/g, "-").replace(/\..+/, "Z");
}

interface SaveDialogOptions {
  suggestedName: string;
  mimeType: string;
  extension: string;
}

async function trySaveWithDialog(
  payload: BlobPart[],
  options: SaveDialogOptions,
): Promise<"saved" | "cancelled" | "unsupported"> {
  const picker = (
    window as Window & {
      showSaveFilePicker?: (opts: {
        suggestedName?: string;
        types?: Array<{
          description?: string;
          accept?: Record<string, string[]>;
        }>;
      }) => Promise<{
        createWritable: () => Promise<{
          write: (data: Blob) => Promise<void>;
          close: () => Promise<void>;
        }>;
      }>;
    }
  ).showSaveFilePicker;

  if (!picker || !window.isSecureContext) {
    return "unsupported";
  }

  try {
    const handle = await picker({
      suggestedName: options.suggestedName,
      types: [
        {
          description: `${options.extension.toUpperCase()} file`,
          accept: {
            [options.mimeType.split(";")[0]]: [`.${options.extension}`],
          },
        },
      ],
    });
    const writable = await handle.createWritable();
    await writable.write(new Blob(payload, { type: options.mimeType }));
    await writable.close();
    return "saved";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return "cancelled";
    }
    return "unsupported";
  }
}

function triggerDownload(payload: BlobPart[], filename: string, mimeType: string): void {
  const blob = new Blob(payload, { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = filename;
  link.href = url;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

interface QuestionLookup {
  byId: Map<string, Question>;
  orderById: Map<string, number>;
}

function normalizeQuestionText(content: string): string {
  return content.replace(/\s+/g, " ").trim();
}

function getQuestionLookup(questions: Question[]): QuestionLookup {
  const byId = new Map<string, Question>();
  const orderById = new Map<string, number>();
  questions.forEach((question, index) => {
    byId.set(question.id, question);
    orderById.set(question.id, index + 1);
  });
  return { byId, orderById };
}

function formatChoiceAnswer(question: Question, selectedOptionIds: string[]): string {
  const optionTextById = new Map(question.options.map((opt) => [opt.id, opt.text]));
  const selectedTexts = selectedOptionIds
    .map((optionId) => optionTextById.get(optionId))
    .filter((text): text is string => Boolean(text && text.trim()));
  return selectedTexts.length > 0 ? selectedTexts.join("; ") : "(no answer)";
}

function formatCorrectChoiceAnswer(question: Question): string {
  const correctTexts = question.options.filter((opt) => opt.isCorrect).map((opt) => opt.text);
  return correctTexts.length > 0 ? correctTexts.join("; ") : "";
}

export interface ResultsSummary {
  totalResults: number;
  uniqueQuizzes: number;
  averagePercentage: number;
  averageTimeTaken: number;
  totalCorrect: number;
  totalQuestions: number;
}

export function getResultsSummary(results: QuizResult[]): ResultsSummary {
  if (results.length === 0) {
    return {
      totalResults: 0,
      uniqueQuizzes: 0,
      averagePercentage: 0,
      averageTimeTaken: 0,
      totalCorrect: 0,
      totalQuestions: 0,
    };
  }

  const uniqueQuizIds = new Set(results.map((r) => r.quizId));
  const totalPercentage = results.reduce((sum, r) => sum + r.percentage, 0);
  const totalTime = results.reduce((sum, r) => sum + r.timeTaken, 0);
  const totalCorrect = results.reduce((sum, r) => sum + r.correctCount, 0);
  const totalQuestions = results.reduce((sum, r) => sum + r.totalQuestions, 0);

  return {
    totalResults: results.length,
    uniqueQuizzes: uniqueQuizIds.size,
    averagePercentage: totalPercentage / results.length,
    averageTimeTaken: totalTime / results.length,
    totalCorrect,
    totalQuestions,
  };
}

export function downloadCSV(results: QuizResult[]): void {
  if (results.length === 0) return;

  void (async () => {
    const sortedResults = [...results].sort(
      (a, b) => b.completedAt.getTime() - a.completedAt.getTime(),
    );
    const uniqueQuizIds = Array.from(new Set(sortedResults.map((result) => result.quizId)));

    await loadQuizzes();
    const questionLookupsByQuizId = new Map<string, QuestionLookup>();

    await Promise.all(
      uniqueQuizIds.map(async (quizId) => {
        const quiz = getQuizByKey(quizId);
        if (!quiz?.questions_ref) return;
        const questions = await loadQuestions(quiz.questions_ref);
        questionLookupsByQuizId.set(quizId, getQuestionLookup(questions));
      }),
    );

    const summaryHeaders: string[] = [
      "Attempt #",
      "Attempt ID",
      "Quiz ID",
      "Quiz Name",
      "Completed At",
      "Score",
      "Max Score",
      "Percentage",
      "Correct",
      "Incorrect",
      "Total Questions",
      "Time Taken (s)",
      "Avg Time / Question (s)",
    ];
    const detailHeaders: string[] = [
      "Attempt #",
      "Quiz Name",
      "Completed At",
      "Question #",
      "Question ID",
      "Question Type",
      "Result",
      "Your Answer",
      "Correct Answer",
      "Points",
      "Time (s)",
      "Question",
      "Explanation",
    ];

    const summaryRows: string[][] = [];
    const detailRows: string[][] = [];

    sortedResults.forEach((result, attemptIndex) => {
      const attemptNumber = String(attemptIndex + 1);
      const lookup = questionLookupsByQuizId.get(result.quizId);
      const incorrectCount = Math.max(0, result.totalQuestions - result.correctCount);
      const avgTime = result.totalQuestions > 0 ? result.timeTaken / result.totalQuestions : 0;

      summaryRows.push([
        attemptNumber,
        result.id,
        result.quizId,
        result.quizName,
        result.completedAt.toISOString(),
        String(result.score),
        String(result.maxScore),
        `${result.percentage}%`,
        String(result.correctCount),
        String(incorrectCount),
        String(result.totalQuestions),
        String(result.timeTaken),
        avgTime.toFixed(1),
      ]);

      if (result.answers.length === 0) {
        detailRows.push([
          attemptNumber,
          result.quizName,
          result.completedAt.toISOString(),
          "",
          "",
          "",
          "",
          "(no answers)",
          "",
          "",
          "",
          "",
          "",
        ]);
        return;
      }

      const orderedAnswers = [...result.answers].sort((a, b) => {
        const aOrder = lookup?.orderById.get(a.questionId) ?? Number.MAX_SAFE_INTEGER;
        const bOrder = lookup?.orderById.get(b.questionId) ?? Number.MAX_SAFE_INTEGER;
        return aOrder - bOrder;
      });

      orderedAnswers.forEach((answer, index) => {
        const question = lookup?.byId.get(answer.questionId);
        const questionNumber = lookup?.orderById.get(answer.questionId) ?? index + 1;

        const yourAnswer = question
          ? question.type === "text_input"
            ? answer.textAnswer || "(no answer)"
            : formatChoiceAnswer(question, answer.selectedOptions)
          : answer.textAnswer || answer.selectedOptions.join("; ");

        const correctAnswer = question
          ? question.type === "text_input"
            ? question.correctAnswer || ""
            : formatCorrectChoiceAnswer(question)
          : "";

        detailRows.push([
          attemptNumber,
          result.quizName,
          result.completedAt.toISOString(),
          String(questionNumber),
          answer.questionId,
          question ? question.type.replace("_", " ") : "",
          answer.isCorrect ? "Correct" : "Incorrect",
          yourAnswer,
          correctAnswer,
          question ? String(question.points) : "",
          String(answer.timeTaken),
          question ? normalizeQuestionText(question.content) : "",
          question?.explanation || "",
        ]);
      });
    });

    const metadataRows: string[][] = [
      ["Export Name", "Quiz Results Report"],
      ["Generated At", new Date().toISOString()],
      ["Total Attempts", String(sortedResults.length)],
      ["Unique Quizzes", String(uniqueQuizIds.length)],
      [],
      ["ATTEMPT SUMMARY"],
      summaryHeaders,
      ...summaryRows,
      [],
      ["QUESTION DETAILS"],
      detailHeaders,
      ...detailRows,
    ];

    const csvContent = toCSV(metadataRows);
    const payload: BlobPart[] = [UTF8_BOM, csvContent];
    const timestamp = getFileTimestamp(new Date());
    const filename = `quiz_results_${timestamp}.csv`;

    const status = await trySaveWithDialog(payload, {
      suggestedName: filename,
      mimeType: "text/csv;charset=utf-8",
      extension: "csv",
    });
    if (status === "unsupported") {
      triggerDownload(payload, filename, "text/csv;charset=utf-8");
    }
  })();
}

export interface ExportQuizQAOptions {
  result: QuizResult;
  questions: Question[];
  format?: "txt" | "csv" | "json";
  includeExplanations?: boolean;
}

function formatQAText(
  question: Question,
  answer: {
    selectedOptions: string[];
    textAnswer?: string;
    isCorrect: boolean;
    timeTaken: number;
  },
  index: number,
  includeExplanations: boolean,
): string {
  const lines: string[] = [];

  lines.push(`--- Question ${index + 1} ---`);
  lines.push(`Type: ${question.type.replace("_", " ")}`);
  lines.push(`Points: ${question.points}`);
  lines.push(`Result: ${answer.isCorrect ? "✓ Correct" : "✗ Incorrect"}`);
  lines.push(`Time: ${answer.timeTaken}s`);
  lines.push("");
  lines.push(`Q: ${question.content}`);
  lines.push("");

  if (question.type === "text_input") {
    lines.push(`Your Answer: ${answer.textAnswer || "(no answer)"}`);
    if (question.correctAnswer) {
      lines.push(`Correct Answer: ${question.correctAnswer}`);
    }
  } else {
    lines.push("Options:");
    question.options.forEach((opt) => {
      const isSelected = answer.selectedOptions.includes(opt.id);
      const marker = opt.isCorrect ? "[✓]" : "[ ]";
      const selected = isSelected ? " ← Your answer" : "";
      lines.push(`  ${marker} ${opt.text}${selected}`);
    });
  }

  if (includeExplanations && question.explanation) {
    lines.push("");
    lines.push(`Explanation: ${question.explanation}`);
  }

  lines.push("");
  return lines.join("\n");
}

function exportToText(options: ExportQuizQAOptions): string {
  const { result, questions, includeExplanations = true } = options;
  const lines: string[] = [];

  lines.push("═".repeat(50));
  lines.push(`QUIZ RESULTS: ${result.quizName}`);
  lines.push("═".repeat(50));
  lines.push("");
  lines.push(`Score: ${result.score}/${result.maxScore} (${result.percentage}%)`);
  lines.push(`Correct: ${result.correctCount}/${result.totalQuestions}`);
  lines.push(`Time Taken: ${Math.floor(result.timeTaken / 60)}m ${result.timeTaken % 60}s`);
  lines.push(`Completed: ${new Date(result.completedAt).toLocaleString()}`);
  lines.push("");
  lines.push("═".repeat(50));
  lines.push("QUESTIONS & ANSWERS");
  lines.push("═".repeat(50));
  lines.push("");

  result.answers.forEach((answer, index) => {
    const question = questions.find((q) => q.id === answer.questionId);
    if (question) {
      lines.push(formatQAText(question, answer, index, includeExplanations));
    }
  });

  return lines.join("\n");
}

function exportToCSV(options: ExportQuizQAOptions): string {
  const { result, questions, includeExplanations = true } = options;
  const rows: string[][] = [];

  const headers = [
    "Question #",
    "Type",
    "Question",
    "Your Answer",
    "Correct Answer",
    "Result",
    "Points",
    "Time (s)",
  ];
  if (includeExplanations) {
    headers.push("Explanation");
  }
  rows.push(headers);

  result.answers.forEach((answer, index) => {
    const question = questions.find((q) => q.id === answer.questionId);
    if (!question) return;

    const [userAnswer, correctAnswer] =
      question.type === "text_input"
        ? [answer.textAnswer || "", question.correctAnswer || ""]
        : [
            question.options
              .filter((opt) => answer.selectedOptions.includes(opt.id))
              .map((opt) => opt.text)
              .join("; "),
            question.options
              .filter((opt) => opt.isCorrect)
              .map((opt) => opt.text)
              .join("; "),
          ];

    const row = [
      String(index + 1),
      question.type.replace("_", " "),
      question.content.replace(/\n/g, " "),
      userAnswer,
      correctAnswer,
      answer.isCorrect ? "Correct" : "Incorrect",
      String(question.points),
      String(answer.timeTaken),
    ];

    if (includeExplanations) {
      row.push(question.explanation || "");
    }

    rows.push(row);
  });

  return toCSV(rows);
}

function exportToJSON(options: ExportQuizQAOptions): string {
  const { result, questions, includeExplanations = true } = options;

  const exportData = {
    quiz: {
      name: result.quizName,
      completedAt: result.completedAt,
    },
    summary: {
      score: result.score,
      maxScore: result.maxScore,
      percentage: result.percentage,
      correctCount: result.correctCount,
      totalQuestions: result.totalQuestions,
      timeTaken: result.timeTaken,
    },
    questions: result.answers
      .map((answer, index) => {
        const question = questions.find((q) => q.id === answer.questionId);
        if (!question) return null;

        const entry: Record<string, unknown> = {
          number: index + 1,
          type: question.type,
          content: question.content,
          points: question.points,
          isCorrect: answer.isCorrect,
          timeTaken: answer.timeTaken,
        };

        if (question.type === "text_input") {
          entry.userAnswer = answer.textAnswer || "";
          entry.correctAnswer = question.correctAnswer || "";
        } else {
          entry.options = question.options.map((opt) => ({
            text: opt.text,
            isCorrect: opt.isCorrect,
            wasSelected: answer.selectedOptions.includes(opt.id),
          }));
        }

        if (includeExplanations && question.explanation) {
          entry.explanation = question.explanation;
        }

        return entry;
      })
      .filter(Boolean),
  };

  return JSON.stringify(exportData, null, 2);
}

export function exportQuizQA(options: ExportQuizQAOptions): void {
  const { result, format = "txt" } = options;

  let content: string;
  let mimeType: string;
  let extension: string;

  switch (format) {
    case "csv":
      content = exportToCSV(options);
      mimeType = "text/csv;charset=utf-8";
      extension = "csv";
      break;
    case "json":
      content = exportToJSON(options);
      mimeType = "application/json;charset=utf-8";
      extension = "json";
      break;
    case "txt":
    default:
      content = exportToText(options);
      mimeType = "text/plain;charset=utf-8";
      extension = "txt";
      break;
  }

  const payload = format === "csv" ? [UTF8_BOM, content] : [content];
  const safeName = result.quizName.replace(/[^a-z0-9]/gi, "_").toLowerCase();
  const timestamp = getFileTimestamp(new Date(result.completedAt));
  const filename = `quiz_${safeName}_${timestamp}.${extension}`;

  void (async () => {
    const status = await trySaveWithDialog(payload, {
      suggestedName: filename,
      mimeType,
      extension,
    });
    if (status === "unsupported") {
      triggerDownload(payload, filename, mimeType);
    }
  })();
}
