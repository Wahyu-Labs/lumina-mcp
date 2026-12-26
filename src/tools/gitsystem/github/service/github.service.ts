import { GitHubPRResponse, GitHubReviewResponse } from '../../types/github.types.js';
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
import { githubRepository } from '../repository/github.repository.js';

import { exec, execFile } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const execFileAsync = promisify(execFile);

export async function generateAndPushCommit(
  branch: string,
  message: string,
  files: string[],
  _diffContent?: string,
): Promise<{ success: boolean; stdout: string; stderr: string }> {
  try {
    if (!files || files.length === 0) {
      throw new Error(
        'No files specified to commit. AI must specify explicitly which files to add.',
      );
    }

    // Securely add files
    await execFileAsync('git', ['add', ...files]);

    // Securely commit with message
    const { stdout: commitOut, stderr: commitErr } = await execFileAsync('git', [
      'commit',
      '-m',
      message,
    ]);

    // Securely push to branch
    const { stdout: pushOut, stderr: pushErr } = await execFileAsync('git', [
      'push',
      'origin',
      branch,
    ]);

    return {
      success: true,
      stdout: `${commitOut}\n${pushOut}`.trim(),
      stderr: `${commitErr}\n${pushErr}`.trim(),
    };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to commit and push: ${errorMessage}`, { cause: error });
  }
}

export async function getLocalGitChanges(): Promise<string> {
  try {
    const { stdout: staged } = await execAsync('git diff --staged');
    const { stdout: unstaged } = await execAsync('git diff');
    let output = '';
    if (staged) output += `Staged Changes:\n${staged}\n\n`;
    if (unstaged) output += `Unstaged Changes:\n${unstaged}\n\n`;
    return output || 'No local changes detected.';
  } catch {
    return 'Failed to read local git changes.';
  }
}

export async function createPullRequest(
  repository: string,
  title: string,
  head: string,
  base: string,
  body: string,
): Promise<GitHubPRResponse> {
  return await githubRepository.createPullRequest(repository, title, head, base, body);
}

export async function createMultiplePullRequests(
  pullRequests: Array<{
    repository: string;
    title: string;
    head: string;
    base: string;
    body: string;
  }>,
): Promise<BatchCreatePRSummary<GitHubPRResponse>> {
  return await executeBatchCreatePROperations(pullRequests, (item) =>
    githubRepository.createPullRequest(
      item.repository,
      item.title,
      item.head,
      item.base,
      item.body,
    ),
  );
}

export async function updatePullRequest(
  repository: string,
  pullRequestNumber: number,
  updates: PRUpdatePayload,
): Promise<GitHubPRResponse> {
  return await githubRepository.updatePullRequest(repository, pullRequestNumber, updates);
}

export async function updateMultiplePullRequests(
  updates: Array<{
    repository: string;
    pullRequestNumber: number;
    title?: string;
    body?: string;
  }>,
): Promise<BatchPRSummary<GitHubPRResponse>> {
  return await executeBatchPROperations(updates, (item) =>
    githubRepository.updatePullRequest(item.repository, item.pullRequestNumber, {
      title: item.title,
      body: item.body,
    }),
  );
}

export async function createCodeReview(
  repository: string,
  pullRequestNumber: number,
  event: 'APPROVE' | 'REQUEST_CHANGES' | 'COMMENT',
  body: string,
  comments?: PRReviewComment[],
): Promise<GitHubReviewResponse> {
  return await githubRepository.createCodeReview(
    repository,
    pullRequestNumber,
    event,
    body,
    comments,
  );
}

export async function createMultipleCodeReviews(
  reviews: Array<{
    repository: string;
    pullRequestNumber: number;
    event: 'APPROVE' | 'REQUEST_CHANGES' | 'COMMENT';
    body: string;
    comments?: PRReviewComment[];
  }>,
): Promise<BatchPRSummary<GitHubReviewResponse>> {
  return await executeBatchPROperations(reviews, (item) =>
    githubRepository.createCodeReview(
      item.repository,
      item.pullRequestNumber,
      item.event,
      item.body,
      item.comments,
    ),
  );
}

export async function getPRReviewComments(
  repository: string,
  pullRequestNumber: number,
): Promise<unknown> {
  return await githubRepository.getPRReviewComments(repository, pullRequestNumber);
}

export async function getPullRequestDiff(
  repository: string,
  pullRequestNumber: number,
): Promise<string> {
  return await githubRepository.getPullRequestDiff(repository, pullRequestNumber);
}

export async function getMultiplePullRequestDiffs(
  pullRequests: Array<{
    repository: string;
    pullRequestNumber: number;
  }>,
): Promise<BatchPRSummary<string>> {
  return await executeBatchPROperations(pullRequests, (item) =>
    githubRepository.getPullRequestDiff(item.repository, item.pullRequestNumber),
  );
}

export async function replyToPRComment(
  repository: string,
  pullRequestNumber: number,
  commentId: number,
  body: string,
): Promise<unknown> {
  return await githubRepository.replyToPRComment(repository, pullRequestNumber, commentId, body);
}

export async function resolvePRReviewThread(
  repository: string,
  pullRequestNumber: number,
  commentNodeId: string,
): Promise<unknown> {
  return await githubRepository.resolvePRReviewThread(repository, pullRequestNumber, commentNodeId);
}
