import * as path from 'path';
import {
  GenerateQATestReportInput,
  QATestCaseInput,
  QATestReportMetrics,
} from '../types/testing.types.js';

function escapeMarkdownCell(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

function toPosixRelativePath(fromDir: string, targetPath: string): string {
  const resolvedTarget = path.resolve(targetPath);
  const relative = path.relative(path.resolve(fromDir), resolvedTarget);
  return (relative || path.basename(resolvedTarget)).split(path.sep).join('/');
}

export function computeQAReportMetrics(
  testCases: readonly QATestCaseInput[],
  embeddedScreenshots: number,
  missingScreenshots: readonly string[],
): QATestReportMetrics {
  const total = testCases.length;
  const passed = testCases.filter((tc) => tc.status === 'PASS').length;
  const failed = testCases.filter((tc) => tc.status === 'FAIL').length;
  const blocked = testCases.filter((tc) => tc.status === 'BLOCKED').length;
  const skipped = testCases.filter((tc) => tc.status === 'SKIPPED').length;

  const positiveCases = testCases.filter((tc) => tc.type === 'POSITIVE');
  const negativeCases = testCases.filter((tc) => tc.type === 'NEGATIVE');

  const passRate = total > 0 ? Math.round((passed / total) * 1000) / 10 : 0;
  const overallVerdict: 'PASS' | 'FAIL' = failed === 0 && blocked === 0 && passed > 0 ? 'PASS' : 'FAIL';

  return {
    total,
    passed,
    failed,
    blocked,
    skipped,
    passRate,
    positiveTotal: positiveCases.length,
    positivePassed: positiveCases.filter((tc) => tc.status === 'PASS').length,
    positiveFailed: positiveCases.filter((tc) => tc.status === 'FAIL').length,
    negativeTotal: negativeCases.length,
    negativePassed: negativeCases.filter((tc) => tc.status === 'PASS').length,
    negativeFailed: negativeCases.filter((tc) => tc.status === 'FAIL').length,
    overallVerdict,
    embeddedScreenshots,
    missingScreenshots: [...missingScreenshots],
  };
}

function renderTestCaseMarkdown(
  tc: QATestCaseInput,
  outputDirectory: string,
): string {
  const lines: string[] = [];
  const severity = tc.severity ?? 'MEDIUM';
  const category = tc.category ?? 'Functional';
  const statusBadge =
    tc.status === 'PASS'
      ? 'PASS'
      : tc.status === 'FAIL'
        ? 'FAIL'
        : tc.status === 'BLOCKED'
          ? 'BLOCKED'
          : 'SKIPPED';

  lines.push(`#### ${tc.id} — ${tc.title} [${statusBadge}]`);
  lines.push('');
  lines.push(
    `- **Type**: \`${tc.type}\` | **Category**: ${category} | **Severity**: \`${severity}\` | **Status**: \`${statusBadge}\`${tc.durationMs !== undefined ? ` | **Duration**: ${tc.durationMs}ms` : ''}`,
  );

  if (tc.prerequisites && tc.prerequisites.length > 0) {
    lines.push('- **Prerequisites**:');
    for (const prereq of tc.prerequisites) {
      lines.push(`  - ${prereq}`);
    }
  }

  if (tc.testData) {
    lines.push(`- **Test Data**: \`${tc.testData}\``);
  }

  lines.push('- **Steps to Reproduce**:');
  tc.stepsToReproduce.forEach((step, idx) => {
    lines.push(`  ${idx + 1}. ${step}`);
  });

  lines.push(`- **Expected Result (Ekspektasi)**: ${tc.expectedResult}`);
  lines.push(`- **Actual Result (Yang Terjadi Sekarang)**: ${tc.actualResult}`);

  if (tc.rootCauseAndFix) {
    lines.push(`- **Root Cause & Recommended Fix**: ${tc.rootCauseAndFix}`);
  }

  if (tc.screenshotPaths && tc.screenshotPaths.length > 0) {
    lines.push('- **Screenshots**:');
    tc.screenshotPaths.forEach((screenshotPath, idx) => {
      const relPath = toPosixRelativePath(outputDirectory, screenshotPath);
      lines.push(`  - \`${screenshotPath}\``);
      lines.push('');
      lines.push(`  ![${tc.id} - Screenshot ${idx + 1}](${relPath})`);
    });
  }

  lines.push('');
  return lines.join('\n');
}

export function buildQAReportMarkdown(
  input: GenerateQATestReportInput,
  metrics: QATestReportMetrics,
  executedAt: string,
  outputDirectory: string,
): string {
  const lines: string[] = [];
  const browserClient = input.browserClient ?? 'Browser Automation Agent';
  const environment = input.environment ?? 'staging';
  const positiveCases = input.testCases.filter((tc) => tc.type === 'POSITIVE');
  const negativeCases = input.testCases.filter((tc) => tc.type === 'NEGATIVE');
  const defectCases = input.testCases.filter(
    (tc) => tc.status === 'FAIL' || tc.status === 'BLOCKED',
  );

  lines.push(`# QA Test Execution Report — ${input.title}`);
  lines.push('');
  lines.push('| Field | Value |');
  lines.push('| --- | --- |');
  lines.push(`| **Target URL** | ${escapeMarkdownCell(input.targetUrl)} |`);
  lines.push(`| **Browser / Agent Runner** | ${escapeMarkdownCell(browserClient)} |`);
  lines.push(`| **Environment** | ${escapeMarkdownCell(environment)} |`);
  lines.push(`| **Ticket / PR Reference** | ${escapeMarkdownCell(input.ticketOrPrId ?? 'N/A')} |`);
  lines.push(`| **Executed At** | ${executedAt} |`);
  lines.push(`| **Overall Verdict** | **${metrics.overallVerdict}** |`);
  lines.push('');

  if (input.executiveSummary) {
    lines.push('## Executive Summary');
    lines.push('');
    lines.push(input.executiveSummary);
    lines.push('');
  }

  lines.push('## KPI Metrics & Coverage Summary');
  lines.push('');
  lines.push('| Metric | Value |');
  lines.push('| --- | ---: |');
  lines.push(`| Total Test Cases | ${metrics.total} |`);
  lines.push(`| Passed | ${metrics.passed} |`);
  lines.push(`| Failed | ${metrics.failed} |`);
  lines.push(`| Blocked | ${metrics.blocked} |`);
  lines.push(`| Skipped | ${metrics.skipped} |`);
  lines.push(`| Pass Rate | ${metrics.passRate}% |`);
  lines.push(`| Embedded Screenshots | ${metrics.embeddedScreenshots} |`);
  lines.push('');

  lines.push('| Test Type | Total | Passed | Failed |');
  lines.push('| --- | ---: | ---: | ---: |');
  lines.push(
    `| Positive Tests (\`POSITIVE\`) | ${metrics.positiveTotal} | ${metrics.positivePassed} | ${metrics.positiveFailed} |`,
  );
  lines.push(
    `| Negative Tests (\`NEGATIVE\`) | ${metrics.negativeTotal} | ${metrics.negativePassed} | ${metrics.negativeFailed} |`,
  );
  lines.push('');

  if (defectCases.length > 0) {
    lines.push('## Defects & Actionable Fix Queue');
    lines.push('');
    lines.push(
      'The following test cases failed or were blocked during execution and require engineering follow-up:',
    );
    lines.push('');

    for (const defect of defectCases) {
      const severity = defect.severity ?? 'MEDIUM';
      lines.push(`### ${defect.id}: ${defect.title} (\`${defect.status}\` / \`${severity}\`)`);
      lines.push('');
      lines.push(`- **Type**: \`${defect.type}\` | **Category**: ${defect.category ?? 'Functional'}`);
      lines.push('- **Steps to Reproduce**:');
      defect.stepsToReproduce.forEach((step, idx) => {
        lines.push(`  ${idx + 1}. ${step}`);
      });
      lines.push(`- **Expected Result (Ekspektasi)**: ${defect.expectedResult}`);
      lines.push(`- **Actual Result (Yang Terjadi Sekarang)**: ${defect.actualResult}`);
      lines.push(
        `- **Root Cause & Recommended Fix**: ${defect.rootCauseAndFix ?? 'Investigate browser console/network logs and align behavior with expected specification.'}`,
      );
      lines.push('');
    }
  }

  lines.push('## Test Execution Matrix');
  lines.push('');
  lines.push('| Case ID | Type | Category | Severity | Title | Status |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const tc of input.testCases) {
    lines.push(
      `| ${escapeMarkdownCell(tc.id)} | ${tc.type} | ${escapeMarkdownCell(tc.category ?? 'Functional')} | ${tc.severity ?? 'MEDIUM'} | ${escapeMarkdownCell(tc.title)} | **${tc.status}** |`,
    );
  }
  lines.push('');

  lines.push('## Positive Test Cases (`POSITIVE`)');
  lines.push('');
  if (positiveCases.length === 0) {
    lines.push('_No positive test cases were recorded in this run._');
    lines.push('');
  } else {
    for (const tc of positiveCases) {
      lines.push(renderTestCaseMarkdown(tc, outputDirectory));
    }
  }

  lines.push('## Negative Test Cases (`NEGATIVE`)');
  lines.push('');
  if (negativeCases.length === 0) {
    lines.push('_No negative test cases were recorded in this run._');
    lines.push('');
  } else {
    for (const tc of negativeCases) {
      lines.push(renderTestCaseMarkdown(tc, outputDirectory));
    }
  }

  if (metrics.missingScreenshots.length > 0) {
    lines.push('## Missing or Unreadable Screenshots');
    lines.push('');
    for (const missingPath of metrics.missingScreenshots) {
      lines.push(`- \`${missingPath}\``);
    }
    lines.push('');
  }

  return lines.join('\n');
}
