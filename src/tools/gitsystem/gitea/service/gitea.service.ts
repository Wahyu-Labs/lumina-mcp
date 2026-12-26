import { GiteaPRResponse, GiteaReviewResponse } from '../../types/gitea.types.js';
import {
  BatchCreatePRSummary,
  BatchPRSummary,
  PRReviewComment,
  PRUpdatePayload,
} from '../../types/gitsystem.types.js';
import {
  executeBatchCreatePROperations,
  executeBatchPROperations,
} from '../../utils/batch.util.js';
import { giteaRepository } from '../repository/gitea.repository.js';

export async function createPullRequest(
  repository: string,
  title: string,
  head: string,
  base: string,
  body: string,
  baseUrl?: string,
): Promise<GiteaPRResponse> {
  return await giteaRepository.createPullRequest(repository, title, head, base, body, baseUrl);
}

export async function createMultiplePullRequests(
  pullRequests: Array<{
    repository: string;
    title: string;
    head: string;
    base: string;
    body: string;
    baseUrl?: string;
  }>,
  defaultBaseUrl?: string,
): Promise<BatchCreatePRSummary<GiteaPRResponse>> {
  return await executeBatchCreatePROperations(pullRequests, (item) =>
    giteaRepository.createPullRequest(
      item.repository,
      item.title,
      item.head,
      item.base,
      item.body,
      item.baseUrl ?? defaultBaseUrl,
    ),
  );
}

export async function updatePullRequest(
  repository: string,
  pullRequestNumber: number,
  updates: PRUpdatePayload,
  baseUrl?: string,
): Promise<GiteaPRResponse> {
  return await giteaRepository.updatePullRequest(repository, pullRequestNumber, updates, baseUrl);
}

export async function updateMultiplePullRequests(
  updates: Array<{
    repository: string;
    pullRequestNumber: number;
    title?: string;
    body?: string;
    baseUrl?: string;
  }>,
  defaultBaseUrl?: string,
): Promise<BatchPRSummary<GiteaPRResponse>> {
  return await executeBatchPROperations(updates, (item) =>
    giteaRepository.updatePullRequest(
      item.repository,
      item.pullRequestNumber,
      {
        title: item.title,
        body: item.body,
      },
      item.baseUrl ?? defaultBaseUrl,
    ),
  );
}

export async function getPullRequestDiff(
  repository: string,
  pullRequestNumber: number,
  baseUrl?: string,
): Promise<string> {
  return await giteaRepository.getPullRequestDiff(repository, pullRequestNumber, baseUrl);
}

export async function getMultiplePullRequestDiffs(
  pullRequests: Array<{
    repository: string;
    pullRequestNumber: number;
    baseUrl?: string;
  }>,
  defaultBaseUrl?: string,
): Promise<BatchPRSummary<string>> {
  return await executeBatchPROperations(pullRequests, (item) =>
    giteaRepository.getPullRequestDiff(
      item.repository,
      item.pullRequestNumber,
      item.baseUrl ?? defaultBaseUrl,
    ),
  );
}

export async function createCodeReview(
  repository: string,
  pullRequestNumber: number,
  event: 'APPROVE' | 'REQUEST_CHANGES' | 'COMMENT',
  body: string,
  comments?: PRReviewComment[],
  baseUrl?: string,
): Promise<GiteaReviewResponse> {
  return await giteaRepository.createCodeReview(
    repository,
    pullRequestNumber,
    event,
    body,
    comments,
    baseUrl,
  );
}

export async function createMultipleCodeReviews(
  reviews: Array<{
    repository: string;
    pullRequestNumber: number;
    event: 'APPROVE' | 'REQUEST_CHANGES' | 'COMMENT';
    body: string;
    comments?: PRReviewComment[];
    baseUrl?: string;
  }>,
  defaultBaseUrl?: string,
): Promise<BatchPRSummary<GiteaReviewResponse>> {
  return await executeBatchPROperations(reviews, (item) =>
    giteaRepository.createCodeReview(
      item.repository,
      item.pullRequestNumber,
      item.event,
      item.body,
      item.comments,
      item.baseUrl ?? defaultBaseUrl,
    ),
  );
}

export async function getPRReviewComments(
  repository: string,
  pullRequestNumber: number,
  baseUrl?: string,
): Promise<unknown> {
  return await giteaRepository.getPRReviewComments(repository, pullRequestNumber, baseUrl);
}
