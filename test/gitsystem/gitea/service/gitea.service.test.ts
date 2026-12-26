import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockGiteaRepository } = vi.hoisted(() => ({
  mockGiteaRepository: {
    createPullRequest: vi.fn(),
    updatePullRequest: vi.fn(),
    getPullRequestDiff: vi.fn(),
    createCodeReview: vi.fn(),
    getPRReviewComments: vi.fn(),
  },
}));

vi.mock('../../../../src/tools/gitsystem/gitea/repository/gitea.repository.js', () => ({
  giteaRepository: mockGiteaRepository,
}));

import {
  createPullRequest,
  createMultiplePullRequests,
  updatePullRequest,
  updateMultiplePullRequests,
  getPullRequestDiff,
  getMultiplePullRequestDiffs,
  createCodeReview,
  createMultipleCodeReviews,
  getPRReviewComments,
} from '../../../../src/tools/gitsystem/gitea/service/gitea.service.js';

describe('Gitea Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should proxy createPullRequest to giteaRepository with baseUrl', async () => {
    mockGiteaRepository.createPullRequest.mockResolvedValueOnce({ id: 1 });
    const result = await createPullRequest(
      'owner/repo',
      'title',
      'head',
      'base',
      'body',
      'https://git.internal',
    );
    expect(mockGiteaRepository.createPullRequest).toHaveBeenCalledWith(
      'owner/repo',
      'title',
      'head',
      'base',
      'body',
      'https://git.internal',
    );
    expect(result).toEqual({ id: 1 });
  });

  it('should proxy getPullRequestDiff to giteaRepository', async () => {
    mockGiteaRepository.getPullRequestDiff.mockResolvedValueOnce('diff');
    const result = await getPullRequestDiff('owner/repo', 42);
    expect(mockGiteaRepository.getPullRequestDiff).toHaveBeenCalledWith(
      'owner/repo',
      42,
      undefined,
    );
    expect(result).toBe('diff');
  });

  it('should proxy createCodeReview to giteaRepository', async () => {
    mockGiteaRepository.createCodeReview.mockResolvedValueOnce({ id: 2 });
    const result = await createCodeReview('owner/repo', 42, 'APPROVE', 'body', []);
    expect(mockGiteaRepository.createCodeReview).toHaveBeenCalledWith(
      'owner/repo',
      42,
      'APPROVE',
      'body',
      [],
      undefined,
    );
    expect(result).toEqual({ id: 2 });
  });

  it('should proxy getPRReviewComments to giteaRepository', async () => {
    mockGiteaRepository.getPRReviewComments.mockResolvedValueOnce({ reviews: [], comments: [] });
    const result = await getPRReviewComments('owner/repo', 42);
    expect(mockGiteaRepository.getPRReviewComments).toHaveBeenCalledWith(
      'owner/repo',
      42,
      undefined,
    );
    expect(result).toEqual({ reviews: [], comments: [] });
  });

  it('should proxy updatePullRequest to giteaRepository with baseUrl', async () => {
    mockGiteaRepository.updatePullRequest.mockResolvedValueOnce({ id: 5, number: 42 });
    const result = await updatePullRequest(
      'owner/repo',
      42,
      { title: 'New', body: 'Updated' },
      'https://git.internal',
    );
    expect(mockGiteaRepository.updatePullRequest).toHaveBeenCalledWith(
      'owner/repo',
      42,
      { title: 'New', body: 'Updated' },
      'https://git.internal',
    );
    expect(result).toEqual({ id: 5, number: 42 });
  });

  it('should use defaultBaseUrl when item baseUrl is omitted in createMultipleCodeReviews', async () => {
    mockGiteaRepository.createCodeReview
      .mockResolvedValueOnce({ id: 1, state: 'APPROVED' })
      .mockRejectedValueOnce(new Error('Gitea 500'));

    const summary = await createMultipleCodeReviews(
      [
        { repository: 'owner/repo1', pullRequestNumber: 1, event: 'APPROVE', body: 'LGTM' },
        {
          repository: 'owner/repo2',
          pullRequestNumber: 2,
          event: 'REQUEST_CHANGES',
          body: 'Fix it',
          baseUrl: 'https://other.gitea',
        },
      ],
      'https://default.gitea',
    );

    expect(mockGiteaRepository.createCodeReview).toHaveBeenNthCalledWith(
      1,
      'owner/repo1',
      1,
      'APPROVE',
      'LGTM',
      undefined,
      'https://default.gitea',
    );
    expect(mockGiteaRepository.createCodeReview).toHaveBeenNthCalledWith(
      2,
      'owner/repo2',
      2,
      'REQUEST_CHANGES',
      'Fix it',
      undefined,
      'https://other.gitea',
    );
    expect(summary.total).toBe(2);
    expect(summary.succeeded).toBe(1);
    expect(summary.failed).toBe(1);
  });

  it('should use defaultBaseUrl when item baseUrl is omitted in updateMultiplePullRequests', async () => {
    mockGiteaRepository.updatePullRequest.mockResolvedValueOnce({ id: 10, number: 1 });

    const summary = await updateMultiplePullRequests(
      [{ repository: 'owner/repo1', pullRequestNumber: 1, body: 'New body' }],
      'https://default.gitea',
    );

    expect(mockGiteaRepository.updatePullRequest).toHaveBeenCalledWith(
      'owner/repo1',
      1,
      { title: undefined, body: 'New body' },
      'https://default.gitea',
    );
    expect(summary.total).toBe(1);
    expect(summary.succeeded).toBe(1);
    expect(summary.failed).toBe(0);
  });

  it('should use defaultBaseUrl and handle partial failures in createMultiplePullRequests', async () => {
    mockGiteaRepository.createPullRequest
      .mockResolvedValueOnce({ id: 1, number: 11 })
      .mockRejectedValueOnce(new Error('Conflict'));

    const summary = await createMultiplePullRequests(
      [
        { repository: 'owner/repo1', title: 'PR 1', head: 'feat-1', base: 'main', body: 'B1' },
        {
          repository: 'owner/repo2',
          title: 'PR 2',
          head: 'feat-2',
          base: 'main',
          body: 'B2',
          baseUrl: 'https://other.gitea',
        },
      ],
      'https://default.gitea',
    );

    expect(mockGiteaRepository.createPullRequest).toHaveBeenNthCalledWith(
      1,
      'owner/repo1',
      'PR 1',
      'feat-1',
      'main',
      'B1',
      'https://default.gitea',
    );
    expect(mockGiteaRepository.createPullRequest).toHaveBeenNthCalledWith(
      2,
      'owner/repo2',
      'PR 2',
      'feat-2',
      'main',
      'B2',
      'https://other.gitea',
    );
    expect(summary.total).toBe(2);
    expect(summary.succeeded).toBe(1);
    expect(summary.failed).toBe(1);
  });

  it('should use defaultBaseUrl and handle partial failures in getMultiplePullRequestDiffs', async () => {
    mockGiteaRepository.getPullRequestDiff
      .mockResolvedValueOnce('diff-gitea-1')
      .mockRejectedValueOnce(new Error('Not Found'));

    const summary = await getMultiplePullRequestDiffs(
      [
        { repository: 'owner/repo1', pullRequestNumber: 1 },
        { repository: 'owner/repo2', pullRequestNumber: 2, baseUrl: 'https://other.gitea' },
      ],
      'https://default.gitea',
    );

    expect(mockGiteaRepository.getPullRequestDiff).toHaveBeenNthCalledWith(
      1,
      'owner/repo1',
      1,
      'https://default.gitea',
    );
    expect(mockGiteaRepository.getPullRequestDiff).toHaveBeenNthCalledWith(
      2,
      'owner/repo2',
      2,
      'https://other.gitea',
    );
    expect(summary.total).toBe(2);
    expect(summary.succeeded).toBe(1);
    expect(summary.failed).toBe(1);
  });
});
