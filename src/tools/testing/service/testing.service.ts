import * as fs from 'fs';
import * as fsPromises from 'fs/promises';
import * as path from 'path';
import { fileURLToPath } from 'url';
import {
  GenerateQATestReportInput,
  GenerateQATestReportResult,
} from '../types/testing.types.js';
import { buildQAReportMarkdown, computeQAReportMetrics } from '../utils/qa-markdown.util.js';
import { buildQAReportPdf } from '../utils/qa-pdf.util.js';

function resolveDefaultOutputDirectory(): string {
  let cwd = process.cwd();
  if (cwd === '/' || !fs.existsSync(cwd)) {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    cwd = path.resolve(__dirname, '..', '..', '..', '..');
  }
  return path.join(cwd, 'docs', 'qa-reports');
}

function slugifyFileName(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug || 'qa-report';
}

export async function generateQATestReport(
  input: GenerateQATestReportInput,
): Promise<GenerateQATestReportResult> {
  const executedAt = new Date().toISOString();
  const outputDirectory = path.resolve(input.outputDirectory || resolveDefaultOutputDirectory());
  await fsPromises.mkdir(outputDirectory, { recursive: true });

  const datePart = executedAt.split('T')[0];
  const timestamp = Date.now();
  const baseName = input.reportFileName
    ? slugifyFileName(input.reportFileName)
    : `${slugifyFileName(input.title)}-${datePart}-${timestamp}`;

  const markdownPath = path.join(outputDirectory, `${baseName}.md`);
  const pdfPath = path.join(outputDirectory, `${baseName}.pdf`);

  const { pdfBuffer, embeddedScreenshots, missingScreenshots } = buildQAReportPdf(input, executedAt);
  const metrics = computeQAReportMetrics(input.testCases, embeddedScreenshots, missingScreenshots);
  const markdownContent = buildQAReportMarkdown(input, metrics, executedAt, outputDirectory);

  await Promise.all([
    fsPromises.writeFile(markdownPath, markdownContent, 'utf-8'),
    fsPromises.writeFile(pdfPath, pdfBuffer),
  ]);

  return {
    markdownPath,
    pdfPath,
    executedAt,
    metrics,
  };
}
