import { SymbolView } from 'expo-symbols';
import type { ColorValue } from 'react-native';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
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

export function execute(): string {
  if (String(Platform.OS) !== 'harmony') {
    throw new CaseConditionError('此用例直接调用 HarmonyOS 版 SymbolView 进行同步参数异常校验；Android 端 SymbolView 为 Hook 组件且非 HarmonyOS 无对应校验分支。');
  }
  const nativeModule = getSymbolNativeModule();
  assertCondition(nativeModule !== null, '未检测到 SymbolModule 原生模块。');
  assertCondition(
    nativeModule.isSymbolAvailable?.('house_fill') === true,
    'house_fill 符号不可用，无法执行参数异常校验。'
  );

  const sizeChecks: string[] = [];
  for (const invalidSize of [-1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    sizeChecks.push(
      expectErrorType(`size=${String(invalidSize)}`, RangeError, () =>
        SymbolView({ name: HARMONY_SYMBOLS.home, size: invalidSize })
      )
    );
  }

  const invalidTint = 'not-a-valid-harmony-color' as ColorValue;
  const invalidObjColor = { unsupported: true } as unknown as ColorValue;
  const colorChecks: string[] = [
    expectErrorType('tintColor="not-a-valid-harmony-color"', TypeError, () =>
      SymbolView({ name: HARMONY_SYMBOLS.home, tintColor: invalidTint })
    ),
    expectErrorType('tintColor={unsupported}', TypeError, () =>
      SymbolView({ name: HARMONY_SYMBOLS.home, tintColor: invalidObjColor })
    ),
    expectErrorType('colors=[#007AFF, invalid]', TypeError, () =>
      SymbolView({
        name: HARMONY_SYMBOLS.home,
        type: 'palette',
        colors: ['#007AFF', invalidTint],
      })
    ),
  ];

  const fallbackEl = SymbolView({
    name: HARMONY_SYMBOLS.missing,
    size: -10,
    tintColor: invalidTint,
    colors: [invalidObjColor],
  });
  assertCondition(fallbackEl !== undefined, '缺失符号走 fallback 时应正常返回元素而不抛错。');

  return [
    `[1/3] 非法 size 拦截通过（4/4）：${sizeChecks.join('；')}`,
    `[2/3] 非法颜色拦截通过（3/3）：${colorChecks.join('；')}`,
    '[3/3] fallback 分支跳过校验通过：缺失符号传入非法 size/颜色未抛异常',
  ].join('\n');
}

export default function SymbolValidationCase() {
  return <SymbolCase spec={symbolCases['F-04-001']} execute={execute} />;
}
