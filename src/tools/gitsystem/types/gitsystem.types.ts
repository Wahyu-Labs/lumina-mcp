export interface PRReviewComment {
  path: string;
  line: number;
  side?: 'LEFT' | 'RIGHT';
  body: string;
}

export interface PRUpdatePayload {
  title?: string;
  body?: string;
}

export interface BatchPRResult<T> {
  repository: string;
  pullRequestNumber: number;
  success: boolean;
  data?: T;
  error?: string;
}

export interface BatchPRSummary<T> {
  total: number;
  succeeded: number;
  failed: number;
  results: BatchPRResult<T>[];
}

export interface BatchCreatePRResult<T> {
  repository: string;
  head: string;
  base: string;
  title: string;
  success: boolean;
  data?: T;
  error?: string;
}

export interface BatchCreatePRSummary<T> {
  total: number;
  succeeded: number;
  failed: number;
  results: BatchCreatePRResult<T>[];
}
