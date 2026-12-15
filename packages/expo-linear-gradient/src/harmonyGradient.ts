import type { NativeLinearGradientPoint } from './NativeLinearGradient.types';

// ArkUI's gradient line is centered on the view and spans the projections
// of its corners. Expo instead specifies two endpoints in view coordinates.
export function gradientGeometry(
  width: number,
  height: number,
  start: NativeLinearGradientPoint,
  end: NativeLinearGradientPoint
) {
  const dx = (end[0] - start[0]) * width;
  const dy = (end[1] - start[1]) * height;
  const span = Math.abs(dx) * width + Math.abs(dy) * height;
  if (span === 0) return null;
  const origin = (start[0] - 0.5) * width * dx + (start[1] - 0.5) * height * dy;
  const lengthSquared = dx * dx + dy * dy;
  const degrees = (Math.atan2(dx, -dy) * 180) / Math.PI;
  return {
    direction: ((degrees + 360) % 360) + 'deg',
    position: (location: number) => 0.5 + (origin + lengthSquared * location) / span,
  };
}
