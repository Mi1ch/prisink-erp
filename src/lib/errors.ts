/**
 * Errors whose message is safe to show to the user. Anything else is logged and shown
 * as a generic failure.
 */
export class AppError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, fieldErrors?: Record<string, string[]>) {
    super(message, "VALIDATION", fieldErrors);
  }
}

export class NotFoundError extends AppError {
  constructor(what = "Record") {
    super(`${what} not found.`, "NOT_FOUND");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You don't have permission to do that.") {
    super(message, "FORBIDDEN");
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, "CONFLICT");
  }
}

export class ReadOnlyError extends AppError {
  constructor() {
    super("Your subscription has lapsed, so this business is read-only. Renew to record new transactions.", "READ_ONLY");
  }
}

export class ModuleNotEnabledError extends AppError {
  constructor(moduleName: string) {
    super(`The ${moduleName} module isn't included in your subscription.`, "MODULE_NOT_ENABLED");
  }
}

export class LimitReachedError extends AppError {
  constructor(message: string) {
    super(message, "LIMIT_REACHED");
  }
}
