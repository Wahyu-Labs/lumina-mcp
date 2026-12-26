import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  BrowserQaPromptSchema,
  GenerateQATestReportSchema,
  TestingPromptSchema,
} from '../dto/testing.dto.js';
import {
  BROWSER_QA_TEST_PROMPT,
  CREATE_E2E_TEST_PROMPT,
  CREATE_INTEGRATION_TEST_PROMPT,
  CREATE_UNIT_TEST_PROMPT,
} from '../prompts/index.js';
import { generateQATestReport } from '../service/testing.service.js';

export function registerTestingController(server: McpServer) {
  // Tools
  server.registerTool(
    'generate_qa_test_report',
    {
      description:
        'Generate a Big Tech-standard QA Test Execution Report in both Markdown (.md) and PDF (.pdf) formats with embedded PNG/JPEG screenshots, Positive & Negative test coverage, Expected vs Actual results, Steps to Reproduce, and Root Cause & Fix recommendations (for Claude Browser, Codex Browser, or Antigravity Browser runs).',
      inputSchema: GenerateQATestReportSchema,
    },
    async (input) => {
      try {
        const result = await generateQATestReport(input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: `QA Report Generation Error: ${errorMessage}`,
            },
          ],
        };
      }
    },
  );

  // Prompts
  server.registerPrompt(
    'create-unit-test',
    {
      title: 'Senior SDET Create Unit Test',
      description:
        'Generate high-quality unit tests covering happy path, negative path, and edge cases with >80% coverage for any programming language.',
      argsSchema: TestingPromptSchema,
    },
    async ({ command }) => {
      const promptText = CREATE_UNIT_TEST_PROMPT.replace(
        '{{context}}',
        () => command ?? 'Please paste the source code you want to test here.',
      );
      return {
        messages: [
          {
            role: 'user' as const,
            content: {
              type: 'text' as const,
              text: promptText,
            },
          },
        ],
      };
    },
  );

  server.registerPrompt(
    'create-e2e-test',
    {
      title: 'Senior SDET Create E2E Test',
      description:
        'Generate high-quality e2e tests covering happy path user journeys, negative path flows, edge cases, and UI stability for any programming language.',
      argsSchema: TestingPromptSchema,
    },
    async ({ command }) => {
      const promptText = CREATE_E2E_TEST_PROMPT.replace(
        '{{context}}',
        () => command ?? 'Please paste the source code you want to test here.',
      );
      return {
        messages: [
          {
            role: 'user' as const,
            content: {
              type: 'text' as const,
              text: promptText,
            },
          },
        ],
      };
    },
  );

  server.registerPrompt(
    'create-integration-test',
    {
      title: 'Senior SDET Create Integration Test',
      description:
        'Generate production-grade API integration tests covering happy path, negative path, auth, edge cases, and data integrity — with environment setup for local and CI/CD execution.',
      argsSchema: TestingPromptSchema,
    },
    async ({ command }) => {
      const promptText = CREATE_INTEGRATION_TEST_PROMPT.replace(
        '{{context}}',
        () => command ?? 'Please paste the API endpoint definitions or controller source code you want to test here.',
      );
      return {
        messages: [
          {
            role: 'user' as const,
            content: {
              type: 'text' as const,
              text: promptText,
            },
          },
        ],
      };
    },
  );

  server.registerPrompt(
    'browser-qa-test',
    {
      title: 'Browser QA Test & Report Generator',
      description:
        'Execute live Positive & Negative browser tests (Claude Browser, Codex Browser, or Antigravity Browser), capture screenshots, and generate Big Tech-standard .md and .pdf QA reports via generate_qa_test_report.',
      argsSchema: BrowserQaPromptSchema,
    },
    async ({ command }) => {
      const promptText = BROWSER_QA_TEST_PROMPT.replace(
        '{{context}}',
        () =>
          command ??
          'Please provide the target URL, browser runner (Claude Browser / Codex Browser), and feature scope to test.',
      );
      return {
        messages: [
          {
            role: 'user' as const,
            content: {
              type: 'text' as const,
              text: promptText,
            },
          },
        ],
      };
    },
  );
}
