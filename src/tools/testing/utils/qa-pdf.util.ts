import * as fs from 'fs';
import * as path from 'path';
import * as zlib from 'zlib';
import { GenerateQATestReportInput, QATestCaseInput } from '../types/testing.types.js';
import { computeQAReportMetrics } from './qa-markdown.util.js';

export interface ParsedPdfImage {
  ok: true;
  width: number;
  height: number;
  colorSpace: 'DeviceRGB' | 'DeviceGray' | 'DeviceCMYK';
  bitsPerComponent: number;
  filter: 'FlateDecode' | 'DCTDecode';
  data: Buffer;
  alphaData?: Buffer;
}

export interface ParsedPdfImageError {
  ok: false;
  reason: string;
}

export type ParseImageResult = ParsedPdfImage | ParsedPdfImageError;

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function unfilterPngScanlines(
  raw: Buffer,
  width: number,
  height: number,
  bytesPerPixel: number,
): Buffer {
  const stride = width * bytesPerPixel;
  const expectedLength = height * (stride + 1);
  if (raw.length < expectedLength) {
    throw new Error('Truncated PNG image data.');
  }

  const out = Buffer.alloc(height * stride);
  for (let row = 0; row < height; row += 1) {
    const rowStart = row * (stride + 1);
    const filterType = raw[rowStart];
    const outRowStart = row * stride;
    const prevRowStart = (row - 1) * stride;

    for (let col = 0; col < stride; col += 1) {
      const x = raw[rowStart + 1 + col];
      const a = col >= bytesPerPixel ? out[outRowStart + col - bytesPerPixel] : 0;
      const b = row > 0 ? out[prevRowStart + col] : 0;
      const c = row > 0 && col >= bytesPerPixel ? out[prevRowStart + col - bytesPerPixel] : 0;

      let val: number;
      if (filterType === 0) {
        val = x;
      } else if (filterType === 1) {
        val = (x + a) & 0xff;
      } else if (filterType === 2) {
        val = (x + b) & 0xff;
      } else if (filterType === 3) {
        val = (x + ((a + b) >> 1)) & 0xff;
      } else if (filterType === 4) {
        val = (x + paethPredictor(a, b, c)) & 0xff;
      } else {
        throw new Error(`Unsupported PNG filter type ${filterType}`);
      }
      out[outRowStart + col] = val;
    }
  }
  return out;
}

