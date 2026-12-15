import * as ExpoSymbols from 'expo-symbols';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { assertCondition, getSymbolNativeModule } from '../helpers';

export function execute() {
  const nativeModule = getSymbolNativeModule();
  assertCondition(nativeModule !== null, '未检测到 SymbolModule 原生模块。');
  assertCondition(
    typeof nativeModule.isSymbolAvailable === 'function',
    '原生导出 SymbolModule.isSymbolAvailable 不是函数。'
  );

  assertCondition(typeof ExpoSymbols.SymbolView === 'function', 'JS 导出 SymbolView 不是函数。');
  assertCondition(
    typeof ExpoSymbols.unstable_getMaterialSymbolSourceAsync === 'function',
    'JS 导出 unstable_getMaterialSymbolSourceAsync 不是函数。'
  );

  const validNames = ['house_fill', 'ohos_wifi', 'ohos_folder_badge_plus'];
  const validResults = validNames.map(name => `${name}=${String(nativeModule.isSymbolAvailable?.(name))}`);
  assertCondition(
    nativeModule.isSymbolAvailable('house_fill') === true,
    '预期 house_fill 为可用鸿蒙系统符号，但 isSymbolAvailable 返回 false。'
  );
  assertCondition(
    nativeModule.isSymbolAvailable('ohos_wifi') === true,
    '预期 ohos_wifi 为可用鸿蒙系统符号，但 isSymbolAvailable 返回 false。'
  );

  const invalidNames = ['', 'missing_symbol_for_test', 'sys.symbol.house_fill', 'house.fill', 'bad-name!'];
  for (const name of invalidNames) {
    assertCondition(
      nativeModule.isSymbolAvailable(name) === false,
      `预期非法/不存在名称 "${name}" 返回 false，但实际返回 true。`
    );
  }

  return `原生模块与 JS 导出就绪；可用探测(${validResults.join(', ')})；非法探测(${invalidNames.length} 项全为 false)`;
}

export default function SymbolModuleExportCase() {
  return <SymbolCase spec={symbolCases['F-01-001']} execute={execute} />;
}
