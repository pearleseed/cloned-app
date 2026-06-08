import {
  REQUIRED_FIELDS,
  VALID_STATUSES,
  VALID_QUIZ_DIFFICULTIES,
} from "../schemas/content.schema";

export interface ValidationError {
  row: number;
  field: string;
  message: string;
  value?: unknown;
  expected?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: string[];
}

// ISO 8601 date format regex
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})?)?$/;
// Simple date format YYYY-MM-DD
const SIMPLE_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
// URL regex
const URL_REGEX = /^(https?:\/\/|data:|file:\/\/|[A-Za-z]:\\|\\\\|\/)/;
// unique_key format: lowercase, numbers, hyphens
const UNIQUE_KEY_REGEX = /^[a-z0-9-]+$/;

export class ContentValidator {
  validateContent(
    data: Record<string, any>[],
    contentType: keyof typeof REQUIRED_FIELDS,
    rowOffset: number = 2,
  ): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: string[] = [];

    // Get required fields based on content type
    const requiredFields = this.getRequiredFields(contentType);

    data.forEach((row, index) => {
      const rowNum = index + rowOffset;

      // Check required fields
      requiredFields.forEach((field) => {
        if (!this.hasValue(row[field])) {
          errors.push({
            row: rowNum,
            field,
            message: `Trường bắt buộc '${field}' bị thiếu hoặc rỗng`,
            value: row[field],
            expected: "Giá trị không rỗng",
          });
        }
      });

      // Validate specific field types based on content type
      this.validateFieldTypes(row, contentType, rowNum, errors, warnings);
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  private getRequiredFields(contentType: string): string[] {
    const skipBase = contentType === "category" || contentType === "tag" || contentType === "quiz";
    let baseFields: string[] = [];
    if (!skipBase) {
      baseFields = [...(REQUIRED_FIELDS.base || [])];
    }
    return [...baseFields, ...(REQUIRED_FIELDS[contentType] || [])];
  }

  private hasValue(value: any): boolean {
    if (value === undefined || value === null) return false;
    if (typeof value === "string" && value.trim() === "") return false;
    return true;
  }

  private validateFieldTypes(
    row: Record<string, any>,
    contentType: string,
    rowNum: number,
    errors: ValidationError[],
    warnings: string[],
  ): void {
    // Common validations
    this.validateCommonFields(row, rowNum, errors, warnings);

    // Content-type specific validations
    switch (contentType) {
      case "guide":
        this.validateGuide(row, rowNum, errors, warnings);
        break;
      case "quiz":
        this.validateQuiz(row, rowNum, errors, warnings);
        break;
      case "training":
        this.validateTraining(row, rowNum, errors, warnings);
        break;
      case "category":
        this.validateCategory(row, rowNum, errors, warnings);
        break;
      case "tag":
        this.validateTag(row, rowNum, errors, warnings);
        break;
    }
  }

  private validateCommonFields(
    row: Record<string, any>,
    rowNum: number,
    errors: ValidationError[],
    warnings: string[],
  ): void {
    // Validate id (must be positive integer)
    if (row.id !== undefined) {
      const id = Number(row.id);
      if (!Number.isInteger(id) || id <= 0) {
        errors.push({
          row: rowNum,
          field: "id",
          message: `ID phải là số nguyên dương, nhận được: '${row.id}'`,
          value: row.id,
          expected: "Số nguyên dương (1, 2, 3, ...)",
        });
      }
    }

    // Validate unique_key format
    if (row.unique_key && !UNIQUE_KEY_REGEX.test(row.unique_key)) {
      errors.push({
        row: rowNum,
        field: "unique_key",
        message: `unique_key '${row.unique_key}' không đúng format`,
        value: row.unique_key,
        expected: "Chữ thường, số và dấu gạch ngang (vd: my-unique-key)",
      });
    }

    // Validate status
    if (row.status && !VALID_STATUSES.includes(row.status as any)) {
      errors.push({
        row: rowNum,
        field: "status",
        message: `Status '${row.status}' không hợp lệ`,
        value: row.status,
        expected: VALID_STATUSES.join(", "),
      });
    }

    // Validate updated_at date format
    if (row.updated_at) {
      if (!SIMPLE_DATE_REGEX.test(row.updated_at) && !ISO_DATE_REGEX.test(row.updated_at)) {
        errors.push({
          row: rowNum,
          field: "updated_at",
          message: `Ngày '${row.updated_at}' không đúng format`,
          value: row.updated_at,
          expected: "YYYY-MM-DD hoặc YYYY-MM-DDTHH:mm:ssZ",
        });
      }
    }

    // Validate image URL format
    if (row.image && !URL_REGEX.test(row.image)) {
      warnings.push(`Row ${rowNum}: Trường 'image' có thể không phải URL hợp lệ: '${row.image}'`);
    }
  }

  private validateLocalizedName(
    row: Record<string, any>,
    rowNum: number,
    errors: ValidationError[],
    label: string,
  ): void {
    if (!row.name_en && !row.name_jp) {
      errors.push({
        row: rowNum,
        field: "name_en/name_jp",
        message: "Phải có ít nhất name_en hoặc name_jp",
        expected: label,
      });
    }
  }

  private validateEnum(
    row: Record<string, any>,
    field: string,
    validValues: readonly string[],
    rowNum: number,
    errors: ValidationError[],
  ): void {
    if (row[field] && !validValues.includes(row[field])) {
      errors.push({
        row: rowNum,
        field,
        message: `${field} '${row[field]}' không hợp lệ`,
        value: row[field],
        expected: validValues.join(", "),
      });
    }
  }

  private validatePositiveInt(
    row: Record<string, any>,
    field: string,
    rowNum: number,
    errors: ValidationError[],
    aliases: string[] = [],
  ): void {
    const resolvedValue = row[field] !== undefined && row[field] !== "" ? row[field] : null;
    let finalValue = resolvedValue;
    let finalField = field;

    if (resolvedValue === null) {
      for (const alias of aliases) {
        if (row[alias] !== undefined && row[alias] !== "") {
          finalValue = row[alias];
          finalField = alias;
          break;
        }
      }
    }

    if (finalValue !== null) {
      const num = Number(finalValue);
      if (!Number.isInteger(num) || num <= 0) {
        errors.push({
          row: rowNum,
          field: finalField,
          message: `${finalField} phải là số nguyên dương, nhận được: '${finalValue}'`,
          value: finalValue,
          expected: "Số nguyên dương (vd: 100, 200)",
        });
      }
    }
  }

  private validateNonNegativeInt(
    row: Record<string, any>,
    field: string,
    rowNum: number,
    errors: ValidationError[],
  ): void {
    if (row[field] !== undefined && row[field] !== "") {
      const num = Number(row[field]);
      if (!Number.isInteger(num) || num < 0) {
        errors.push({
          row: rowNum,
          field,
          message: `${field} phải là số nguyên không âm, nhận được: '${row[field]}'`,
          value: row[field],
          expected: "Số nguyên không âm (vd: 0, 1, 2)",
        });
      }
    }
  }

  private validateContentRef(
    row: Record<string, any>,
    field: string,
    rowNum: number,
    warnings: string[],
  ): void {
    if (row[field] && !row[field].endsWith(".md")) {
      warnings.push(`Row ${rowNum}: ${field} '${row[field]}' nên là file .md`);
    }
  }

  private validateGuide(
    row: Record<string, any>,
    rowNum: number,
    _errors: ValidationError[],
    warnings: string[],
  ): void {
    this.validateContentRef(row, "content_ref", rowNum, warnings);
    if (row.read_time && !/^\d+\s*(min|minutes?|phút)$/i.test(row.read_time)) {
      warnings.push(
        `Row ${rowNum}: read_time '${row.read_time}' nên theo format '## min' (vd: 10 min)`,
      );
    }
    this.validateArrayField(row, "topics", rowNum, warnings);
  }

  private validateQuiz(
    row: Record<string, any>,
    rowNum: number,
    errors: ValidationError[],
    warnings: string[],
  ): void {
    this.validateEnum(row, "difficulty", VALID_QUIZ_DIFFICULTIES, rowNum, errors);
    this.validateNonNegativeInt(row, "time_limit", rowNum, errors);
    this.validatePositiveInt(row, "question_count", rowNum, errors);
    this.validateContentRef(row, "questions_ref", rowNum, warnings);
  }

  private validateTraining(
    row: Record<string, any>,
    rowNum: number,
    errors: ValidationError[],
    warnings: string[],
  ): void {
    this.validatePositiveInt(row, "day", rowNum, errors);
    this.validateContentRef(row, "content_ref", rowNum, warnings);
    this.validateArrayField(row, "related_guide_ids", rowNum, warnings);
    this.validateArrayField(row, "related_quiz_ids", rowNum, warnings);
  }

  private validateCategory(
    row: Record<string, any>,
    rowNum: number,
    errors: ValidationError[],
    _warnings: string[],
  ): void {
    this.validateNonNegativeInt(row, "order", rowNum, errors);
    this.validateLocalizedName(row, rowNum, errors, "Tên danh mục");
  }

  private validateTag(
    row: Record<string, any>,
    rowNum: number,
    errors: ValidationError[],
    _warnings: string[],
  ): void {
    this.validateNonNegativeInt(row, "usage_count", rowNum, errors);
    this.validateLocalizedName(row, rowNum, errors, "Tên tag");
  }

  private validateArrayField(
    row: Record<string, any>,
    field: string,
    rowNum: number,
    warnings: string[],
  ): void {
    if (!row[field]) return;
    const value = String(row[field]);
    if (value.includes(",") && !value.includes("|")) {
      warnings.push(`Row ${rowNum}: ${field} có thể dùng sai dấu phân cách. Dùng '|' thay vì ','`);
    }
  }

  validateRelatedIds(
    data: Record<string, any>[],
    allIds: Set<string>,
    rowOffset: number = 2,
  ): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: string[] = [];

    data.forEach((row, index) => {
      const rowNum = index + rowOffset;
      if (row.related_ids) {
        const ids = String(row.related_ids)
          .split("|")
          .map((s) => s.trim())
          .filter(Boolean);
        ids.forEach((id) => {
          if (!allIds.has(id)) {
            warnings.push(`Row ${rowNum}: related_id '${id}' không tồn tại`);
          }
        });
      }
    });

    return { isValid: true, errors, warnings };
  }
}
