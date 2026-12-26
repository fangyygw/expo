import { util } from '@kit.ArkTS';
import { BusinessError, print } from '@kit.BasicServicesKit';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { http } from '@kit.NetworkKit';
import {
  AsyncFunction,
  Constant,
  ExpoError,
  ExpoModuleContext,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { printer, PrintOptions } from './PrintRenderer';

interface PreparedDocument {
  uri: string;
  tempPath?: string;
}

function isHttpUri(uri: string): boolean {
  const lower = uri.toLowerCase();
  return lower.startsWith('http://') || lower.startsWith('https://');
}

async function writeTempPdf(context: ExpoModuleContext, buffer: ArrayBuffer): Promise<PreparedDocument> {
  if (buffer.byteLength === 0) {
    throw new ExpoError('ERR_PRINT_EMPTY', 'PDF document is empty');
  }
  const path = context.ability.cacheDir + '/' + util.generateRandomUUID(true) + '.pdf';
  const mode = fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY | fs.OpenMode.TRUNC;
  const file = await fs.open(path, mode);
  let wrote = false;
  try {
    let offset = 0;
    while (offset < buffer.byteLength) {
      const chunk = offset === 0 ? buffer : buffer.slice(offset);
      const written = await fs.write(file.fd, chunk);
      if (written <= 0) {
        throw new ExpoError('ERR_PRINT_WRITE', 'Failed to write temporary PDF');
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
        // Ignore cleanup error.
      }
    }
  }
  return { uri: fileUri.getUriFromPath(path), tempPath: path };
}

async function prepareDocument(context: ExpoModuleContext, options: PrintOptions): Promise<PreparedDocument> {
  if (options.uri) {
    const uri = options.uri;
    if (uri.startsWith('data:')) {
      const marker = uri.indexOf(';base64,');
      if (marker < 0) {
        throw new ExpoError('ERR_PRINT_URI', 'Expected base64 PDF data URI');
      }
      const bytes = await new util.Base64Helper().decode(uri.substring(marker + 8));
      return await writeTempPdf(context, bytes.slice().buffer as ArrayBuffer);
    }
    if (isHttpUri(uri)) {
      const request = http.createHttp();
      try {
        const response = await request.request(uri, { expectDataType: http.HttpDataType.ARRAY_BUFFER });
        if (response.responseCode < 200 || response.responseCode >= 300) {
          throw new ExpoError('ERR_PRINT_DOWNLOAD', 'HTTP status ' + String(response.responseCode));
        }
        const payload = response.result as ArrayBuffer;
        if (!(payload instanceof ArrayBuffer) || payload.byteLength === 0) {
          throw new ExpoError('ERR_PRINT_DOWNLOAD', 'Empty PDF download response');
        }
        return await writeTempPdf(context, payload);
      } finally {
        request.destroy();
      }
    }
    if (uri.startsWith('file:///')) {
      let path = uri.substring(7);
      try {
        path = decodeURIComponent(path);
      } catch (error) {
        // Keep raw path.
      }
      return { uri: fileUri.getUriFromPath(path) };
    }
    if (uri.startsWith('/')) {
      return { uri: fileUri.getUriFromPath(uri) };
    }
    return { uri: uri };
  }
  const generated = await printer.generate(context, options);
  let tempPath: string | undefined = undefined;
  try {
    tempPath = new fileUri.FileUri(generated.uri).path;
  } catch (error) {
    tempPath = undefined;
  }
  return { uri: generated.uri, tempPath: tempPath };
}

function scheduleCleanup(task: print.PrintTask, tempPath: string): void {
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) {
      return;
    }
    cleaned = true;
    fs.unlink(tempPath).catch(() => {
      // Ignore cleanup error if already removed.
    });
  };
  try {
    task.on('succeed', cleanup);
    task.on('cancel', cleanup);
    task.on('fail', cleanup);
  } catch (error) {
    // PrintTask listener registration is best-effort.
  }
}

export class PrintModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoPrint');
      const orientation: Record<string, string> = { 'portrait': 'portrait', 'landscape': 'landscape' };
      Constant('Orientation', (): Record<string, string> => orientation);
      AsyncFunction('printToFileAsync', (args: Object[]) => printer.generate(this.appContext, (args[0] as PrintOptions | undefined) ?? {}));
      AsyncFunction('print', async (args: Object[]): Promise<null> => {
        const options: PrintOptions = (args[0] as PrintOptions | undefined) ?? {};
        if (!options.uri && !options.html) {
          throw new ExpoError('ERR_PRINT_OPTIONS', 'Must provide either `html` or `uri` to print');
        }
        const doc = await prepareDocument(this.appContext, options);
        try {
          const task = await print.print([doc.uri], this.appContext.ability);
          if (doc.tempPath) {
            scheduleCleanup(task, doc.tempPath);
          }
          return null;
        } catch (error) {
          if (doc.tempPath) {
            fs.unlink(doc.tempPath).catch(() => {
              // Ignore cleanup failure.
            });
          }
          const err = error as BusinessError;
          const codeText = err.code !== undefined ? ` (code ${err.code})` : '';
          throw new ExpoError('ERR_PRINT_FAILED', `${err.message ?? 'Print failed'}${codeText}`);
        }
      });
    });
  }
}
