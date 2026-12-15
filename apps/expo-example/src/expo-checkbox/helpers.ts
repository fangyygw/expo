export type MeasuredSize = {
  width: number;
  height: number;
};

export function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

export function assertMeasuredSize(
  label: string,
  actual: MeasuredSize | undefined,
  expected: number
): string {
  assertCondition(actual !== undefined, `${label} 的 onLayout 尚未触发，请等待布局完成后重试。`);
  assertCondition(
    Math.abs(actual.width - expected) <= 1 && Math.abs(actual.height - expected) <= 1,
    `${label} 实测尺寸 ${String(actual.width)}×${String(actual.height)}，预期 ${String(expected)}×${String(expected)}（±1 dp）。`
  );
  return `${label}=${String(Math.round(actual.width))}×${String(Math.round(actual.height))}`;
}
