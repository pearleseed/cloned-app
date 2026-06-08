import type { Question, QuestionOption, QuestionType } from "@/features/quizzes/quiz-types";

export interface QuestionValidationError {
  questionIndex: number;
  field: string;
  message: string;
}

export interface QuestionParseResult {
  questions: Question[];
  errors: QuestionValidationError[];
}

export interface ParseQuestionMarkdownOptions {
  strict?: boolean;
}

const VALID_QUESTION_TYPES: QuestionType[] = ["single_choice", "multiple_choice", "text_input"];

const METADATA_KEY_ALIASES: Record<string, "type" | "points" | "time_limit" | "answer"> = {
  type: "type",
  loai: "type",
  points: "points",
  point: "points",
  diem: "points",
  time_limit: "time_limit",
  timelimit: "time_limit",
  time: "time_limit",
  thoi_gian: "time_limit",
  gioi_han_thoi_gian: "time_limit",
  answer: "answer",
  dap_an: "answer",
  dapan: "answer",
};

const QUESTION_TYPE_ALIASES: Record<string, QuestionType> = {
  single_choice: "single_choice",
  singlechoice: "single_choice",
  single: "single_choice",
  one_choice: "single_choice",
  mot_lua_chon: "single_choice",
  motluachon: "single_choice",
  multiple_choice: "multiple_choice",
  multichoice: "multiple_choice",
  multiple: "multiple_choice",
  multi_choice: "multiple_choice",
  nhieu_lua_chon: "multiple_choice",
  nhieuluachon: "multiple_choice",
  text_input: "text_input",
  textinput: "text_input",
  text: "text_input",
  tu_luan: "text_input",
  tuluan: "text_input",
};

function normalizeLineEndings(content: string): string {
  return content.replace(/\r\n?/g, "\n").replace(/^\uFEFF/, "");
}

function normalizeToken(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\w]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function splitKeyValue(rawLine: string): { key: string; value: string } | null {
  const separatorIndex = rawLine.indexOf(":");
  if (separatorIndex === -1) {
    return null;
  }

  const key = rawLine.slice(0, separatorIndex).trim();
  const value = rawLine.slice(separatorIndex + 1).trim();

  if (!key) {
    return null;
  }

  return { key, value };
}

function parseQuestionHeader(line: string): string | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith("#")) {
    return null;
  }

  const headerText = trimmed.replace(/^#+\s*/, "");
  const normalized = normalizeToken(headerText).replace(/_/g, " ");
  const match = normalized.match(/^(question|cau)\s+(\d+)/i);

  return match?.[2] ?? null;
}

