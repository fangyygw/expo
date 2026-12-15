import { SymbolView } from 'expo-symbols';
import type { ColorValue } from 'react-native';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { HARMONY_SYMBOLS, assertCondition, getSymbolNativeModule } from '../helpers';

function expectErrorType(
  label: string,
  expectedType: ErrorConstructor,
  invoke: () => unknown
): string {
  try {
    invoke();
  } catch (error) {
    if (error instanceof expectedType) {
      return `${label} -> ${expectedType.name}`;
    }
    const actual = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    throw new Error(`${label}：预期抛出 ${expectedType.name}，实际 ${actual}`);
  }
  throw new Error(`${label}：预期抛出 ${expectedType.name}，但未抛出异常。`);
}

export function execute() {
  const nativeModule = getSymbolNativeModule();
  assertCondition(nativeModule !== null, '未检测到 SymbolModule 原生模块。');
  assertCondition(
    nativeModule.isSymbolAvailable?.('house_fill') === true,
    'house_fill 符号不可用，无法执行参数异常校验。'
  );

  const results: string[] = [];

  for (const invalidSize of [-1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    results.push(
      expectErrorType(`size=${String(invalidSize)}`, RangeError, () =>
        SymbolView({ name: HARMONY_SYMBOLS.home, size: invalidSize })
      )
    );
  }

  const invalidTint = 'not-a-valid-harmony-color' as ColorValue;
  const invalidObjColor = { unsupported: true } as unknown as ColorValue;
  results.push(
    expectErrorType('tintColor="not-a-valid-harmony-color"', TypeError, () =>
      SymbolView({ name: HARMONY_SYMBOLS.home, tintColor: invalidTint })
    )
  );
  results.push(
    expectErrorType('tintColor={unsupported}', TypeError, () =>
      SymbolView({ name: HARMONY_SYMBOLS.home, tintColor: invalidObjColor })
    )
  );
  results.push(
    expectErrorType('colors=[#007AFF, invalid]', TypeError, () =>
      SymbolView({
        name: HARMONY_SYMBOLS.home,
        type: 'palette',
        colors: ['#007AFF', invalidTint],
      })
    )
  );

  const fallbackEl = SymbolView({
    name: HARMONY_SYMBOLS.missing,
    size: -10,
    tintColor: invalidTint,
    colors: [invalidObjColor],
  });
  assertCondition(fallbackEl !== undefined, '缺失符号走 fallback 时应正常返回元素而不抛错。');
  results.push('fallback(missing + invalid props) -> 未抛错');

  return results.join('\n');
}

export default function SymbolValidationCase() {
  return <SymbolCase spec={symbolCases['F-04-001']} execute={execute} />;
}
