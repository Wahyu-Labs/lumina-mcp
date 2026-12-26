import {
  BatchCreatePRResult,
  BatchCreatePRSummary,
  BatchPRResult,
  BatchPRSummary,
} from '../types/gitsystem.types.js';

export async function executeBatchPROperations<
  TItem extends { repository: string; pullRequestNumber: number },
  TResult,
>(
  items: readonly TItem[],
  operation: (item: TItem) => Promise<TResult>,
): Promise<BatchPRSummary<TResult>> {
  const settled = await Promise.allSettled(items.map((item) => operation(item)));

  const results: BatchPRResult<TResult>[] = settled.map((outcome, index) => {
    const item = items[index];
    if (outcome.status === 'fulfilled') {
      return {
        repository: item.repository,
        pullRequestNumber: item.pullRequestNumber,
        success: true,
        data: outcome.value,
      };
    }
    return {
      repository: item.repository,
      pullRequestNumber: item.pullRequestNumber,
      success: false,
      error: outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason),
    };
  });

  const succeeded = results.filter((r) => r.success).length;

  return {
    total: results.length,
    succeeded,
    failed: results.length - succeeded,
    results,
  };
}

export async function executeBatchCreatePROperations<
  TItem extends { repository: string; head: string; base: string; title: string },
  TResult,
>(
  items: readonly TItem[],
  operation: (item: TItem) => Promise<TResult>,
): Promise<BatchCreatePRSummary<TResult>> {
  const settled = await Promise.allSettled(items.map((item) => operation(item)));

  const results: BatchCreatePRResult<TResult>[] = settled.map((outcome, index) => {
    const item = items[index];
    if (outcome.status === 'fulfilled') {
      return {
        repository: item.repository,
        head: item.head,
        base: item.base,
        title: item.title,
        success: true,
        data: outcome.value,
      };
    }
    return {
      repository: item.repository,
      head: item.head,
      base: item.base,
      title: item.title,
      success: false,
      error: outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason),
    };
  });

  const succeeded = results.filter((r) => r.success).length;

  return {
    total: results.length,
    succeeded,
    failed: results.length - succeeded,
    results,
  };
}
