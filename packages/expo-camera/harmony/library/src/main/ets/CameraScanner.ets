import { image } from '@kit.ImageKit';
import { detectBarcode, scanBarcode, scanCore } from '@kit.ScanKit';
import { ExpoError } from '@expo-rnoh/expo-modules-core';

export interface CameraBarcodeSettings {
  barcodeTypes?: string[];
}

const formats: Map<string, scanCore.ScanType> = new Map<string, scanCore.ScanType>([
  ['aztec', scanCore.ScanType.AZTEC_CODE],
  ['codabar', scanCore.ScanType.CODABAR_CODE],
  ['code39', scanCore.ScanType.CODE39_CODE],
  ['code93', scanCore.ScanType.CODE93_CODE],
  ['code128', scanCore.ScanType.CODE128_CODE],
  ['datamatrix', scanCore.ScanType.DATAMATRIX_CODE],
  ['ean8', scanCore.ScanType.EAN8_CODE],
  ['ean13', scanCore.ScanType.EAN13_CODE],
  ['itf14', scanCore.ScanType.ITF14_CODE],
  ['pdf417', scanCore.ScanType.PDF417_CODE],
  ['qr', scanCore.ScanType.QR_CODE],
  ['upc_a', scanCore.ScanType.UPC_A_CODE],
  ['upc_e', scanCore.ScanType.UPC_E_CODE]
]);

export function cameraScanTypes(requested: string[] = []): scanCore.ScanType[] {
  if (!requested.length) return [scanCore.ScanType.ALL];
  const types: scanCore.ScanType[] = [];
  for (const name of requested) {
    const type = formats.get(name);
    if (type === undefined) throw new ExpoError('ERR_CAMERA_BARCODE_TYPE', 'Unsupported barcode type: ' + name);
    if (!types.includes(type)) types.push(type);
  }
  return types;
}

class CameraBounds {
  public origin: scanBarcode.Point;
  public size: image.Size;
  constructor(x: number, y: number, width: number, height: number) {
    this.origin = { x: x, y: y };
    this.size = { width: width, height: height };
  }
}

export class CameraBarcode {
  public type: string;
  public data: string;
  public raw: string;
  public cornerPoints: scanBarcode.Point[];
  public bounds: CameraBounds;

  constructor(item: scanBarcode.ScanResult, name: string, sx: number, sy: number) {
    this.type = name;
    this.data = item.originalValue;
    this.raw = item.originalValue;
    this.cornerPoints = (item.cornerPoints ?? []).map((pt: scanBarcode.Point): scanBarcode.Point => {
      const point: scanBarcode.Point = { x: pt.x * sx, y: pt.y * sy };
      return point;
    });
    const rect = item.scanCodeRect;
    if (rect) {
      this.bounds = new CameraBounds(rect.left * sx, rect.top * sy,
        (rect.right - rect.left) * sx, (rect.bottom - rect.top) * sy);
    } else if (this.cornerPoints.length) {
      let left = this.cornerPoints[0].x;
      let right = left;
      let top = this.cornerPoints[0].y;
      let bottom = top;
      for (const point of this.cornerPoints) {
        left = Math.min(left, point.x);
        right = Math.max(right, point.x);
        top = Math.min(top, point.y);
        bottom = Math.max(bottom, point.y);
      }
      this.bounds = new CameraBounds(left, top, right - left, bottom - top);
    } else {
      this.bounds = new CameraBounds(0, 0, 0, 0);
    }
  }
}

export function cameraBarcodes(results: scanBarcode.ScanResult[], types: scanCore.ScanType[],
  sx: number = 1, sy: number = 1): CameraBarcode[] {
  const scans: CameraBarcode[] = [];
  for (const result of results) {
    if (!types.includes(scanCore.ScanType.ALL) && !types.includes(result.scanType)) continue;
    for (const pair of formats) {
      if (pair[1] === result.scanType && result.originalValue) {
        scans.push(new CameraBarcode(result, pair[0], sx, sy));
        break;
      }
    }
  }
  return scans;
}

// Consume the existing XComponent surface. No second camera session or file is needed.
async function previewFrame(surface: string): Promise<detectBarcode.ByteImage> {
  const pixelMap = await image.createPixelMapFromSurface(surface);
  try {
    const info = await pixelMap.getImageInfo();
    const width = info.size.width;
    const height = info.size.height;
    const nv12 = info.pixelFormat === image.PixelMapFormat.NV12;
    if (!nv12 && info.pixelFormat !== image.PixelMapFormat.NV21) {
      await pixelMap.convertPixelFormat(image.PixelMapFormat.NV21);
    }
    const buffer = new ArrayBuffer(pixelMap.getPixelBytesNumber());
    await pixelMap.readPixelsToBuffer(buffer);
    if (nv12) {
      // The chroma plane in NV12 is UV interleaved, while ScanKit expects VU.
      const bytes = new Uint8Array(buffer);
      for (let i = width * height; i + 1 < bytes.length; i += 2) {
        const u = bytes[i];
        bytes[i] = bytes[i + 1];
        bytes[i + 1] = u;
      }
    }
    const input: detectBarcode.ByteImage = {
      byteBuffer: buffer, width: width, height: height, format: detectBarcode.ImageFormat.NV21
    };
    return input;
  } finally {
    await pixelMap.release();
  }
}

export class CameraScanner {
  public width: number = 0;
  public height: number = 0;
  private timer: number = -1;
  private generation: number = 0;
  private running: boolean = false;
  private signature: string = '';
  private seen: Map<string, number> = new Map<string, number>();

  public stop(): void {
    clearTimeout(this.timer);
    this.timer = -1;
    this.generation++;
    this.signature = '';
    this.seen.clear();
  }

  public start(surface: string, requested: string[], emit: (barcode: CameraBarcode) => void,
    failure: (message: string) => void): void {
    const signature = surface + '/' + requested.join(',');
    if (signature === this.signature) return;
    this.stop();
    if (!canIUse('SystemCapability.Multimedia.Scan.ScanBarcode')) {
      failure('ScanKit is not available on this device');
      return;
    }
    const types = cameraScanTypes(requested);
    this.signature = signature;
    const generation = this.generation;
    let failures = 0;
    const schedule = (): void => {
      this.timer = setTimeout(async () => {
        if (generation !== this.generation) return;
        if (this.running) {
          schedule();
          return;
        }
        this.running = true;
        try {
          const frame = await previewFrame(surface);
          if (generation !== this.generation) return;
          const detection = await detectBarcode.decodeImage(frame, { scanTypes: types, enableMultiMode: true });
          if (generation !== this.generation) return;
          failures = 0;
          const sx = this.width > 0 ? this.width / frame.width : 1;
          const sy = this.height > 0 ? this.height / frame.height : 1;
          const now = Date.now();
          this.seen.forEach((when: number, key: string) => {
            if (now - when >= 500 || now < when) this.seen.delete(key);
          });
          for (const scan of cameraBarcodes(detection.scanResults, types, sx, sy)) {
            const key = scan.type + ':' + scan.data;
            if (this.seen.has(key)) continue;
            this.seen.set(key, now);
            emit(scan);
          }
        } catch (error) {
          // A surface can briefly have no frame just after the camera opens.
          if (generation === this.generation && ++failures === 4) {
            failure('Cannot decode preview frames: ' + (error as Error).message);
          }
        } finally {
          this.running = false;
          if (generation === this.generation) schedule();
        }
      }, failures >= 4 ? 1000 : 180);
    };
    schedule();
  }
}
