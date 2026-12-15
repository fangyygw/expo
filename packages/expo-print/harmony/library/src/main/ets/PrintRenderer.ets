import { webview } from '@kit.ArkWeb';
import { util } from '@kit.ArkTS';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { ExpoError, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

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
  margins?: Margins;
  base64?: boolean;
}
export class PdfResult {
  public uri: string;
  public base64?: string;
  constructor(path: string) {
    this.uri = fileUri.getUriFromPath(path);
  }
}

export class PrintTarget {
  public web?: webview.WebviewController;
  public ready?: () => void;
  private busy: boolean = false;

  public async generate(context: ExpoModuleContext, input: PrintOptions): Promise<PdfResult> {
    const web = this.web;
    if (!web || this.busy) throw new ExpoError('ERR_PRINT_BUSY','Print renderer unavailable');
    if (!input.html) throw new ExpoError('ERR_PRINT_HTML','Expected HTML content');
    this.busy = true;
    let timer = -1;
    try {
      const html = input.html;
      await new Promise<void>((resolve,reject) => {
        timer = setTimeout(() => reject(new Error('Print layout timed out')),15000);
        this.ready = resolve;
        web.loadData(html,'text/html','utf-8');
      });
      const margins = input.margins;
      const pdf = await web.createPdf({
        width:input.width ?? 612, height:input.height ?? 792, marginTop:margins?.top ?? 0,
        marginBottom:margins?.bottom ?? 0, marginLeft:margins?.left ?? 0, marginRight:margins?.right ?? 0,
        shouldPrintBackground:true
      });
      const data = pdf.pdfArrayBuffer();
      const path = context.ability.cacheDir + '/' + util.generateRandomUUID(true) + '.pdf';
      const file = await fs.open(path,fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY);
      try {
        await fs.write(file.fd,data.slice().buffer as ArrayBuffer);
      } finally {
        await fs.close(file);
      }
      const result = new PdfResult(path);
      if (input.base64) result.base64 = await new util.Base64Helper().encodeToString(data);
      return result;
    } finally {
      clearTimeout(timer);
      this.busy = false;
      this.ready = undefined;
    }
  }
}

export const printer: PrintTarget = new PrintTarget();

@Component
export struct PrintRenderer {
  private controller: webview.WebviewController = new webview.WebviewController();
  aboutToDisappear(): void {
    if (printer.web === this.controller) printer.web = undefined;
  }
  build() {
    Web({src:'about:blank',controller:this.controller})
      .width(1)
      .height(1)
      .opacity(0)
      .hitTestBehavior(HitTestMode.None)
      .javaScriptAccess(false)
      .fileAccess(false)
      .onControllerAttached(() => { printer.web = this.controller; })
      .onPageEnd(() => { printer.ready?.(); })
  }
}
