import { describe, it, expect, vi, beforeEach } from 'vitest';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerTestingController } from '../../../src/tools/testing/controller/testing.controller.js';
import {
  CREATE_UNIT_TEST_PROMPT,
  CREATE_E2E_TEST_PROMPT,
  CREATE_INTEGRATION_TEST_PROMPT,
  BROWSER_QA_TEST_PROMPT,
} from '../../../src/tools/testing/prompts/index.js';

const { mockGenerateQATestReport } = vi.hoisted(() => ({
  mockGenerateQATestReport: vi.fn(),
}));

vi.mock('../../../src/tools/testing/service/testing.service.js', () => ({
  generateQATestReport: (input: unknown) => mockGenerateQATestReport(input),
}));

describe('Testing Controller', () => {
  let mockServer: {
    registerTool: ReturnType<typeof vi.fn>;
    registerPrompt: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockServer = {
      registerTool: vi.fn(),
      registerPrompt: vi.fn(),
    };
  });

  it('should register generate_qa_test_report tool', () => {
    registerTestingController(mockServer as unknown as McpServer);

    expect(mockServer.registerTool).toHaveBeenCalledWith(
      'generate_qa_test_report',
      expect.any(Object),
      expect.any(Function),
    );
  });

  it('should register browser-qa-test prompt', () => {
    registerTestingController(mockServer as unknown as McpServer);

    expect(mockServer.registerPrompt).toHaveBeenCalledWith(
      'browser-qa-test',
      expect.any(Object),
      expect.any(Function),
    );
  });

  it('should register create-unit-test prompt', () => {
    registerTestingController(mockServer as unknown as McpServer);

    expect(mockServer.registerPrompt).toHaveBeenCalledWith(
      'create-unit-test',
      expect.any(Object),
      expect.any(Function),
    );
  });

  it('should register create-e2e-test prompt', () => {
    registerTestingController(mockServer as unknown as McpServer);

    expect(mockServer.registerPrompt).toHaveBeenCalledWith(
      'create-e2e-test',
      expect.any(Object),
      expect.any(Function),
    );
  });

  it('should register create-integration-test prompt', () => {
    registerTestingController(mockServer as unknown as McpServer);

    expect(mockServer.registerPrompt).toHaveBeenCalledWith(
      'create-integration-test',
      expect.any(Object),
      expect.any(Function),
    );
  });

  describe('create-unit-test prompt', () => {
    let createUnitTestCallback: (args: {
      command?: string;
    }) => Promise<{ messages: { role: string; content: { text: string } }[] }>;

    beforeEach(() => {
      registerTestingController(mockServer as unknown as McpServer);
      createUnitTestCallback = mockServer.registerPrompt.mock.calls[0][2];
    });

    it('should replace {{context}} with the provided command', async () => {
      const commandText = 'function sum(a, b) { return a + b; }';
      const result = await createUnitTestCallback({ command: commandText });
      const expectedText = CREATE_UNIT_TEST_PROMPT.replace('{{context}}', () => commandText);

      expect(result.messages[0].role).toBe('user');
      expect(result.messages[0].content.text).toBe(expectedText);
    });

    it('should handle undefined command gracefully', async () => {
      const result = await createUnitTestCallback({});
      const expectedText = CREATE_UNIT_TEST_PROMPT.replace(
        '{{context}}',
        () => 'Please paste the source code you want to test here.',
      );

      expect(result.messages[0].role).toBe('user');
      expect(result.messages[0].content.text).toBe(expectedText);
    });
  });

  describe('create-e2e-test prompt', () => {
    let createE2ETestCallback: (args: {
      command?: string;
    }) => Promise<{ messages: { role: string; content: { text: string } }[] }>;

    beforeEach(() => {
      registerTestingController(mockServer as unknown as McpServer);
      createE2ETestCallback = mockServer.registerPrompt.mock.calls[1][2];
    });

    it('should replace {{context}} with the provided command', async () => {
      const commandText = 'describe("E2E", () => {})';
      const result = await createE2ETestCallback({ command: commandText });
      const expectedText = CREATE_E2E_TEST_PROMPT.replace('{{context}}', () => commandText);

      expect(result.messages[0].role).toBe('user');
      expect(result.messages[0].content.text).toBe(expectedText);
    });

    it('should handle undefined command gracefully', async () => {
      const result = await createE2ETestCallback({});
      const expectedText = CREATE_E2E_TEST_PROMPT.replace(
        '{{context}}',
        () => 'Please paste the source code you want to test here.',
      );

      expect(result.messages[0].role).toBe('user');
      expect(result.messages[0].content.text).toBe(expectedText);
    });
  });

  describe('create-integration-test prompt', () => {
    let createIntegrationTestCallback: (args: {
      command?: string;
    }) => Promise<{ messages: { role: string; content: { text: string } }[] }>;

    beforeEach(() => {
      registerTestingController(mockServer as unknown as McpServer);
      // integration-test is the 3rd registered prompt (index 2)
      createIntegrationTestCallback = mockServer.registerPrompt.mock.calls[2][2];
    });

    it('should replace {{context}} with the provided command', async () => {
      const commandText = 'POST /api/users - Create a new user with name and email';
      const result = await createIntegrationTestCallback({ command: commandText });
      const expectedText = CREATE_INTEGRATION_TEST_PROMPT.replace(
        '{{context}}',
        () => commandText,
      );

      expect(result.messages[0].role).toBe('user');
      expect(result.messages[0].content.text).toBe(expectedText);
    });

    it('should handle undefined command gracefully', async () => {
      const result = await createIntegrationTestCallback({});
      const expectedText = CREATE_INTEGRATION_TEST_PROMPT.replace(
        '{{context}}',
        () =>
          'Please paste the API endpoint definitions or controller source code you want to test here.',
      );

      expect(result.messages[0].role).toBe('user');
      expect(result.messages[0].content.text).toBe(expectedText);
    });
  });

  describe('browser-qa-test prompt', () => {
    let browserQaCallback: (args: {
      command?: string;
    }) => Promise<{ messages: { role: string; content: { text: string } }[] }>;

    beforeEach(() => {
      registerTestingController(mockServer as unknown as McpServer);
      browserQaCallback = mockServer.registerPrompt.mock.calls[3][2];
    });

    it('should replace {{context}} with the provided command', async () => {
      const commandText = 'https://staging.example.com using Claude Browser';
      const result = await browserQaCallback({ command: commandText });
      const expectedText = BROWSER_QA_TEST_PROMPT.replace('{{context}}', () => commandText);

      expect(result.messages[0].role).toBe('user');
      expect(result.messages[0].content.text).toBe(expectedText);
      expect(result.messages[0].content.text).toContain('generate_qa_test_report');
    });

    it('should handle undefined command gracefully', async () => {
      const result = await browserQaCallback({});
      const expectedText = BROWSER_QA_TEST_PROMPT.replace(
        '{{context}}',
        () =>
          'Please provide the target URL, browser runner (Claude Browser / Codex Browser), and feature scope to test.',
      );

      expect(result.messages[0].role).toBe('user');
      expect(result.messages[0].content.text).toBe(expectedText);
    });
  });

  describe('generate_qa_test_report tool', () => {
    it('should return generated report paths and metrics on success', async () => {
      const mockResult = {
        markdownPath: '/tmp/qa-report.md',
        pdfPath: '/tmp/qa-report.pdf',
        executedAt: '2026-12-26T10:00:00.000Z',
        metrics: { total: 2, passed: 1, failed: 1 },
      };
      mockGenerateQATestReport.mockResolvedValueOnce(mockResult);

      registerTestingController(mockServer as unknown as McpServer);
      const toolHandler = mockServer.registerTool.mock.calls[0][2];
      const response = (await toolHandler({
        title: 'Checkout QA',
        targetUrl: 'https://example.com',
        testCases: [
          {
            id: 'TC-POS-001',
            title: 'Valid checkout',
            type: 'POSITIVE',
            status: 'PASS',
            stepsToReproduce: ['Open checkout'],
            expectedResult: 'Order succeeds',
            actualResult: 'Order succeeded',
          },
        ],
      })) as { isError?: boolean; content: Array<{ type: string; text: string }> };

      expect(response.isError).toBeUndefined();
      expect(JSON.parse(response.content[0].text)).toEqual(mockResult);
    });

    it('should return isError true when generateQATestReport throws', async () => {
      mockGenerateQATestReport.mockRejectedValueOnce(new Error('Disk full'));

      registerTestingController(mockServer as unknown as McpServer);
      const toolHandler = mockServer.registerTool.mock.calls[0][2];
      const response = (await toolHandler({
        title: 'Checkout QA',
        targetUrl: 'https://example.com',
        testCases: [],
      })) as { isError?: boolean; content: Array<{ type: string; text: string }> };

      expect(response.isError).toBe(true);
      expect(response.content[0].text).toContain('QA Report Generation Error: Disk full');
    });
  });
});
