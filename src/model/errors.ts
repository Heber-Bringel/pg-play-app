export type DomainErrorCode =
  | 'VALIDATION'
  | 'AUTH'
  | 'CONNECTION'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'STORAGE'
  | 'UNKNOWN';

export type DomainErrorOptions = {
  code?: DomainErrorCode;
  cause?: unknown;
};

export class DomainError extends Error {
  readonly code?: DomainErrorCode;
  readonly cause?: unknown;

  constructor(message: string, options?: DomainErrorOptions) {
    super(message);
    this.name = 'DomainError';
    this.code = options?.code;
    this.cause = options?.cause;
  }
}

export class ValidationError extends DomainError {
  constructor(message: string, options?: DomainErrorOptions) {
    super(message, { code: options?.code ?? 'VALIDATION', cause: options?.cause });
    this.name = 'ValidationError';
  }
}

export class AuthError extends DomainError {
  constructor(message: string, options?: DomainErrorOptions) {
    super(message, { code: options?.code ?? 'AUTH', cause: options?.cause });
    this.name = 'AuthError';
  }
}

export class DataSourceError extends DomainError {
  constructor(message: string, options?: DomainErrorOptions) {
    super(message, { code: options?.code ?? 'CONNECTION', cause: options?.cause });
    this.name = 'DataSourceError';
  }
}

export class ConflictError extends DomainError {
  constructor(message: string, options?: DomainErrorOptions) {
    super(message, { code: options?.code ?? 'CONFLICT', cause: options?.cause });
    this.name = 'ConflictError';
  }
}
