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
    return new AppError(404, "ITEM_NOT_FOUND", "Item not found.");
  }

  static conflict(): AppError {
    return new AppError(
      409,
      "ITEM_CONFLICT",
      "This item changed after you opened it. Review the latest version and try again.",
    );
  }

  static notificationNotFound(): AppError {
    return new AppError(404, "NOTIFICATION_NOT_FOUND", "Notification not found.");
  }
}
