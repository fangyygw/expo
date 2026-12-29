import { LengthMetricsUnit } from '@kit.ArkUI';
import { RNComponentContext } from '@rnoh/react-native-openharmony';

interface Resolution {
  x?: number;
  y?: number;
}

interface MeshPayload {
  columns?: number;
  rows?: number;
  points?: number[][];
  colors?: (number | null | undefined)[];
  smoothsColors?: boolean;
  resolution?: Resolution;
}

const DEFAULT_RESOLUTION: number = 8;
const MAX_RESOLUTION: number = 64;
const MAX_RASTER_CELLS_PER_AXIS: number = 32;
const MAX_OFFSCREEN_SIDE: number = 160;
const MAX_CONTROL_POINTS: number = 4096;

function parseResolutionStep(value: number | undefined): number {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 1) {
    return Math.min(MAX_RESOLUTION, Math.floor(value));
  }
  return DEFAULT_RESOLUTION;
}

function parseColor(value: number | null | undefined): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value >>> 0;
  }
  return 0;
}

function cubicBezier(p1: number, c1: number, c2: number, p2: number, t: number): number {
  const mt: number = 1 - t;
  const mt2: number = mt * mt;
  const t2: number = t * t;
  return mt2 * mt * p1 + 3 * mt2 * t * c1 + 3 * mt * t2 * c2 + t2 * t * p2;
}

function interpolateColor(c1: number, c2: number, t: number, smooth: boolean): number {
  const w: number = smooth ? t * t * (3 - 2 * t) : t;
  const inv: number = 1 - w;
  const a: number = Math.round(((c1 >>> 24) & 255) * inv + ((c2 >>> 24) & 255) * w);
  const r: number = Math.round(((c1 >>> 16) & 255) * inv + ((c2 >>> 16) & 255) * w);
  const g: number = Math.round(((c1 >>> 8) & 255) * inv + ((c2 >>> 8) & 255) * w);
  const b: number = Math.round((c1 & 255) * inv + (c2 & 255) * w);
  return (((a & 255) << 24) | ((r & 255) << 16) | ((g & 255) << 8) | (b & 255)) >>> 0;
}

function rasterizeTriangle(
  posX: Float32Array,
  posY: Float32Array,
  colors: Uint32Array,
  pixels: ImageData,
  a: number,
  b: number,
  c: number,
  smoothBarycentric: boolean
): void {
  const width: number = pixels.width;
  const height: number = pixels.height;
  const x1: number = posX[a] * width;
  const y1: number = posY[a] * height;
  const x2: number = posX[b] * width;
  const y2: number = posY[b] * height;
  const x3: number = posX[c] * width;
  const y3: number = posY[c] * height;
  const divisor: number = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
  if (Math.abs(divisor) < 0.000001) {
    return;
  }

  const left: number = Math.max(0, Math.floor(Math.min(x1, x2, x3)));
  const top: number = Math.max(0, Math.floor(Math.min(y1, y2, y3)));
  const right: number = Math.min(width, Math.ceil(Math.max(x1, x2, x3)));
  const bottom: number = Math.min(height, Math.ceil(Math.max(y1, y2, y3)));
  if (left >= right || top >= bottom) {
    return;
  }

  const ca: number = colors[a];
  const cb: number = colors[b];
  const cc: number = colors[c];
  const ra: number = (ca >>> 16) & 255;
  const ga: number = (ca >>> 8) & 255;
  const ba: number = ca & 255;
  const aa: number = (ca >>> 24) & 255;
  const rb: number = (cb >>> 16) & 255;
  const gb: number = (cb >>> 8) & 255;
  const bb: number = cb & 255;
  const ab: number = (cb >>> 24) & 255;
  const rc: number = (cc >>> 16) & 255;
  const gc: number = (cc >>> 8) & 255;
  const bc: number = cc & 255;
  const ac: number = (cc >>> 24) & 255;
  const data: Uint8ClampedArray = pixels.data;

  for (let y = top; y < bottom; y++) {
    const dy: number = y + 0.5 - y3;
    const rowOffset: number = y * width;
    for (let x = left; x < right; x++) {
      const dx: number = x + 0.5 - x3;
      let u: number = ((y2 - y3) * dx + (x3 - x2) * dy) / divisor;
      let v: number = ((y3 - y1) * dx + (x1 - x3) * dy) / divisor;
      let w: number = 1 - u - v;
      if (u < -0.000001 || v < -0.000001 || w < -0.000001) {
        continue;
      }
      if (u < 0) {
        u = 0;
      }
      if (v < 0) {
        v = 0;
      }
      if (w < 0) {
        w = 0;
      }
      if (smoothBarycentric) {
        u = u * u * (3 - 2 * u);
        v = v * v * (3 - 2 * v);
        w = w * w * (3 - 2 * w);
      }
      const sum: number = u + v + w;
      if (sum <= 0) {
        continue;
      }
      const invSum: number = 1 / sum;
      const offset: number = (rowOffset + x) * 4;
      data[offset] = (ra * u + rb * v + rc * w) * invSum;
      data[offset + 1] = (ga * u + gb * v + gc * w) * invSum;
      data[offset + 2] = (ba * u + bb * v + bc * w) * invSum;
      data[offset + 3] = (aa * u + ab * v + ac * w) * invSum;
    }
  }
}

