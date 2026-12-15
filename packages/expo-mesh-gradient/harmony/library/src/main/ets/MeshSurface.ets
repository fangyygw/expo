import { RNComponentContext } from '@rnoh/react-native-openharmony';

interface Resolution { x?: number; y?: number; }
interface Mesh {
  columns: number;
  rows: number;
  points: number[][];
  colors: number[];
  smoothsColors?: boolean;
  resolution?: Resolution;
}

function triangle(mesh: Mesh, pixels: ImageData, a: number, b: number, c: number): void {
  const x1 = mesh.points[a][0] * pixels.width;
  const y1 = mesh.points[a][1] * pixels.height;
  const x2 = mesh.points[b][0] * pixels.width;
  const y2 = mesh.points[b][1] * pixels.height;
  const x3 = mesh.points[c][0] * pixels.width;
  const y3 = mesh.points[c][1] * pixels.height;
  const divisor = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
  if (Math.abs(divisor) < 0.000001) return;
  const left = Math.max(0, Math.floor(Math.min(x1, x2, x3)));
  const top = Math.max(0, Math.floor(Math.min(y1, y2, y3)));
  const right = Math.min(pixels.width, Math.ceil(Math.max(x1, x2, x3)));
  const bottom = Math.min(pixels.height, Math.ceil(Math.max(y1, y2, y3)));
  const shifts: number[] = [16, 8, 0, 24];
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const dx = x + 0.5 - x3;
      const dy = y + 0.5 - y3;
      let u = ((y2 - y3) * dx + (x3 - x2) * dy) / divisor;
      let v = ((y3 - y1) * dx + (x1 - x3) * dy) / divisor;
      let w = 1 - u - v;
      if (Math.min(u, v, w) < -0.000001) continue;
      if (mesh.smoothsColors) {
        u *= u * (3 - 2 * u);
        v *= v * (3 - 2 * v);
        w *= w * (3 - 2 * w);
      }
      const offset = (y * pixels.width + x) * 4;
      for (let i = 0; i < 4; i++) {
        const shift = shifts[i];
        pixels.data[offset + i] = (((mesh.colors[a] >>> shift) & 255) * u +
          ((mesh.colors[b] >>> shift) & 255) * v + ((mesh.colors[c] >>> shift) & 255) * w) / (u + v + w);
      }
    }
  }
}

@Component
export struct MeshSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('draw') payload: string = '{}';
  private canvas: CanvasRenderingContext2D = new CanvasRenderingContext2D(new RenderingContextSettings(true));
  private ready: boolean = false;

  private draw(): void {
    if (!this.ready) return;
    const mesh = JSON.parse(this.payload) as Mesh;
    const count = mesh.columns * mesh.rows;
    this.canvas.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!count || count > 4096 || mesh.points?.length !== count || mesh.colors?.length !== count) return;
    const width = Math.round(Math.max(2, Math.min(512, mesh.resolution?.x ?? 160)));
    const height = Math.round(Math.max(2, Math.min(512, mesh.resolution?.y ?? 160)));
    const surface = new OffscreenCanvasRenderingContext2D(width, height);
    const data = surface.createImageData(width, height);
    for (let row = 0; row < mesh.rows - 1; row++) {
      for (let col = 0; col < mesh.columns - 1; col++) {
        const a = row * mesh.columns + col;
        const b = a + mesh.columns;
        triangle(mesh, data, a, a + 1, b);
        triangle(mesh, data, b, b + 1, a + 1);
      }
    }
    surface.putImageData(data, 0, 0);
    const bitmap = surface.transferToImageBitmap();
    this.canvas.drawImage(bitmap, 0, 0, this.canvas.width, this.canvas.height);
    bitmap.close();
  }

  build() {
    Canvas(this.canvas)
      .width('100%')
      .height('100%')
      .onReady(() => {
        this.ready = true;
        this.draw();
      })
  }
}
