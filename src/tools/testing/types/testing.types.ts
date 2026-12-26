export type QATestType = 'POSITIVE' | 'NEGATIVE';

export type QATestStatus = 'PASS' | 'FAIL' | 'BLOCKED' | 'SKIPPED';

export type QATestSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface QATestCaseInput {
  id: string;
  title: string;
  type: QATestType;
  category?: string;
  severity?: QATestSeverity;
  status: QATestStatus;
  prerequisites?: string[];
  testData?: string;
  stepsToReproduce: string[];
  expectedResult: string;
  actualResult: string;
  screenshotPaths?: string[];
  rootCauseAndFix?: string;
  durationMs?: number;
}

export interface GenerateQATestReportInput {
  title: string;
  targetUrl: string;
  browserClient?: string;
  environment?: string;
  ticketOrPrId?: string;
  executiveSummary?: string;
  outputDirectory?: string;
  reportFileName?: string;
  testCases: QATestCaseInput[];
}

export interface QATestReportMetrics {
  total: number;
  passed: number;
  failed: number;
  blocked: number;
  skipped: number;
  passRate: number;
  positiveTotal: number;
  positivePassed: number;
  positiveFailed: number;
  negativeTotal: number;
  negativePassed: number;
  negativeFailed: number;
  overallVerdict: 'PASS' | 'FAIL';
  embeddedScreenshots: number;
  missingScreenshots: string[];
}

export interface GenerateQATestReportResult {
  markdownPath: string;
  pdfPath: string;
  executedAt: string;
  metrics: QATestReportMetrics;
}