function parsePngForPdf(buf: Buffer): ParseImageResult {
  if (buf.length < 33 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return { ok: false, reason: 'Invalid PNG signature' };
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  let palette: Buffer | undefined;
  let trns: Buffer | undefined;
  const idatChunks: Buffer[] = [];

  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buf.length) {
      return { ok: false, reason: 'Corrupt PNG chunk length' };
    }
    const chunkData = buf.subarray(dataStart, dataEnd);

    if (type === 'IHDR') {
      if (length < 13) return { ok: false, reason: 'Invalid PNG IHDR chunk' };
      width = chunkData.readUInt32BE(0);
      height = chunkData.readUInt32BE(4);
      bitDepth = chunkData[8];
      colorType = chunkData[9];
      interlace = chunkData[12];
    } else if (type === 'PLTE') {
      palette = chunkData;
    } else if (type === 'tRNS') {
      trns = chunkData;
    } else if (type === 'IDAT') {
      idatChunks.push(chunkData);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (width <= 0 || height <= 0 || idatChunks.length === 0) {
    return { ok: false, reason: 'Missing PNG dimensions or image data' };
  }
  if (bitDepth !== 8) {
    return { ok: false, reason: `Unsupported PNG bit depth ${bitDepth} (only 8-bit supported)` };
  }
  if (interlace !== 0) {
    return { ok: false, reason: 'Interlaced PNGs are not supported' };
  }

  const bppByColorType: Record<number, number> = {
    0: 1, // Grayscale
    2: 3, // RGB
    3: 1, // Indexed
    4: 2, // Grayscale + Alpha
    6: 4, // RGBA
  };
  const bpp = bppByColorType[colorType];
  if (!bpp) {
    return { ok: false, reason: `Unsupported PNG color type ${colorType}` };
  }

  try {
    const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
    const pixels = unfilterPngScanlines(inflated, width, height, bpp);
    const totalPixels = width * height;
    const rgb = Buffer.alloc(totalPixels * 3);
    let alpha: Buffer | undefined;

    if (colorType === 0) {
      for (let i = 0; i < totalPixels; i += 1) {
        const g = pixels[i];
        rgb[i * 3] = g;
        rgb[i * 3 + 1] = g;
        rgb[i * 3 + 2] = g;
      }
    } else if (colorType === 2) {
      pixels.copy(rgb);
    } else if (colorType === 3) {
      if (!palette) return { ok: false, reason: 'Indexed PNG missing PLTE chunk' };
      const hasAlpha = Boolean(trns && trns.length > 0);
      if (hasAlpha) alpha = Buffer.alloc(totalPixels);
      for (let i = 0; i < totalPixels; i += 1) {
        const idx = pixels[i];
        const pOffset = idx * 3;
        rgb[i * 3] = pOffset < palette.length ? palette[pOffset] : 0;
        rgb[i * 3 + 1] = pOffset + 1 < palette.length ? palette[pOffset + 1] : 0;
        rgb[i * 3 + 2] = pOffset + 2 < palette.length ? palette[pOffset + 2] : 0;
        if (alpha) {
          alpha[i] = trns && idx < trns.length ? trns[idx] : 255;
        }
      }
    } else if (colorType === 4) {
      alpha = Buffer.alloc(totalPixels);
      for (let i = 0; i < totalPixels; i += 1) {
        const g = pixels[i * 2];
        rgb[i * 3] = g;
        rgb[i * 3 + 1] = g;
        rgb[i * 3 + 2] = g;
        alpha[i] = pixels[i * 2 + 1];
      }
    } else if (colorType === 6) {
      alpha = Buffer.alloc(totalPixels);
      for (let i = 0; i < totalPixels; i += 1) {
        rgb[i * 3] = pixels[i * 4];
        rgb[i * 3 + 1] = pixels[i * 4 + 1];
        rgb[i * 3 + 2] = pixels[i * 4 + 2];
        alpha[i] = pixels[i * 4 + 3];
      }
    }

    return {
      ok: true,
      width,
      height,
      colorSpace: 'DeviceRGB',
      bitsPerComponent: 8,
      filter: 'FlateDecode',
      data: zlib.deflateSync(rgb),
      alphaData: alpha ? zlib.deflateSync(alpha) : undefined,
    };
  } catch (err: unknown) {
    return { ok: false, reason: err instanceof Error ? err.message : String(err) };
  }
}

function parseJpegForPdf(buf: Buffer): ParseImageResult {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    return { ok: false, reason: 'Invalid JPEG signature' };
  }

  let offset = 2;
  while (offset + 4 <= buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) {
      break;
    }
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
      offset += 2;
      continue;
    }
    if (offset + 4 > buf.length) break;
    const segLen = buf.readUInt16BE(offset + 2);
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (offset + 9 >= buf.length) break;
      const bits = buf[offset + 4];
      const height = buf.readUInt16BE(offset + 5);
      const width = buf.readUInt16BE(offset + 7);
      const channels = buf[offset + 9];
      if (bits !== 8 || width <= 0 || height <= 0) {
        return { ok: false, reason: 'Unsupported JPEG dimensions or precision' };
      }
      const colorSpace: ParsedPdfImage['colorSpace'] =
        channels === 1 ? 'DeviceGray' : channels === 4 ? 'DeviceCMYK' : 'DeviceRGB';
      return {
        ok: true,
        width,
        height,
        colorSpace,
        bitsPerComponent: 8,
        filter: 'DCTDecode',
        data: buf,
      };
    }
    offset += 2 + segLen;
  }

  return { ok: false, reason: 'JPEG SOF header not found' };
}

export function parseImageForPdf(filePath: string): ParseImageResult {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    return { ok: false, reason: `File not found: ${filePath}` };
  }

  try {
    const buf = fs.readFileSync(resolved);
    if (buf.length >= 8 && buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
      return parsePngForPdf(buf);
    }
    if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8) {
      return parseJpegForPdf(buf);
    }
    return { ok: false, reason: `Unsupported image format (only PNG and JPEG are supported): ${filePath}` };
  } catch (err: unknown) {
    return { ok: false, reason: err instanceof Error ? err.message : String(err) };
  }
}

