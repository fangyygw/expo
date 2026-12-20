import * as ExpoSymbols from 'expo-symbols';
import { Platform } from 'react-native';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import {
  assertCondition,
  getSymbolNativeModule,
  getSymbolNativeViewManager,
  getSymbolViewConfig,
} from '../helpers';

const EXPECTED_VIEW_PROPS = ['name', 'size', 'weight', 'tintColor', 'type', 'colors'] as const;

export function execute(): string {
  const logs: string[] = [];

  assertCondition(typeof ExpoSymbols.SymbolView === 'function', 'JS 导出 SymbolView 不是函数。');
  assertCondition(
    typeof ExpoSymbols.unstable_getMaterialSymbolSourceAsync === 'function',
    'JS 导出 unstable_getMaterialSymbolSourceAsync 不是函数。'
  );
  logs.push('[JS] 导出检查通过：SymbolView、unstable_getMaterialSymbolSourceAsync');

  if (String(Platform.OS) === 'harmony') {
    const nativeModule = getSymbolNativeModule();
    assertCondition(nativeModule !== null, '未检测到 SymbolModule 原生模块。');
    assertCondition(
      typeof nativeModule.isSymbolAvailable === 'function',
      '原生导出 SymbolModule.isSymbolAvailable 不是函数。'
    );
    logs.push('[1/3] 原生模块检查通过：SymbolModule 已注册（含 isSymbolAvailable）');

    const nativeView = getSymbolNativeViewManager();
    assertCondition(nativeView != null, '未检测到 SymbolModule 原生视图管理器。');
    const viewConfig = getSymbolViewConfig();
    if (viewConfig?.validAttributes) {
      const missingProps = EXPECTED_VIEW_PROPS.filter(prop => !viewConfig.validAttributes?.[prop]);
      assertCondition(
        missingProps.length === 0,
        `SymbolModule 缺少视图属性注册：${missingProps.join(', ')}`
      );
      logs.push(
        `[2/3] 原生视图属性检查通过：已注册全部 ${EXPECTED_VIEW_PROPS.length} 个属性（${EXPECTED_VIEW_PROPS.join(', ')}）`
      );
    } else {
      logs.push('[2/3] 原生视图管理器检查通过：SymbolModule 已注册');
    }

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
    logs.push(
      `[3/3] 符号探测通过：可用（${validResults.join(', ')}）；非法/不存在名称（${invalidNames.length} 项全为 false）`
    );
  } else if (Platform.OS === 'ios') {
    const nativeModule = getSymbolNativeModule();
    assertCondition(nativeModule !== null, 'iOS 平台未检测到 SymbolModule 原生模块。');
    const nativeView = getSymbolNativeViewManager();
    assertCondition(nativeView != null, 'iOS 平台未检测到 SymbolModule 原生视图管理器。');
    logs.push('[iOS] 原生模块与视图管理器检查通过：SymbolModule 已注册');
  } else if (Platform.OS === 'android') {
    const nativeModule = getSymbolNativeModule();
    assertCondition(nativeModule === null, 'Android 平台应为纯 JS Material Symbols 实现，预期 SymbolModule 为 null。');
    logs.push('[Android] 纯 JS Material Symbols 模式检查通过：SymbolModule === null');
  }

  return logs.join('\n');
}

export default function SymbolModuleExportCase() {
  return <SymbolCase spec={symbolCases['F-01-001']} execute={execute} />;
}
