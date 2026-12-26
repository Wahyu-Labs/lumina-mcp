import { z } from 'zod';

export const TestingPromptSchema = {
  command: z
    .string()
    .optional()
    .describe('Additional instructions, context, or code to generate unit tests for'),
};

export const BrowserQaPromptSchema = {
  command: z
    .string()
    .optional()
    .describe(
      'Target URL, feature scope, credentials/role context, or ticket/PR reference to test in Claude Browser, Codex Browser, or Antigravity Browser',
    ),
};

export const QATestCaseSchema = z.object({
  id: z.string().describe('Unique test case identifier (e.g., TC-POS-001, TC-NEG-001)'),
  title: z.string().describe('Concise, descriptive test case title'),
  type: z
    .enum(['POSITIVE', 'NEGATIVE'])
    .describe('Whether this is a POSITIVE (happy path) or NEGATIVE (validation/error/security) test'),
  category: z
    .string()
    .optional()
    .describe('Optional category such as Functional, Validation, Auth, Security, Edge Case, UI/a11y'),
  severity: z
    .enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'])
    .optional()
    .describe('Impact severity of this test case (defaults to MEDIUM)'),
  status: z
    .enum(['PASS', 'FAIL', 'BLOCKED', 'SKIPPED'])
    .describe('Observed execution outcome'),
  prerequisites: z
    .array(z.string())
    .optional()
    .describe('Optional preconditions before running the test steps'),
  testData: z
    .string()
    .optional()
    .describe('Optional test inputs/payloads used during execution (never include real secrets)'),
  stepsToReproduce: z
    .array(z.string())
    .min(1)
    .describe('Ordered, atomic steps to reproduce the test execution'),
  expectedResult: z.string().describe('Expected behavior (Ekspektasi)'),
  actualResult: z.string().describe('Actual observed behavior (Yang Terjadi Sekarang)'),
  screenshotPaths: z
    .array(z.string())
    .optional()
    .describe('Absolute or workspace-relative file paths to PNG/JPEG screenshots captured during the test'),
  rootCauseAndFix: z
    .string()
    .optional()
    .describe('Root cause analysis and recommended fix when status is FAIL/BLOCKED or behavior mismatches'),
  durationMs: z.number().optional().describe('Optional execution duration in milliseconds'),
});

export const GenerateQATestReportSchema = z.object({
  title: z.string().describe('Report title (e.g., Checkout Flow Browser QA Report)'),
  targetUrl: z.string().describe('Target website or application URL under test'),
  browserClient: z
    .string()
    .optional()
    .describe('Browser runner used (e.g., Claude Browser, Codex Browser, Antigravity Browser)'),
  environment: z
    .string()
    .optional()
    .describe('Target environment (e.g., local, staging, production)'),
  ticketOrPrId: z
    .string()
    .optional()
    .describe('Related ticket or PR reference (e.g., PROJ-123, PR #42)'),
  executiveSummary: z
    .string()
    .optional()
    .describe('High-level summary of test scope, findings, and release readiness'),
  outputDirectory: z
    .string()
    .optional()
    .describe('Optional directory to save .md and .pdf reports (defaults to {cwd}/docs/qa-reports)'),
  reportFileName: z
    .string()
    .optional()
    .describe('Optional base file name (without extension) for the generated .md and .pdf files'),
  testCases: z
    .array(QATestCaseSchema)
    .min(1)
    .describe('Executed positive and negative test cases with steps, expected/actual results, and screenshots'),
});