// --- PDF 1.4 Layout & Object Builder ---

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN_X = 42;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const TOP_Y = PAGE_HEIGHT - 44;
const BOTTOM_Y = 52;

type PdfColor = readonly [number, number, number];

const COLORS = {
  headerBg: [0.09, 0.12, 0.18] as PdfColor,
  white: [1, 1, 1] as PdfColor,
  slate900: [0.1, 0.14, 0.2] as PdfColor,
  slate700: [0.24, 0.29, 0.36] as PdfColor,
  slate500: [0.43, 0.48, 0.56] as PdfColor,
  border: [0.85, 0.88, 0.92] as PdfColor,
  cardBg: [0.97, 0.98, 0.99] as PdfColor,
  greenBg: [0.88, 0.97, 0.91] as PdfColor,
  greenText: [0.08, 0.45, 0.22] as PdfColor,
  redBg: [0.99, 0.9, 0.9] as PdfColor,
  redText: [0.72, 0.11, 0.11] as PdfColor,
  amberBg: [0.99, 0.95, 0.84] as PdfColor,
  amberText: [0.65, 0.38, 0.04] as PdfColor,
  blueBg: [0.89, 0.94, 0.99] as PdfColor,
  blueText: [0.11, 0.34, 0.68] as PdfColor,
  purpleBg: [0.94, 0.9, 0.99] as PdfColor,
  purpleText: [0.42, 0.18, 0.68] as PdfColor,
};

function sanitizePdfText(input: string): string {
  // Map common Unicode punctuation to WinAnsi/ASCII equivalents so Standard 14 fonts render cleanly.
  const normalized = input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2192/g, '->')
    .replace(/\u2022/g, '*');

  let out = '';
  for (let i = 0; i < normalized.length; i += 1) {
    const code = normalized.charCodeAt(i);
    out += code >= 32 && code <= 126 ? normalized[i] : code === 9 ? ' ' : '?';
  }
  return out;
}

function pdfLiteral(text: string): string {
  return sanitizePdfText(text).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapText(text: string, maxWidthPt: number, fontSize: number): string[] {
  const clean = sanitizePdfText(text).replace(/\r?\n/g, ' ');
  if (!clean) return [''];
  const approxCharWidth = fontSize * 0.52;
  const maxChars = Math.max(16, Math.floor(maxWidthPt / approxCharWidth));
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      if (word.length <= maxChars) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += maxChars) {
          lines.push(word.slice(i, i + maxChars));
        }
      }
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      if (word.length <= maxChars) {
        current = word;
      } else {
        current = '';
        for (let i = 0; i < word.length; i += maxChars) {
          const chunk = word.slice(i, i + maxChars);
          if (chunk.length === maxChars) {
            lines.push(chunk);
          } else {
            current = chunk;
          }
        }
      }
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

interface ImagePlacement {
  xObjectName: string;
  image: ParsedPdfImage;
}

class PdfDocumentBuilder {
  private pages: string[][] = [];
  private pageImageRefs: Set<string>[] = [];
  private images: ImagePlacement[] = [];
  private y = TOP_Y;

  constructor() {
    this.addPage();
  }

  private addPage(): void {
    this.pages.push([]);
    this.pageImageRefs.push(new Set<string>());
    this.y = TOP_Y;
  }

  private currentOps(): string[] {
    return this.pages[this.pages.length - 1];
  }

  public ensureSpace(neededHeight: number): void {
    if (this.y - neededHeight < BOTTOM_Y) {
      this.addPage();
    }
  }

  public moveY(delta: number): void {
    this.y -= delta;
  }

  public getY(): number {
    return this.y;
  }

  public drawRect(
    x: number,
    yTop: number,
    width: number,
    height: number,
    fillColor?: PdfColor,
    strokeColor?: PdfColor,
  ): void {
    const ops = this.currentOps();
    const yBottom = yTop - height;
    ops.push('q');
    if (fillColor) {
      ops.push(`${fillColor[0]} ${fillColor[1]} ${fillColor[2]} rg`);
    }
    if (strokeColor) {
      ops.push(`${strokeColor[0]} ${strokeColor[1]} ${strokeColor[2]} RG 0.75 w`);
    }
    ops.push(`${x} ${yBottom} ${width} ${height} re`);
    if (fillColor && strokeColor) {
      ops.push('B');
    } else if (fillColor) {
      ops.push('f');
    } else if (strokeColor) {
      ops.push('S');
    }
    ops.push('Q');
  }

