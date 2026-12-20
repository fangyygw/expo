import { webview } from '@kit.ArkWeb';
import { util } from '@kit.ArkTS';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { ExpoError, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

const POINTS_PER_INCH: number = 72;
const DEFAULT_WIDTH_PT: number = 612;
const DEFAULT_HEIGHT_PT: number = 792;

interface Margins {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

export interface PrintOptions {
  uri?: string;
  html?: string;
  width?: number;
  height?: number;
  orientation?: string;
  margins?: Margins;
  base64?: boolean;
}

export class PdfResult {
  public uri: string;
  public numberOfPages: number;
  public base64?: string;
  constructor(path: string, numberOfPages: number) {
    this.uri = fileUri.getUriFromPath(path);
    this.numberOfPages = numberOfPages;
  }
}

function isWhitespace(code: number): boolean {
  return code === 32 || code === 9 || code === 10 || code === 13;
}

function isAlphaNum(code: number): boolean {
  return (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

function matchAscii(data: Uint8Array, offset: number, token: string): boolean {
  if (offset + token.length > data.length) {
    return false;
  }
  for (let i = 0; i < token.length; i++) {
    if (data[offset + i] !== token.charCodeAt(i)) {
      return false;
    }
  }
  return true;
}

function countPdfPages(data: Uint8Array): number {
  let count = 0;
  const len = data.length;
  for (let i = 0; i < len - 10; i++) {
    // Match '/Type' followed by optional whitespace and '/Page' (not '/Pages')
    if (data[i] === 47 && matchAscii(data, i, '/Type')) {
      let j = i + 5;
      while (j < len && isWhitespace(data[j])) {
        j++;
      }
      if (matchAscii(data, j, '/Page')) {
        const next = j + 5;
        if (next >= len || !isAlphaNum(data[next])) {
          count++;
        }
      }
    }
  }
  return count > 0 ? count : 1;
}

function clampMarginInches(marginPt: number | undefined, pageInches: number): number {
  if (marginPt === undefined || !Number.isFinite(marginPt) || marginPt <= 0) {
    return 0;
  }
  const marginInches = marginPt / POINTS_PER_INCH;
  const maxMargin = pageInches * 0.49;
  return marginInches < maxMargin ? marginInches : maxMargin;
}

async function writePdfBytes(path: string, data: Uint8Array): Promise<void> {
  const mode = fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY | fs.OpenMode.TRUNC;
  const file = await fs.open(path, mode);
  let wrote = false;
  try {
    const buffer = data.slice().buffer as ArrayBuffer;
    let offset = 0;
    while (offset < buffer.byteLength) {
      const chunk = offset === 0 ? buffer : buffer.slice(offset);
      const written = await fs.write(file.fd, chunk);
      if (written <= 0) {
        throw new ExpoError('ERR_PRINT_WRITE', 'Failed to write PDF file');
      }
      offset += written;
    }
    wrote = true;
  } finally {
    try {
      await fs.close(file);
    } catch (closeError) {
      console.warn((closeError as Error).message);
    }
    if (!wrote) {
      try {
        await fs.unlink(path);
      } catch (unlinkError) {
        // Ignore cleanup failure for incomplete file.
      }
    }
  }
}

export class PrintTarget {
  public web?: webview.WebviewController;
  public ready?: () => void;
  public pendingLoad: boolean = false;
  private busy: boolean = false;

  public async generate(context: ExpoModuleContext, input: PrintOptions): Promise<PdfResult> {
    const web = this.web;
    if (!web) {
      throw new ExpoError('ERR_PRINT_UNAVAILABLE', 'Print renderer unavailable');
    }
    if (this.busy) {
      throw new ExpoError('ERR_PRINT_BUSY', 'Another print request is already in progress');
    }
    const html = input?.html;
    if (!html) {
      throw new ExpoError('ERR_PRINT_HTML', 'Expected HTML content');
    }
    const isLandscape = input.orientation === 'landscape';
    const defaultWidthPt = isLandscape ? DEFAULT_HEIGHT_PT : DEFAULT_WIDTH_PT;
    const defaultHeightPt = isLandscape ? DEFAULT_WIDTH_PT : DEFAULT_HEIGHT_PT;
    const widthPt = input.width ?? defaultWidthPt;
    const heightPt = input.height ?? defaultHeightPt;
    if (!Number.isFinite(widthPt) || !Number.isFinite(heightPt) || widthPt <= 0 || heightPt <= 0) {
      throw new ExpoError('ERR_PRINT_OPTIONS', 'Invalid page dimensions');
    }
    const widthInches = widthPt / POINTS_PER_INCH;
    const heightInches = heightPt / POINTS_PER_INCH;
    const margins = input.margins;

    this.busy = true;
    let timer = -1;
    try {
      await new Promise<void>((resolve, reject) => {
        timer = setTimeout(() => {
          this.pendingLoad = false;
          this.ready = undefined;
          reject(new ExpoError('ERR_PRINT_TIMEOUT', 'Print layout timed out'));
        }, 15000);
        this.ready = resolve;
        this.pendingLoad = true;
        // Pass single-space baseUrl & historyUrl per ArkWeb loadData spec so '#' in CSS/HTML is not truncated.
        web.loadData(html, 'text/html', 'UTF-8', ' ', ' ');
      });
      const pdfConfig: webview.PdfConfiguration = {
        width: widthInches,
        height: heightInches,
        marginTop: clampMarginInches(margins?.top, heightInches),
        marginBottom: clampMarginInches(margins?.bottom, heightInches),
        marginLeft: clampMarginInches(margins?.left, widthInches),
        marginRight: clampMarginInches(margins?.right, widthInches),
        shouldPrintBackground: true
      };
      const pdf = await web.createPdf(pdfConfig);
      const data = pdf.pdfArrayBuffer();
      if (!data || data.byteLength === 0) {
        throw new ExpoError('ERR_PRINT_EMPTY', 'Generated PDF is empty');
      }
      const path = context.ability.cacheDir + '/' + util.generateRandomUUID(true) + '.pdf';
      await writePdfBytes(path, data);
      const result = new PdfResult(path, countPdfPages(data));
      if (input.base64) {
        result.base64 = await new util.Base64Helper().encodeToString(data);
      }
      return result;
    } finally {
      clearTimeout(timer);
      this.pendingLoad = false;
      this.ready = undefined;
      this.busy = false;
    }
  }
}

export const printer: PrintTarget = new PrintTarget();

@Component
export struct PrintRenderer {
  private controller: webview.WebviewController = new webview.WebviewController();
  aboutToDisappear(): void {
    if (printer.web === this.controller) {
      printer.web = undefined;
    }
  }
  build() {
    Web({ src: 'about:blank', controller: this.controller })
      .width(1)
      .height(1)
      .opacity(0)
      .hitTestBehavior(HitTestMode.None)
      .javaScriptAccess(false)
      .fileAccess(false)
      .onControllerAttached(() => {
        printer.web = this.controller;
      })
      .onPageEnd(() => {
        if (printer.pendingLoad) {
          printer.pendingLoad = false;
          const callback = printer.ready;
          printer.ready = undefined;
          callback?.();
        }
      })
  }
}
