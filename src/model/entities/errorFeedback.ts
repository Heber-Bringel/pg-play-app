export type ErrorVisualKind =
  | 'generic'
  | 'connection'
  | 'validation'
  | 'conflict'
  | 'auth'
  | 'storage';

export type ErrorFieldTarget =
  | 'nickname'
  | 'pin'
  | 'teamName'
  | 'columnName'
  | 'general';
