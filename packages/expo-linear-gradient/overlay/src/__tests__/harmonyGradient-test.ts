import {
  clipHarmonyGradientStops,
  extractHarmonyBorderRadii,
  formatArgb,
  gradientGeometry,
  lerpArgb,
  resolveHarmonyGradient,
  validateHarmonyLocations,
} from '../harmonyGradient';

describe('harmonyGradient', () => {
  it('computes geometry for vertical, horizontal, diagonal, and degenerate endpoints', () => {
    const vertical = gradientGeometry(200, 100, [0, 0.25], [0, 0.75]);
    expect(vertical).not.toBeNull();
    expect(vertical!.direction).toBe('180deg');
    expect(vertical!.position(0)).toBeCloseTo(0.25);
    expect(vertical!.position(0.5)).toBeCloseTo(0.5);
    expect(vertical!.position(1)).toBeCloseTo(0.75);

    const horizontal = gradientGeometry(200, 100, [0, 0.5], [1, 0.5]);
    expect(horizontal!.direction).toBe('90deg');
    expect(horizontal!.position(0)).toBeCloseTo(0);
    expect(horizontal!.position(1)).toBeCloseTo(1);

    const diagonal = gradientGeometry(300, 100, [0, 0], [1, 1]);
    expect(diagonal!.position(0)).toBeCloseTo(0);
    expect(diagonal!.position(1)).toBeCloseTo(1);
    expect(parseFloat(diagonal!.direction)).toBeCloseTo(108.43494882, 5);

    expect(gradientGeometry(12, 14, [0, 0], [0, 0])).toBeNull();
    expect(gradientGeometry(0, 100, [0, 0], [1, 1])).toBeNull();
    expect(gradientGeometry(100, 100, [Number.NaN, 0], [1, 1])).toBeNull();
  });

  it('interpolates opaque and alpha ARGB colors cleanly', () => {
    expect(formatArgb(0xffff453a)).toBe('#ffff453a');
    expect(formatArgb(0x00000000)).toBe('#00000000');

    // Opaque midpoint red -> green
    expect(formatArgb(lerpArgb(0xffff0000, 0xff00ff00, 0.5))).toBe('#ff808000');

    // Premultiplied alpha: opaque blue -> transparent stays pure translucent blue
    expect(formatArgb(lerpArgb(0xff007aff, 0x00000000, 0.5))).toBe('#80007aff');
    expect(lerpArgb(0x00000000, 0x00000000, 0.5)).toBe(0);
  });

  it('clips out-of-bounds endpoints onto [0, 1] by interpolating boundary colors', () => {
    // [-0.5, 0.5] -> [1.5, 0.5]: view sees 25%..75% of the ramp
    const extended = resolveHarmonyGradient(
      300,
      100,
      [0xffff0000, 0xff0000ff],
      null,
      [-0.5, 0.5],
      [1.5, 0.5]
    );
    expect(extended).not.toBeNull();
    expect(extended!.angle).toBe('90deg');
    expect(extended!.stops).toEqual([
      [formatArgb(lerpArgb(0xffff0000, 0xff0000ff, 0.25)), 0],
      [formatArgb(lerpArgb(0xffff0000, 0xff0000ff, 0.75)), 1],
    ]);

    // [0.5, 0.5] -> [1.8, 0.5]: solid start on left half, interpolated at right edge
    const shifted = resolveHarmonyGradient(
      300,
      100,
      [0xffff0000, 0xff00ff00],
      null,
      [0.5, 0.5],
      [1.8, 0.5]
    );
    expect(shifted!.stops).toHaveLength(3);
    expect(shifted!.stops[0]).toEqual(['#ffff0000', 0]);
    expect(shifted!.stops[1]![0]).toBe('#ffff0000');
    expect(shifted!.stops[1]![1]).toBeCloseTo(0.5);
    expect(shifted!.stops[2]![0]).toBe(formatArgb(lerpArgb(0xffff0000, 0xff00ff00, 5 / 13)));
    expect(shifted!.stops[2]![1]).toBe(1);
  });

  it('extends partial locations and preserves hard stops', () => {
    const partial = resolveHarmonyGradient(
      200,
      100,
      [0xffff0000, 0xffffff00, 0xff0000ff],
      [0.2, 0.65, 0.85],
      [0, 0.5],
      [1, 0.5]
    );
    expect(partial!.stops.map((s) => s[1])).toEqual([0, 0.2, 0.65, 0.85, 1]);
    expect(partial!.stops[0]![0]).toBe('#ffff0000');
    expect(partial!.stops[4]![0]).toBe('#ff0000ff');

    const hardStop = resolveHarmonyGradient(
      200,
      100,
      [0xff111920, 0xff111920, 0xff72d8ff, 0xff7b61ff],
      [0, 0.5, 0.5, 1],
      [0, 0.5],
      [1, 0.5]
    );
    expect(hardStop!.stops).toEqual([
      ['#ff111920', 0],
      ['#ff111920', 0.5],
      ['#ff72d8ff', 0.5],
      ['#ff7b61ff', 1],
    ]);

    // All stops <= 0 clamp to last color; all >= 1 clamp to first color
    expect(clipHarmonyGradientStops([0xffff0000, 0xff0000ff], [-2, -0.5])).toEqual([
      ['#ff0000ff', 0],
      ['#ff0000ff', 1],
    ]);
    expect(clipHarmonyGradientStops([0xffff0000, 0xff0000ff], [1.2, 2.5])).toEqual([
      ['#ffff0000', 0],
      ['#ffff0000', 1],
    ]);
  });

  it('rejects invalid colors and locations', () => {
    expect(resolveHarmonyGradient(200, 100, [0xff248a3d], null)).toBeNull();
    expect(validateHarmonyLocations([0, 0.5], 3).valid).toBe(false);
    expect(validateHarmonyLocations([0.8, 0.2], 2).valid).toBe(false);
    expect(validateHarmonyLocations([-0.2, 1], 2).valid).toBe(false);
    expect(validateHarmonyLocations([0, Number.NaN], 2).valid).toBe(false);
    expect(validateHarmonyLocations([0, 1.2], 2).valid).toBe(false);
    expect(validateHarmonyLocations(null, 2)).toEqual({ valid: true, values: null });
    expect(validateHarmonyLocations([0, 0.5, 0.5, 1], 4)).toEqual({
      valid: true,
      values: [0, 0.5, 0.5, 1],
    });
  });

  it('extracts uniform, per-corner, and RTL border radii safely', () => {
    expect(extractHarmonyBorderRadii(undefined)).toEqual([0, 0, 0, 0]);
    expect(extractHarmonyBorderRadii({ borderRadius: 20 })).toEqual([20, 20, 20, 20]);
    expect(
      extractHarmonyBorderRadii({
        borderRadius: 10,
        borderTopLeftRadius: 34,
        borderBottomRightRadius: 34,
        borderTopRightRadius: 6,
      })
    ).toEqual([34, 6, 34, 10]);
    expect(
      extractHarmonyBorderRadii({ borderTopStartRadius: 12, borderBottomEndRadius: 24 }, false)
    ).toEqual([12, 0, 24, 0]);
    expect(
      extractHarmonyBorderRadii({ borderTopStartRadius: 12, borderBottomEndRadius: 24 }, true)
    ).toEqual([0, 12, 0, 24]);
    expect(extractHarmonyBorderRadii({ borderRadius: -5, borderTopLeftRadius: Number.NaN })).toEqual([
      0, 0, 0, 0,
    ]);
  });
});
