import { SymbolView } from 'expo-symbols';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { DataRow, Note, Tag, palette } from '../../ui';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { HARMONY_SYMBOLS, assertCondition, getSymbolNativeModule, harmonySymbol } from '../helpers';

const emptyHarmonyName = harmonySymbol('');
const prefixedHarmonyName = harmonySymbol('sys.symbol.house_fill');

export function execute(): string {
  const checks = ['', 'sys.symbol.house_fill', 'missing_symbol_for_test', 'house.fill', 'home'];
  if (String(Platform.OS) === 'harmony') {
    const nativeModule = getSymbolNativeModule();
    assertCondition(nativeModule !== null, '未检测到 SymbolModule 原生模块。');
    for (const name of checks) {
      assertCondition(
        nativeModule.isSymbolAvailable?.(name) === false,
        `预期 "${name || '(empty)'}" 不可用，但 isSymbolAvailable 返回 true。`
      );
    }
    return [
      `[前置检查通过] ${checks.length} 项非鸿蒙/无效名称查询全部返回 false`,
      '目视核对要点：前 2 行有效鸿蒙名称正常显示房屋图标；下方 7 行非鸿蒙/无效名称均渲染 fallback 标签，最后 1 行（不传 fallback）为空白占位。',
    ].join('\n');
  }
  return [
    `[前置检查跳过] 当前平台 ${Platform.OS} 不调用 HarmonyOS isSymbolAvailable 白盒探测`,
    '目视核对要点：核对跨平台 fallback 行渲染效果与无崩溃表现。',
  ].join('\n');
}

export default function SymbolFallbackCase() {
  return (
    <SymbolCase
      spec={symbolCases['F-01-003']}
      execute={execute}
      manual
      extraContent={(
        <>
          <DataRow
            label="跨平台完整名称 (对照)"
            value={<SymbolView name={HARMONY_SYMBOLS.home} size={24} tintColor={palette.signal} fallback={<Tag tone="signal">fallback</Tag>} />}
          />
          <DataRow
            label="仅鸿蒙 ({ harmony: 'house_fill' })"
            value={<SymbolView name={harmonySymbol('house_fill')} size={24} tintColor={palette.text} fallback={<Tag tone="signal">fallback</Tag>} />}
          />
          <DataRow
            label="SF 字符串 ('house.fill')"
            value={<SymbolView name="house.fill" fallback={<Tag tone="signal">fallback</Tag>} />}
          />
          <DataRow
            label="仅 iOS ({ ios: 'house.fill' })"
            value={<SymbolView name={{ ios: 'house.fill' }} fallback={<Tag tone="signal">fallback</Tag>} />}
          />
          <DataRow
            label="仅 Android ({ android: 'home' })"
            value={<SymbolView name={{ android: 'home' }} fallback={<Tag tone="signal">fallback</Tag>} />}
          />
          <DataRow
            label="仅 Web ({ web: 'home' })"
            value={<SymbolView name={{ web: 'home' }} fallback={<Tag tone="signal">fallback</Tag>} />}
          />
          <DataRow
            label="空 harmony ('')"
            value={<SymbolView name={emptyHarmonyName} fallback={<Tag tone="signal">fallback</Tag>} />}
          />
          <DataRow
            label="带前缀 ('sys.symbol.house_fill')"
            value={<SymbolView name={prefixedHarmonyName} fallback={<Tag tone="signal">fallback</Tag>} />}
          />
          <DataRow
            label="缺失名称 + 非法 size(-1)"
            value={(
              <SymbolView
                name={HARMONY_SYMBOLS.missing}
                size={-1}
                tintColor="not-a-color"
                fallback={<Tag tone="success">跳过校验并渲染 fallback</Tag>}
              />
            )}
          />
          <DataRow
            label="缺失名称且不传 fallback"
            value={(
              <View style={styles.emptySlot}>
                <SymbolView name={HARMONY_SYMBOLS.missing} />
                <Text style={styles.emptyHint}>（空白占位）</Text>
              </View>
            )}
          />
          <Note>HarmonyOS 仅读取 name.harmony 字段，不做其他平台名称自动转换；走 fallback 时不校验 size 和颜色。</Note>
        </>
      )}
    />
  );
}

const styles = StyleSheet.create({
  emptySlot: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  emptyHint: {
    color: palette.faint,
    fontSize: 12,
  },
});
