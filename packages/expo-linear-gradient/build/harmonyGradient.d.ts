import type { NativeLinearGradientPoint } from './NativeLinearGradient.types';
export type HarmonyGradientStop = [color: string, position: number];
export type HarmonyBorderRadii = [
    topLeft: number,
    topRight: number,
    bottomRight: number,
    bottomLeft: number
];
export type HarmonyBorderRadiusStyle = {
    borderRadius?: unknown;
    borderTopLeftRadius?: unknown;
    borderTopRightRadius?: unknown;
    borderBottomRightRadius?: unknown;
    borderBottomLeftRadius?: unknown;
    borderTopStartRadius?: unknown;
    borderTopEndRadius?: unknown;
    borderBottomStartRadius?: unknown;
    borderBottomEndRadius?: unknown;
    borderStartStartRadius?: unknown;
    borderStartEndRadius?: unknown;
    borderEndStartRadius?: unknown;
    borderEndEndRadius?: unknown;
};
export declare function gradientGeometry(width: number, height: number, start: NativeLinearGradientPoint, end: NativeLinearGradientPoint): {
    direction: string;
    position: (location: number) => number;
} | null;
export declare function formatArgb(argb: number): string;
export declare function lerpArgb(c1: number, c2: number, t: number): number;
export declare function validateHarmonyLocations(locations: readonly number[] | null | undefined, colorCount: number): {
    valid: boolean;
    values: number[] | null;
};
/**
 * Clips projected stop positions onto ArkUI's [0, 1] gradient range by
 * linearly interpolating boundary colors at 0 and 1 when start/end extend
 * outside the view bounds, and explicitly clamping edge colors when stops
 * do not span [0, 1].
 */
export declare function clipHarmonyGradientStops(colors: readonly number[], positions: readonly number[]): HarmonyGradientStop[];
export declare function resolveHarmonyGradient(width: number, height: number, colors: readonly number[], locations: readonly number[] | null | undefined, start?: NativeLinearGradientPoint | null, end?: NativeLinearGradientPoint | null): {
    angle: string;
    stops: HarmonyGradientStop[];
} | null;
export declare function extractHarmonyBorderRadii(flat: HarmonyBorderRadiusStyle | null | undefined, isRTL?: boolean): HarmonyBorderRadii;
//# sourceMappingURL=harmonyGradient.d.ts.map