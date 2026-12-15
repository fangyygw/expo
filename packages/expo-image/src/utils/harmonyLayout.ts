import type { ImageSource, ImageContentFit, ImageContentPositionObject } from '../Image.types';

type Size = { width: number; height: number };
export function selectSource(input: ImageSource[], layout: Size, density: number) {
  if (input.length < 2) return input[0];
  if (!layout.width || !layout.height) return undefined;
  const area = layout.width * layout.height * density * density;
  let selected = input[0];
  let distance = Infinity;
  for (const item of input) {
    if (!item.width || !item.height) continue;
    const pixels =
      item.width * item.height * ((item as ImageSource & { scale?: number }).scale ?? 1) ** 2;
    const score = Math.abs(1 - pixels / area);
    if (score < distance) {
      selected = item;
      distance = score;
    }
  }
  return selected;
}

function offset(free: number, edge?: string | number, opposite?: string | number) {
  const value = edge ?? opposite ?? '50%';
  let n =
    typeof value === 'number'
      ? value
      : value === 'center'
        ? free / 2
        : parseFloat(value) * (value.endsWith('%') ? free / 100 : 1);
  if (!Number.isFinite(n)) n = free / 2;
  return edge === undefined && opposite !== undefined ? free - n : n;
}

export function imageFrame(
  box: Size,
  image: Size,
  fit: ImageContentFit = 'cover',
  position: ImageContentPositionObject = {}
) {
  if (!box.width || !box.height || !image.width || !image.height || fit === 'fill') return;
  const x = box.width / image.width,
    y = box.height / image.height;
  const ratio =
    fit === 'cover'
      ? Math.max(x, y)
      : fit === 'contain'
        ? Math.min(x, y)
        : fit === 'scale-down'
          ? Math.min(x, y, 1)
          : 1;
  const width = image.width * ratio,
    height = image.height * ratio;
  return {
    position: 'absolute' as const,
    width,
    height,
    left: offset(
      box.width - width,
      'left' in position ? position.left : undefined,
      'right' in position ? position.right : undefined
    ),
    top: offset(
      box.height - height,
      'top' in position ? position.top : undefined,
      'bottom' in position ? position.bottom : undefined
    ),
  };
}
