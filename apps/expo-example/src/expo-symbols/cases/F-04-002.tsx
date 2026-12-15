import { SymbolView, unstable_getMaterialSymbolSourceAsync } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';
import { DataRow, Note, palette } from '../../ui';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { HARMONY_SYMBOLS, assertCondition } from '../helpers';

export async function execute() {
  const source1 = await unstable_getMaterialSymbolSourceAsync('home', 24, '#007AFF');
  const source2 = await unstable_getMaterialSymbolSourceAsync(null, 32, '#000000');

  assertCondition(
    source1 === null,
    `预期 unstable_getMaterialSymbolSourceAsync('home') 返回 null，实际为 ${JSON.stringify(source1)}。`
  );
  assertCondition(
    source2 === null,
    `预期 unstable_getMaterialSymbolSourceAsync(null) 返回 null，实际为 ${JSON.stringify(source2)}。`
  );

  return `unstable_getMaterialSymbolSourceAsync('home') -> ${JSON.stringify(source1)}\nunstable_getMaterialSymbolSourceAsync(null) -> ${JSON.stringify(source2)}\n已验证 scale / resizeMode / animationSpec 传入不报错，请目检静态图标。`;
}

export default function SymbolPlatformBoundaryCase() {
  return (
    <SymbolCase
      spec={symbolCases['F-04-002']}
      execute={execute}
      manual
      extraContent={(
        <>
          <View style={styles.preview}>
            <SymbolView
              name={HARMONY_SYMBOLS.home}
              size={56}
              tintColor={palette.signal}
              scale="large"
              resizeMode="scaleAspectFill"
              animationSpec={{
                effect: { type: 'bounce', wholeSymbol: true, direction: 'up' },
                repeating: true,
                speed: 1,
              }}
              fallback={<Text style={styles.fallback}>图标不可用</Text>}
            />
          </View>
          <DataRow label="scale" value="large（HarmonyOS 忽略）" />
          <DataRow label="resizeMode" value="scaleAspectFill（HarmonyOS 忽略）" />
          <DataRow label="animationSpec" value="bounce / repeating（HarmonyOS 静态显示）" />
          <Note>
            HarmonyOS 没有 Material 图标导出接口，unstable_getMaterialSymbolSourceAsync 与 iOS 一致返回 null；
            scale、resizeMode、animationSpec 当前忽略并静态显示。
          </Note>
        </>
      )}
    />
  );
}

const styles = StyleSheet.create({
  preview: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderRadius: 12,
    height: 112,
    justifyContent: 'center',
  },
  fallback: {
    color: palette.muted,
    fontSize: 13,
  },
});