  public drawText(
    text: string,
    x: number,
    yPos: number,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    color: PdfColor = COLORS.slate900,
  ): void {
    const ops = this.currentOps();
    ops.push(
      `BT /${font} ${size} Tf ${color[0]} ${color[1]} ${color[2]} rg 1 0 0 1 ${x} ${yPos} Tm (${pdfLiteral(text)}) Tj ET`,
    );
  }

  public drawBadge(
    label: string,
    x: number,
    yTop: number,
    bg: PdfColor,
    fg: PdfColor,
    minWidth = 54,
  ): number {
    const width = Math.max(minWidth, label.length * 5.6 + 12);
    this.drawRect(x, yTop, width, 15, bg);
    this.drawText(label, x + 6, yTop - 11, 'F2', 8, fg);
    return width;
  }

  public drawWrappedParagraph(
    text: string,
    x: number,
    maxWidth: number,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    color: PdfColor = COLORS.slate700,
    lineHeight = size + 4,
  ): void {
    const lines = wrapText(text, maxWidth, size);
    for (const line of lines) {
      this.ensureSpace(lineHeight + 4);
      this.drawText(line, x, this.y, font, size, color);
      this.y -= lineHeight;
    }
  }

  public drawLabeledField(
    label: string,
    value: string,
    x: number,
    maxWidth: number,
    valueColor: PdfColor = COLORS.slate700,
  ): void {
    this.ensureSpace(26);
    this.drawText(label, x, this.y, 'F2', 9.5, COLORS.slate900);
    this.y -= 13;
    this.drawWrappedParagraph(value, x + 8, maxWidth - 8, 'F1', 9.5, valueColor, 13);
    this.y -= 3;
  }

  public drawImage(image: ParsedPdfImage, caption: string): void {
    const maxW = CONTENT_WIDTH - 16;
    const maxH = 230;
    const scale = Math.min(maxW / image.width, maxH / image.height, 1);
    const drawW = Math.round(image.width * scale * 100) / 100;
    const drawH = Math.round(image.height * scale * 100) / 100;

    this.ensureSpace(drawH + 28);
    const xObjectName = `Im${this.images.length + 1}`;
    this.images.push({ xObjectName, image });
    this.pageImageRefs[this.pageImageRefs.length - 1].add(xObjectName);

    const yBottom = this.y - drawH;
    this.drawRect(MARGIN_X + 8, this.y, drawW, drawH, undefined, COLORS.border);
    this.currentOps().push(`q ${drawW} 0 0 ${drawH} ${MARGIN_X + 8} ${yBottom} cm /${xObjectName} Do Q`);
    this.y = yBottom - 12;
    this.drawText(caption, MARGIN_X + 8, this.y, 'F1', 8, COLORS.slate500);
    this.y -= 14;
  }