function isExplanationHeading(line: string): boolean {
  if (!line.startsWith("##")) {
    return false;
  }
  const headingText = line.replace(/^#+\s*/, "");
  const normalized = normalizeToken(headingText);
  return normalized === "explanation" || normalized === "giai_thich";
}

function parseQuestionMetadata(lines: string[]): {
  type: QuestionType | null;
  points: number;
  timeLimit?: number;
  answer?: string;
} {
  let type: QuestionType | null = null;
  let points = 10; // default points
  let timeLimit: number | undefined;
  let answer: string | undefined;

  for (const line of lines) {
    const keyValue = splitKeyValue(line);
    if (!keyValue) {
      continue;
    }

    const normalizedKey = normalizeToken(keyValue.key);
    const canonicalKey = METADATA_KEY_ALIASES[normalizedKey];
    if (!canonicalKey) {
      continue;
    }

    if (canonicalKey === "type") {
      const normalizedType = normalizeToken(keyValue.value);
      const canonicalType = QUESTION_TYPE_ALIASES[normalizedType];
      if (canonicalType && VALID_QUESTION_TYPES.includes(canonicalType)) {
        type = canonicalType;
      }
      continue;
    }

    if (canonicalKey === "points") {
      const pointsValue = parseInt(keyValue.value, 10);
      if (!isNaN(pointsValue) && pointsValue > 0) {
        points = pointsValue;
      }
      continue;
    }

    if (canonicalKey === "time_limit") {
      const timeLimitValue = parseInt(keyValue.value, 10);
      if (!isNaN(timeLimitValue) && timeLimitValue > 0) {
        timeLimit = timeLimitValue;
      }
      continue;
    }

    if (canonicalKey === "answer") {
      answer = keyValue.value;
    }
  }

  return { type, points, timeLimit, answer };
}

function parseOptions(lines: string[]): QuestionOption[] {
  const options: QuestionOption[] = [];
  let optionIndex = 0;

  for (const line of lines) {
    const trimmed = line.trim();

    // Match checkbox pattern: - [ ] or - [x]
    const checkboxMatch = trimmed.match(/^-\s*\[([ xX])\]\s*(.+)$/);
    if (checkboxMatch) {
      const isCorrect = checkboxMatch[1].toLowerCase() === "x";
      const text = checkboxMatch[2].trim();

      options.push({
        id: `opt_${optionIndex}`,
        text,
        isCorrect,
      });
      optionIndex++;
    }
  }

  return options;
}

function parseQuestionBlock(
  block: string,
  questionIndex: number,
): { question: Question | null; errors: QuestionValidationError[] } {
  const errors: QuestionValidationError[] = [];
  const lines = block.split("\n");

  // Find the question title line (# Question N or localized equivalent)
  let titleLineIndex = -1;
  let questionId = `q_${questionIndex}`;

  for (let i = 0; i < lines.length; i++) {
    const parsedId = parseQuestionHeader(lines[i]);
    if (parsedId) {
      titleLineIndex = i;
      questionId = `q_${parsedId}`;
      break;
    }
  }

  if (titleLineIndex === -1) {
    errors.push({
      questionIndex,
      field: "title",
      message: 'Question must start with "# Question N" or localized equivalent header',
    });
    return { question: null, errors };
  }

  // Find metadata section (lines after title until empty line or content)
  const metadataLines: string[] = [];
  let contentStartIndex = titleLineIndex + 1;
  let foundMetadata = false;

  for (let i = titleLineIndex + 1; i < lines.length; i++) {
    const line = lines[i].trim();

    // Skip initial empty lines before metadata
    if (line === "" && !foundMetadata) {
      continue;
    }

    // Empty line after metadata marks end of metadata section
    if (line === "" && foundMetadata) {
      contentStartIndex = i + 1; // Skip the empty line
      break;
    }

    // If we hit options or explanation, metadata section is done
    if (line.startsWith("-") || line.startsWith("##")) {
      contentStartIndex = i;
      break;
    }

    // Collect metadata lines (lines with colon)
    if (line.includes(":")) {
      metadataLines.push(lines[i]);
      foundMetadata = true;
    } else if (foundMetadata) {
      // Non-metadata line after we've found metadata (question content starts here)
      contentStartIndex = i;
      break;
    }
  }

  const metadata = parseQuestionMetadata(metadataLines);

  if (!metadata.type) {
    errors.push({
      questionIndex,
      field: "type",
      message: `Question type is required. Must be one of: ${VALID_QUESTION_TYPES.join(", ")}`,
    });
    return { question: null, errors };
  }

  // Find content (question text), options, and explanation
  let content = "";
  const optionLines: string[] = [];
  let explanation = "";
  let inExplanation = false;
  let inOptions = false;

  for (let i = contentStartIndex; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (isExplanationHeading(trimmed)) {
      inExplanation = true;
      inOptions = false;
      continue;
    }

    if (inExplanation) {
      explanation += (explanation ? "\n" : "") + line;
    } else if (trimmed.startsWith("- [")) {
      inOptions = true;
      optionLines.push(line);
    } else if (inOptions && trimmed.startsWith("-")) {
      optionLines.push(line);
    } else if (!inOptions && trimmed !== "") {
      content += (content ? "\n" : "") + line;
    }
  }

  content = content.trim();
  explanation = explanation.trim();

  if (!content) {
    errors.push({
      questionIndex,
      field: "content",
      message: "Question content is required",
    });
    return { question: null, errors };
  }

  // Parse options for choice questions
  const options = parseOptions(optionLines);

  // Validate based on question type
  if (metadata.type === "single_choice" || metadata.type === "multiple_choice") {
    if (options.length < 2) {
      errors.push({
        questionIndex,
        field: "options",
        message: "Choice questions must have at least 2 options",
      });
      return { question: null, errors };
    }

    const correctCount = options.filter((o) => o.isCorrect).length;
    if (correctCount === 0) {
      errors.push({
        questionIndex,
        field: "options",
        message: "At least one option must be marked as correct",
      });
      return { question: null, errors };
    }

    if (metadata.type === "single_choice" && correctCount > 1) {
      errors.push({
        questionIndex,
        field: "options",
        message: "Single choice questions must have exactly one correct answer",
      });
      return { question: null, errors };
    }
  }

  if (metadata.type === "text_input" && !metadata.answer) {
    errors.push({
      questionIndex,
      field: "answer",
      message: 'Text input questions must have an "answer:" field in metadata',
    });
    return { question: null, errors };
  }

  const question: Question = {
    id: questionId,
    type: metadata.type,
    content,
    options: metadata.type === "text_input" ? [] : options,
    correctAnswer: metadata.type === "text_input" ? metadata.answer : undefined,
    explanation: explanation || undefined,
    timeLimit: metadata.timeLimit,
    points: metadata.points,
  };

  return { question, errors };
}

export function parseQuestionMarkdown(
  markdownContent: string,
  options: ParseQuestionMarkdownOptions = {},
): QuestionParseResult {
  const questions: Question[] = [];
  const errors: QuestionValidationError[] = [];
  const strict = options.strict ?? false;

  if (!markdownContent || markdownContent.trim() === "") {
    return { questions, errors };
  }

  const normalizedContent = normalizeLineEndings(markdownContent);

  // Split by question separator (---)
  const blocks = normalizedContent
    .split(/\n\s*---+\s*\n/g)
    .map((b) => b.trim())
    .filter(Boolean);

  for (let i = 0; i < blocks.length; i++) {
    const result = parseQuestionBlock(blocks[i], i + 1);

    if (result.question) {
      questions.push(result.question);
    }

    errors.push(...result.errors);
  }

  if (strict && errors.length > 0) {
    return { questions: [], errors };
  }

  return { questions, errors };
}

export function serializeQuestionMarkdown(questions: Question[]): string {
  if (questions.length === 0) {
    return "";
  }

  const blocks: string[] = [];

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const lines: string[] = [];

    // Question header
    const questionNum = q.id.match(/\d+/)?.[0] || String(i + 1);
    lines.push(`# Question ${questionNum}`);

    // Metadata
    lines.push(`type: ${q.type}`);
    lines.push(`points: ${q.points}`);

    if (q.timeLimit !== undefined) {
      lines.push(`time_limit: ${q.timeLimit}`);
    }

    if (q.type === "text_input" && q.correctAnswer) {
      lines.push(`answer: ${q.correctAnswer}`);
    }

    // Empty line before content
    lines.push("");

    // Question content
    lines.push(q.content);

    // Options for choice questions
    if (q.type !== "text_input" && q.options.length > 0) {
      lines.push("");
      for (const option of q.options) {
        const checkbox = option.isCorrect ? "[x]" : "[ ]";
        lines.push(`- ${checkbox} ${option.text}`);
      }
    }

    // Explanation
    if (q.explanation) {
      lines.push("");
      lines.push("## Explanation");
      lines.push(q.explanation);
    }

    blocks.push(lines.join("\n"));
  }

  return blocks.join("\n\n---\n\n");
}

export function hasQuestionParseErrors(result: QuestionParseResult): boolean {
  return result.errors.length > 0;
}

export function getValidQuestions(result: QuestionParseResult): Question[] {
  return result.questions;
}
