export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string[]> | undefined;

  constructor(status: number, code: string, message: string, fields?: Record<string, string[]>) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }

  static notFound(): AppError {
    return new AppError(404, "NOTE_NOT_FOUND", "Note not found.");
  }

  static conflict(): AppError {
    return new AppError(
      409,
      "NOTE_CONFLICT",
      "This note changed after you opened it. Review the latest version and try again.",
    );
  }
}