  public buildPdfBuffer(): Buffer {
    const totalPages = this.pages.length;
    for (let i = 0; i < totalPages; i += 1) {
      const footer = `Lumina MCP QA Report | Page ${i + 1} of ${totalPages}`;
      this.pages[i].push(
        `BT /F1 8 Tf ${COLORS.slate500[0]} ${COLORS.slate500[1]} ${COLORS.slate500[2]} rg 1 0 0 1 ${MARGIN_X} 26 Tm (${pdfLiteral(footer)}) Tj ET`,
      );
    }

    // Object IDs:
    // 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold, 5: F3 Courier
    const offsets: number[] = [0];

    let nextId = 6;
    const imageObjMap = new Map<string, number>();

    for (const placement of this.images) {
      if (placement.image.alphaData) {
        nextId += 1;
      }
      const imgId = nextId;
      nextId += 1;
      imageObjMap.set(placement.xObjectName, imgId);
    }

    const pageIds: number[] = [];
    const pageContentEntries: Array<{ pageId: number; contentId: number; imgNames: string[] }> = [];

    for (let i = 0; i < totalPages; i += 1) {
      const contentId = nextId;
      const pageId = nextId + 1;
      nextId += 2;
      pageIds.push(pageId);
      pageContentEntries.push({
        pageId,
        contentId,
        imgNames: Array.from(this.pageImageRefs[i]),
      });
    }

    // Build objects 1..5 first in order by storing in a map and emitting 1..nextId-1
    const orderedObjects = new Map<number, Buffer>();
    const setOrdered = (id: number, body: Buffer | string) => {
      const header = Buffer.from(`${id} 0 obj\n`, 'latin1');
      const bodyBuf = typeof body === 'string' ? Buffer.from(body, 'latin1') : body;
      const footer = Buffer.from('\nendobj\n', 'latin1');
      orderedObjects.set(id, Buffer.concat([header, bodyBuf, footer]));
    };

    setOrdered(1, '<< /Type /Catalog /Pages 2 0 R >>');
    setOrdered(2, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`);
    setOrdered(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    setOrdered(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    setOrdered(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>');

    // Re-insert image objects into orderedObjects
    // (Rebuild cleanly from objectBuffers? Even simpler: store images in orderedObjects directly)
    orderedObjects.clear();
    setOrdered(1, '<< /Type /Catalog /Pages 2 0 R >>');
    setOrdered(2, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`);
    setOrdered(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    setOrdered(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    setOrdered(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>');

    let imgCursor = 6;
    for (const placement of this.images) {
      let smaskRef = '';
      if (placement.image.alphaData) {
        const smaskId = imgCursor;
        imgCursor += 1;
        const smaskDict = Buffer.from(
          `<< /Type /XObject /Subtype /Image /Width ${placement.image.width} /Height ${placement.image.height} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode /Length ${placement.image.alphaData.length} >>\nstream\n`,
          'latin1',
        );
        setOrdered(
          smaskId,
          Buffer.concat([smaskDict, placement.image.alphaData, Buffer.from('\nendstream', 'latin1')]),
        );
        smaskRef = ` /SMask ${smaskId} 0 R`;
      }
      const imgId = imgCursor;
      imgCursor += 1;
      const imgDict = Buffer.from(
        `<< /Type /XObject /Subtype /Image /Width ${placement.image.width} /Height ${placement.image.height} /ColorSpace /${placement.image.colorSpace} /BitsPerComponent ${placement.image.bitsPerComponent} /Filter /${placement.image.filter}${smaskRef} /Length ${placement.image.data.length} >>\nstream\n`,
        'latin1',
      );
      setOrdered(
        imgId,
        Buffer.concat([imgDict, placement.image.data, Buffer.from('\nendstream', 'latin1')]),
      );
    }

    for (let i = 0; i < totalPages; i += 1) {
      const entry = pageContentEntries[i];
      const streamData = Buffer.from(this.pages[i].join('\n'), 'latin1');
      setOrdered(
        entry.contentId,
        Buffer.concat([
          Buffer.from(`<< /Length ${streamData.length} >>\nstream\n`, 'latin1'),
          streamData,
          Buffer.from('\nendstream', 'latin1'),
        ]),
      );

      const xObjects =
        entry.imgNames.length > 0
          ? ` /XObject << ${entry.imgNames.map((n) => `/${n} ${imageObjMap.get(n)} 0 R`).join(' ')} >>`
          : '';
      setOrdered(
        entry.pageId,
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >>${xObjects} >> /Contents ${entry.contentId} 0 R >>`,
      );
    }

    const chunks: Buffer[] = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1')];
    let currentOffset = chunks[0].length;

    for (let id = 1; id < nextId; id += 1) {
      const objBuf = orderedObjects.get(id);
      if (!objBuf) continue;
      offsets[id] = currentOffset;
      chunks.push(objBuf);
      currentOffset += objBuf.length;
    }

    const xrefOffset = currentOffset;
    const xrefLines: string[] = [`xref\n0 ${nextId}\n0000000000 65535 f \n`];
    for (let id = 1; id < nextId; id += 1) {
      xrefLines.push(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
    }
    xrefLines.push(`trailer\n<< /Size ${nextId} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);
    chunks.push(Buffer.from(xrefLines.join(''), 'latin1'));

    return Buffer.concat(chunks);
  }
}

export interface BuildQAPdfResult {
  pdfBuffer: Buffer;
  embeddedScreenshots: number;
  missingScreenshots: string[];
}

function getStatusColors(status: QATestCaseInput['status']): { bg: PdfColor; fg: PdfColor } {
  if (status === 'PASS') return { bg: COLORS.greenBg, fg: COLORS.greenText };
  if (status === 'FAIL') return { bg: COLORS.redBg, fg: COLORS.redText };
  return { bg: COLORS.amberBg, fg: COLORS.amberText };
}

export function buildQAReportPdf(
  input: GenerateQATestReportInput,
  executedAt: string,
): BuildQAPdfResult {
  const doc = new PdfDocumentBuilder();
  const parsedCache = new Map<string, ParseImageResult>();
  const missingScreenshots: string[] = [];
  let embeddedScreenshots = 0;

  for (const tc of input.testCases) {
    for (const sPath of tc.screenshotPaths ?? []) {
      if (!parsedCache.has(sPath)) {
        const parsed = parseImageForPdf(sPath);
        parsedCache.set(sPath, parsed);
        if (!parsed.ok) {
          missingScreenshots.push(sPath);
        }
      }
    }
  }

  const metrics = computeQAReportMetrics(input.testCases, 0, missingScreenshots);
  const browserClient = input.browserClient ?? 'Browser Automation Agent';
  const environment = input.environment ?? 'staging';

  // Header Banner
  doc.drawRect(MARGIN_X, doc.getY(), CONTENT_WIDTH, 76, COLORS.headerBg);
  doc.drawText('BIG TECH QA EXECUTION REPORT', MARGIN_X + 14, doc.getY() - 20, 'F2', 9, COLORS.border);
  doc.drawText(
    sanitizePdfText(input.title).slice(0, 58),
    MARGIN_X + 14,
    doc.getY() - 40,
    'F2',
    15,
    COLORS.white,
  );
  doc.drawText(
    `Runner: ${browserClient} | Env: ${environment} | Ref: ${input.ticketOrPrId ?? 'N/A'}`,
    MARGIN_X + 14,
    doc.getY() - 58,
    'F1',
    8.5,
    COLORS.border,
  );
  const verdictColors =
    metrics.overallVerdict === 'PASS'
      ? { bg: COLORS.greenBg, fg: COLORS.greenText }
      : { bg: COLORS.redBg, fg: COLORS.redText };
  doc.drawBadge(metrics.overallVerdict, MARGIN_X + CONTENT_WIDTH - 68, doc.getY() - 14, verdictColors.bg, verdictColors.fg, 54);
  doc.moveY(88);

  // Target URL & Timestamp
  doc.drawText(`Target URL: ${input.targetUrl}`, MARGIN_X, doc.getY(), 'F1', 9.5, COLORS.slate700);
  doc.moveY(14);
  doc.drawText(`Executed At: ${executedAt}`, MARGIN_X, doc.getY(), 'F1', 9, COLORS.slate500);
  doc.moveY(18);

  if (input.executiveSummary) {
    doc.drawText('Executive Summary', MARGIN_X, doc.getY(), 'F2', 11, COLORS.slate900);
    doc.moveY(14);
    doc.drawWrappedParagraph(input.executiveSummary, MARGIN_X, CONTENT_WIDTH, 'F1', 9.5, COLORS.slate700, 13);
    doc.moveY(8);
  }

  // KPI Strip
  doc.ensureSpace(58);
  const kpiCards = [
    { label: 'TOTAL', value: String(metrics.total), color: COLORS.slate900 },
    { label: 'PASSED', value: String(metrics.passed), color: COLORS.greenText },
    { label: 'FAILED', value: String(metrics.failed), color: COLORS.redText },
    { label: 'PASS RATE', value: `${metrics.passRate}%`, color: COLORS.blueText },
    { label: 'POS / NEG', value: `${metrics.positiveTotal} / ${metrics.negativeTotal}`, color: COLORS.purpleText },
  ];
  const cardWidth = (CONTENT_WIDTH - 16) / kpiCards.length;
  kpiCards.forEach((card, idx) => {
    const x = MARGIN_X + idx * (cardWidth + 4);
    doc.drawRect(x, doc.getY(), cardWidth, 42, COLORS.cardBg, COLORS.border);
    doc.drawText(card.label, x + 8, doc.getY() - 14, 'F2', 7.5, COLORS.slate500);
    doc.drawText(card.value, x + 8, doc.getY() - 31, 'F2', 13, card.color);
  });
  doc.moveY(54);

  // Test Execution Matrix
  doc.ensureSpace(44);
  doc.drawText('Test Execution Matrix', MARGIN_X, doc.getY(), 'F2', 11.5, COLORS.slate900);
  doc.moveY(16);

  doc.drawRect(MARGIN_X, doc.getY(), CONTENT_WIDTH, 18, COLORS.slate900);
  doc.drawText('ID', MARGIN_X + 6, doc.getY() - 12, 'F2', 8, COLORS.white);
  doc.drawText('TYPE', MARGIN_X + 74, doc.getY() - 12, 'F2', 8, COLORS.white);
  doc.drawText('SEVERITY', MARGIN_X + 132, doc.getY() - 12, 'F2', 8, COLORS.white);
  doc.drawText('TITLE', MARGIN_X + 194, doc.getY() - 12, 'F2', 8, COLORS.white);
  doc.drawText('STATUS', MARGIN_X + CONTENT_WIDTH - 54, doc.getY() - 12, 'F2', 8, COLORS.white);
  doc.moveY(18);

  input.testCases.forEach((tc, idx) => {
    doc.ensureSpace(20);
    const rowBg = idx % 2 === 0 ? COLORS.white : COLORS.cardBg;
    doc.drawRect(MARGIN_X, doc.getY(), CONTENT_WIDTH, 18, rowBg, COLORS.border);
    doc.drawText(tc.id.slice(0, 12), MARGIN_X + 6, doc.getY() - 12, 'F3', 8, COLORS.slate900);
    doc.drawText(tc.type, MARGIN_X + 74, doc.getY() - 12, 'F2', 7.5, tc.type === 'POSITIVE' ? COLORS.blueText : COLORS.purpleText);
    doc.drawText(tc.severity ?? 'MEDIUM', MARGIN_X + 132, doc.getY() - 12, 'F1', 8, COLORS.slate700);
    doc.drawText(sanitizePdfText(tc.title).slice(0, 42), MARGIN_X + 194, doc.getY() - 12, 'F1', 8, COLORS.slate900);
    const stColors = getStatusColors(tc.status);
    doc.drawText(tc.status, MARGIN_X + CONTENT_WIDTH - 54, doc.getY() - 12, 'F2', 8, stColors.fg);
    doc.moveY(18);
  });
  doc.moveY(14);

  // Defect Fix Queue
  const defects = input.testCases.filter((tc) => tc.status === 'FAIL' || tc.status === 'BLOCKED');
  if (defects.length > 0) {
    doc.ensureSpace(48);
    doc.drawText('Defects & Actionable Fix Queue', MARGIN_X, doc.getY(), 'F2', 11.5, COLORS.redText);
    doc.moveY(16);
    for (const defect of defects) {
      doc.ensureSpace(64);
      doc.drawRect(MARGIN_X, doc.getY(), CONTENT_WIDTH, 18, COLORS.redBg, COLORS.border);
      doc.drawText(
        `${defect.id} [${defect.severity ?? 'MEDIUM'}] — ${sanitizePdfText(defect.title).slice(0, 62)}`,
        MARGIN_X + 8,
        doc.getY() - 12,
        'F2',
        9,
        COLORS.redText,
      );
      doc.moveY(24);
      doc.drawLabeledField('Expected (Ekspektasi):', defect.expectedResult, MARGIN_X + 6, CONTENT_WIDTH - 12);
      doc.drawLabeledField('Actual (Yang Terjadi Sekarang):', defect.actualResult, MARGIN_X + 6, CONTENT_WIDTH - 12, COLORS.redText);
      doc.drawLabeledField(
        'Root Cause & Fix Recommendation:',
        defect.rootCauseAndFix ?? 'Inspect browser console/network errors and align implementation with expected behavior.',
        MARGIN_X + 6,
        CONTENT_WIDTH - 12,
      );
      doc.moveY(6);
    }
  }

  // Detailed Positive & Negative Sections
  const sections: Array<{ heading: string; cases: QATestCaseInput[] }> = [
    { heading: 'Positive Test Cases (POSITIVE)', cases: input.testCases.filter((tc) => tc.type === 'POSITIVE') },
    { heading: 'Negative Test Cases (NEGATIVE)', cases: input.testCases.filter((tc) => tc.type === 'NEGATIVE') },
  ];

  for (const section of sections) {
    if (section.cases.length === 0) continue;
    doc.ensureSpace(36);
    doc.drawText(section.heading, MARGIN_X, doc.getY(), 'F2', 12, COLORS.slate900);
    doc.moveY(18);

    for (const tc of section.cases) {
      doc.ensureSpace(80);
      doc.drawRect(MARGIN_X, doc.getY(), CONTENT_WIDTH, 22, COLORS.cardBg, COLORS.border);
      doc.drawText(`${tc.id} — ${sanitizePdfText(tc.title).slice(0, 50)}`, MARGIN_X + 8, doc.getY() - 14, 'F2', 9.5, COLORS.slate900);
      const stColors = getStatusColors(tc.status);
      const typeColors =
        tc.type === 'POSITIVE'
          ? { bg: COLORS.blueBg, fg: COLORS.blueText }
          : { bg: COLORS.purpleBg, fg: COLORS.purpleText };
      const stW = doc.drawBadge(tc.status, MARGIN_X + CONTENT_WIDTH - 62, doc.getY() - 3, stColors.bg, stColors.fg, 54);
      doc.drawBadge(tc.type, MARGIN_X + CONTENT_WIDTH - 68 - stW, doc.getY() - 3, typeColors.bg, typeColors.fg, 54);
      doc.moveY(28);

      doc.drawText(
        `Category: ${tc.category ?? 'Functional'} | Severity: ${tc.severity ?? 'MEDIUM'}${tc.testData ? ` | Test Data: ${tc.testData}` : ''}`,
        MARGIN_X + 4,
        doc.getY(),
        'F1',
        8.5,
        COLORS.slate500,
      );
      doc.moveY(14);

      if (tc.prerequisites && tc.prerequisites.length > 0) {
        doc.drawLabeledField('Prerequisites:', tc.prerequisites.join('; '), MARGIN_X + 4, CONTENT_WIDTH - 8);
      }

      doc.ensureSpace(24);
      doc.drawText('Steps to Reproduce:', MARGIN_X + 4, doc.getY(), 'F2', 9.5, COLORS.slate900);
      doc.moveY(13);
      tc.stepsToReproduce.forEach((step, idx) => {
        doc.drawWrappedParagraph(`${idx + 1}. ${step}`, MARGIN_X + 12, CONTENT_WIDTH - 16, 'F1', 9, COLORS.slate700, 13);
      });
      doc.moveY(4);

      doc.drawLabeledField('Expected Result (Ekspektasi):', tc.expectedResult, MARGIN_X + 4, CONTENT_WIDTH - 8);
      doc.drawLabeledField(
        'Actual Result (Yang Terjadi Sekarang):',
        tc.actualResult,
        MARGIN_X + 4,
        CONTENT_WIDTH - 8,
        tc.status === 'FAIL' ? COLORS.redText : COLORS.slate700,
      );

      if (tc.rootCauseAndFix) {
        doc.drawLabeledField('Root Cause & Recommended Fix:', tc.rootCauseAndFix, MARGIN_X + 4, CONTENT_WIDTH - 8);
      }

      for (const [idx, sPath] of (tc.screenshotPaths ?? []).entries()) {
        const parsed = parsedCache.get(sPath);
        if (parsed && parsed.ok) {
          doc.drawImage(parsed, `${tc.id} Screenshot ${idx + 1}: ${path.basename(sPath)}`);
          embeddedScreenshots += 1;
        } else {
          doc.drawWrappedParagraph(
            `[Screenshot unavailable: ${sPath}${parsed && !parsed.ok ? ` (${parsed.reason})` : ''}]`,
            MARGIN_X + 8,
            CONTENT_WIDTH - 16,
            'F3',
            8,
            COLORS.redText,
            12,
          );
        }
      }

      doc.moveY(10);
    }
  }

  return {
    pdfBuffer: doc.buildPdfBuffer(),
    embeddedScreenshots,
    missingScreenshots,
  };
}
