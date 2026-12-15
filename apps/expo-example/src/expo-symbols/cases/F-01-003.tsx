import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';
import { DataRow, Note, Tag, palette } from '../../ui';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { HARMONY_SYMBOLS, assertCondition, getSymbolNativeModule, harmonySymbol } from '../helpers';

const emptyHarmonyName = harmonySymbol('');
const prefixedHarmonyName = harmonySymbol('sys.symbol.house_fill');

export function execute() {
  const nativeModule = getSymbolNativeModule();
  assertCondition(nativeModule !== null, '未检测到 SymbolModule 原生模块。');
  const checks = ['', 'sys.symbol.house_fill', 'missing_symbol_for_test', 'house.fill'];
  for (const name of checks) {
    assertCondition(
      nativeModule.isSymbolAvailable?.(name) === false,
      `预期 ${name || '(empty)'} 不可用，但 isSymbolAvailable 返回 true。`
    );
  }
  return '4 项非鸿蒙/无效名称查询均为 false；请核对上方 7 行均已正确渲染 fallback，且缺省 fallback 行为空白。';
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