@Component
export struct MeshSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop tag: number = 0;
  @Prop props: Record<string, Object> = {};
  @Prop @Watch('draw') revision: number = 0;
  private canvas: CanvasRenderingContext2D = new CanvasRenderingContext2D(new RenderingContextSettings(true));
  private ready: boolean = false;

  aboutToDisappear(): void {
    this.ready = false;
  }

  private draw(): void {
    if (!this.ready) {
      return;
    }
    try {
      const canvasWidth: number = this.canvas.width;
    const canvasHeight: number = this.canvas.height;
    if (canvasWidth <= 0 || canvasHeight <= 0) {
      return;
    }
    this.canvas.clearRect(0, 0, canvasWidth, canvasHeight);

    const mesh: MeshPayload = this.props as MeshPayload;

    const cols: number = typeof mesh.columns === 'number' && Number.isSafeInteger(mesh.columns) ? mesh.columns : 0;
    const rows: number = typeof mesh.rows === 'number' && Number.isSafeInteger(mesh.rows) ? mesh.rows : 0;
    if (cols < 2 || rows < 2) {
      return;
    }
    const count: number = cols * rows;
    if (count > MAX_CONTROL_POINTS) {
      return;
    }
    if (!Array.isArray(mesh.points) || !Array.isArray(mesh.colors)) {
      return;
    }
    if (mesh.points.length < count || mesh.colors.length < count) {
      return;
    }

    const ctrlX: Float32Array = new Float32Array(count);
    const ctrlY: Float32Array = new Float32Array(count);
    const ctrlColors: Uint32Array = new Uint32Array(count);
    for (let i = 0; i < count; i++) {
      const pt: number[] = mesh.points[i];
      if (!Array.isArray(pt) || pt.length < 2 || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) {
        return;
      }
      ctrlX[i] = pt[0];
      ctrlY[i] = pt[1];
      ctrlColors[i] = parseColor(mesh.colors[i]);
    }

    const smoothsColors: boolean = mesh.smoothsColors !== false;
    const rawStepsX: number = parseResolutionStep(mesh.resolution?.x);
    const rawStepsY: number = parseResolutionStep(mesh.resolution?.y);
    const stepsX: number = Math.max(1, Math.min(rawStepsX, Math.floor(MAX_RASTER_CELLS_PER_AXIS / (cols - 1))));
    const stepsY: number = Math.max(1, Math.min(rawStepsY, Math.floor(MAX_RASTER_CELLS_PER_AXIS / (rows - 1))));
    const xLen: number = (cols - 1) * stepsX + 1;
    const yLen: number = (rows - 1) * stepsY + 1;
    const totalVertices: number = xLen * yLen;

    const posX: Float32Array = new Float32Array(totalVertices);
    const posY: Float32Array = new Float32Array(totalVertices);
    const vColors: Uint32Array = new Uint32Array(totalVertices);

    // Horizontal cubic curves along each control row
    for (let row = 0; row < rows; row++) {
      const gy: number = row * stepsY;
      const rowBase: number = gy * xLen;
      for (let col = 0; col < cols; col++) {
        const srcIdx: number = row * cols + col;
        const dstIdx: number = rowBase + col * stepsX;
        const x1: number = ctrlX[srcIdx];
        const y1: number = ctrlY[srcIdx];
        const c1: number = ctrlColors[srcIdx];
        posX[dstIdx] = x1;
        posY[dstIdx] = y1;
        vColors[dstIdx] = c1;

        if (col < cols - 1) {
          const nextIdx: number = srcIdx + 1;
          const x2: number = ctrlX[nextIdx];
          const y2: number = ctrlY[nextIdx];
          const c2: number = ctrlColors[nextIdx];
          const delta: number = (x2 - x1) * 0.5;
          const cx1: number = col === 0 ? x1 : x1 + delta;
          const cx2: number = col === cols - 2 ? x2 : x2 - delta;
          for (let i = 1; i < stepsX; i++) {
            const t: number = i / stepsX;
            const subIdx: number = dstIdx + i;
            posX[subIdx] = cubicBezier(x1, cx1, cx2, x2, t);
            posY[subIdx] = cubicBezier(y1, y1, y2, y2, t);
            vColors[subIdx] = interpolateColor(c1, c2, t, smoothsColors);
          }
        }
      }
    }

    // Vertical cubic curves along every subdivided column
    for (let row = 0; row < rows - 1; row++) {
      const topRowOffset: number = row * stepsY * xLen;
      const bottomRowOffset: number = (row + 1) * stepsY * xLen;
      for (let gx = 0; gx < xLen; gx++) {
        const idx1: number = topRowOffset + gx;
        const idx2: number = bottomRowOffset + gx;
        const x1: number = posX[idx1];
        const y1: number = posY[idx1];
        const c1: number = vColors[idx1];
        const x2: number = posX[idx2];
        const y2: number = posY[idx2];
        const c2: number = vColors[idx2];
        const delta: number = (y2 - y1) * 0.5;
        const cy1: number = row === 0 ? y1 : y1 + delta;
        const cy2: number = row === rows - 2 ? y2 : y2 - delta;
        for (let i = 1; i < stepsY; i++) {
          const t: number = i / stepsY;
          const subIdx: number = (row * stepsY + i) * xLen + gx;
          posX[subIdx] = cubicBezier(x1, x1, x2, x2, t);
          posY[subIdx] = cubicBezier(y1, cy1, cy2, y2, t);
          vColors[subIdx] = interpolateColor(c1, c2, t, smoothsColors);
        }
      }
    }

    const scale: number = Math.min(1, MAX_OFFSCREEN_SIDE / Math.max(canvasWidth, canvasHeight));
    const width: number = Math.max(2, Math.round(canvasWidth * scale));
    const height: number = Math.max(2, Math.round(canvasHeight * scale));
    const surface: OffscreenCanvasRenderingContext2D = new OffscreenCanvasRenderingContext2D(
      width,
      height,
      new RenderingContextSettings(true),
      LengthMetricsUnit.PX
    );
    const data: ImageData = surface.createImageData(width, height);
    const smoothBarycentric: boolean = smoothsColors && stepsX === 1 && stepsY === 1;

    for (let gy = 0; gy < yLen - 1; gy++) {
      const rowOffset: number = gy * xLen;
      for (let gx = 0; gx < xLen - 1; gx++) {
        const a: number = rowOffset + gx;
        const b: number = a + 1;
        const c: number = a + xLen;
        const d: number = c + 1;
        rasterizeTriangle(posX, posY, vColors, data, a, c, d, smoothBarycentric);
        rasterizeTriangle(posX, posY, vColors, data, a, b, d, smoothBarycentric);
      }
    }

    surface.putImageData(data, 0, 0);
    const bitmap: ImageBitmap = surface.transferToImageBitmap();
    try {
      this.canvas.drawImage(bitmap, 0, 0, canvasWidth, canvasHeight);
    } finally {
      bitmap.close();
    }
    } catch (error) {
      console.warn('[ExpoMeshGradient] draw failed: ' + (error as Error).message);
    }
  }

  build() {
    Canvas(this.canvas)
      .width('100%')
      .height('100%')
      .hitTestBehavior(HitTestMode.None)
      .onReady(() => {
        this.ready = true;
        this.draw();
      })
  }
}
