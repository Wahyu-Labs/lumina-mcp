import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as zlib from 'zlib';
import { generateQATestReport } from '../../../src/tools/testing/service/testing.service.js';

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makePngChunk(type: string, data: Buffer): Buffer {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function createMinimalRgbaPng(filePath: string): void {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(2, 0); // width = 2
  ihdr.writeUInt32BE(2, 4); // height = 2
  ihdr[8] = 8; // bit depth = 8
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // 2 rows, each with filter=0 + 2*4 bytes RGBA
  const rawScanlines = Buffer.from([
    0, 255, 0, 0, 255, 0, 255, 0, 255,
    0, 0, 0, 255, 255, 255, 255, 0, 255,
  ]);
  const compressed = zlib.deflateSync(rawScanlines);

  const png = Buffer.concat([
    signature,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(filePath, png);
}

function createMinimalJpeg(filePath: string): void {
  // Minimal JPEG header with SOI + SOF0 (2x2, 8-bit, 3 channels) + SOS + EOI
  const jpeg = Buffer.from([
    0xff, 0xd8, // SOI
    0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x02, 0x00, 0x02, 0x03, // SOF0: 8-bit, 2x2, 3 channels
    0x01, 0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, // SOS
    0x00, // dummy scan byte
    0xff, 0xd9, // EOI
  ]);
  fs.writeFileSync(filePath, jpeg);
}

describe('Testing Service - generateQATestReport', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumina-qa-report-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('should generate both .md and .pdf reports with embedded PNG/JPEG screenshots and handle missing screenshots gracefully', async () => {
    const pngPath = path.join(tempDir, 'pass-shot.png');
    const jpgPath = path.join(tempDir, 'fail-shot.jpg');
    const missingPath = path.join(tempDir, 'does-not-exist.png');
    createMinimalRgbaPng(pngPath);
    createMinimalJpeg(jpgPath);

    const result = await generateQATestReport({
      title: 'Login & Checkout Browser QA',
      targetUrl: 'https://staging.example.com',
      browserClient: 'Claude Browser',
      environment: 'staging',
      ticketOrPrId: 'PROJ-404',
      executiveSummary: 'Verified positive login flow and negative invalid-password validation.',
      outputDirectory: tempDir,
      reportFileName: 'checkout-qa-report',
      testCases: [
        {
          id: 'TC-POS-001',
          title: 'User logs in with valid credentials',
          type: 'POSITIVE',
          category: 'Authentication',
          severity: 'CRITICAL',
          status: 'PASS',
          prerequisites: ['Registered user exists'],
          testData: 'user@example.com',
          stepsToReproduce: ['Navigate to /login', 'Enter valid credentials', 'Click Sign In'],
          expectedResult: 'User is redirected to /dashboard',
          actualResult: 'User was redirected to /dashboard with session cookie set',
          screenshotPaths: [pngPath],
          durationMs: 1450,
        },
        {
          id: 'TC-NEG-001',
          title: 'Invalid password shows inline validation error',
          type: 'NEGATIVE',
          category: 'Validation',
          severity: 'HIGH',
          status: 'FAIL',
          stepsToReproduce: ['Navigate to /login', 'Enter wrong password', 'Click Sign In'],
          expectedResult: 'Inline error message "Invalid email or password" is displayed',
          actualResult: 'Page returned HTTP 500 Internal Server Error blank screen',
          rootCauseAndFix: 'Catch AuthError in POST /api/login and return 401 JSON instead of throwing.',
          screenshotPaths: [jpgPath, missingPath],
        },
      ],
    });

    expect(fs.existsSync(result.markdownPath)).toBe(true);
    expect(fs.existsSync(result.pdfPath)).toBe(true);

    expect(result.metrics.total).toBe(2);
    expect(result.metrics.passed).toBe(1);
    expect(result.metrics.failed).toBe(1);
    expect(result.metrics.positiveTotal).toBe(1);
    expect(result.metrics.negativeTotal).toBe(1);
    expect(result.metrics.overallVerdict).toBe('FAIL');
    expect(result.metrics.embeddedScreenshots).toBe(2);
    expect(result.metrics.missingScreenshots).toEqual([missingPath]);

    const mdContent = fs.readFileSync(result.markdownPath, 'utf-8');
    expect(mdContent).toContain('# QA Test Execution Report — Login & Checkout Browser QA');
    expect(mdContent).toContain('Claude Browser');
    expect(mdContent).toContain('## Defects & Actionable Fix Queue');
    expect(mdContent).toContain('## Positive Test Cases (`POSITIVE`)');
    expect(mdContent).toContain('## Negative Test Cases (`NEGATIVE`)');
    expect(mdContent).toContain('Expected Result (Ekspektasi)');
    expect(mdContent).toContain('Actual Result (Yang Terjadi Sekarang)');
    expect(mdContent).toContain('Catch AuthError in POST /api/login');
    expect(mdContent).toContain('![TC-POS-001 - Screenshot 1](pass-shot.png)');
    expect(mdContent).toContain('![TC-NEG-001 - Screenshot 1](fail-shot.jpg)');

    const pdfBytes = fs.readFileSync(result.pdfPath);
    expect(pdfBytes.subarray(0, 8).toString('latin1')).toContain('%PDF-1.4');
    expect(pdfBytes.toString('latin1').trimEnd().endsWith('%%EOF')).toBe(true);
    expect(pdfBytes.toString('latin1')).toContain('/Subtype /Image');
    expect(pdfBytes.toString('latin1')).toContain('/SMask');
    expect(pdfBytes.toString('latin1')).toContain('/Filter /DCTDecode');
  });
});
