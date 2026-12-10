import type {
  ErrorFieldTarget,
  ErrorVisualKind,
} from '@/model/entities/errorFeedback';

export type DomainErrorCode =
  | 'VALIDATION'
  | 'AUTH'
  | 'CONNECTION'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'ROOM_FINISHED'
  | 'DUPLICATE_NICKNAME'
  | 'WRONG_GAME'
  | 'PLAYER_KICKED'
  | 'STORAGE'
  | 'TIMEOUT'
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
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'DomainError';
    this.code = options?.code;
    this.cause = options?.cause;
  }
}

export class ValidationError extends DomainError {
  constructor(message: string, options?: DomainErrorOptions) {
    super(message, {
      code: options?.code ?? 'VALIDATION',
      cause: options?.cause,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'ValidationError';
  }
}

export class AuthError extends DomainError {
  constructor(message: string, options?: DomainErrorOptions) {
    super(message, { code: options?.code ?? 'AUTH', cause: options?.cause });
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'AuthError';
  }
}

export class DataSourceError extends DomainError {
  constructor(message: string, options?: DomainErrorOptions) {
    super(message, {
      code: options?.code ?? 'UNKNOWN',
      cause: options?.cause,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'DataSourceError';
  }
}

export class ConflictError extends DomainError {
  constructor(message: string, options?: DomainErrorOptions) {
    super(message, {
      code: options?.code ?? 'CONFLICT',
      cause: options?.cause,
    });
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'ConflictError';
  }
}

export class TimeoutError extends DataSourceError {
  constructor(
    message = 'O servidor demorou para responder. Verifique sua internet e tente novamente.',
    options?: DomainErrorOptions
  ) {
    super(message, { code: options?.code ?? 'TIMEOUT', cause: options?.cause });
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'TimeoutError';
  }
}

export function toErrorVisualKind(err: unknown): ErrorVisualKind {
  if (!(err instanceof DomainError)) {
    return 'generic';
  }
  switch (err.code) {
    case 'CONNECTION':
    case 'TIMEOUT':
      return 'connection';
    case 'VALIDATION':
    case 'NOT_FOUND':
      return 'validation';
    case 'CONFLICT':
    case 'ROOM_FINISHED':
    case 'DUPLICATE_NICKNAME':
    case 'WRONG_GAME':
      return 'conflict';
    case 'AUTH':
    case 'PLAYER_KICKED':
      return 'auth';
    case 'STORAGE':
      return 'storage';
    default:
      if (err instanceof ValidationError) return 'validation';
      if (err instanceof ConflictError) return 'conflict';
      if (err instanceof AuthError) return 'auth';
      return 'generic';
  }
}

export function toMultiplayerFieldTarget(err: unknown): ErrorFieldTarget {
  if (!(err instanceof DomainError)) {
    return 'general';
  }
  if (err.code === 'DUPLICATE_NICKNAME') {
    return 'nickname';
  }
  if (err.code === 'WRONG_GAME' || err.code === 'NOT_FOUND') {
    return 'pin';
  }
  const msg = err.message.toLowerCase();
  if (err instanceof ValidationError || err instanceof ConflictError) {
    if (msg.includes('apelido')) {
      return 'nickname';
    }
    if (msg.includes('pin') || msg.includes('código')) {
      return 'pin';
    }
  }
  return 'general';
}
