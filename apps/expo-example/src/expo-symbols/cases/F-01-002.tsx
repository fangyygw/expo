import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, DataRow, Field, Note, palette } from '../../ui';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { assertCondition, getSymbolNativeModule, harmonySymbol } from '../helpers';

export default function SymbolDynamicNameCase() {
  const [name, setName] = useState('house_fill');
  const [mounted, setMounted] = useState(true);
  const [layout, setLayout] = useState('等待 onLayout');

  const symbol = harmonySymbol(name);

  function execute() {
    const nativeModule = getSymbolNativeModule();
    assertCondition(nativeModule !== null, '未检测到 SymbolModule 原生模块。');
    const available = nativeModule.isSymbolAvailable?.(name) ?? false;
    return `name.harmony="${name}"，mounted=${String(mounted)}，isSymbolAvailable=${String(available)}，onLayout=${layout}`;
  }

  return (
    <SymbolCase
      spec={symbolCases['F-01-002']}
      execute={execute}
      manual
      extraContent={(
        <>
          <View style={styles.preview}>
            {mounted
              ? (
                  <SymbolView
                    accessibilityLabel="系统图标预览"
                    fallback={<Text style={styles.fallback}>图标不可用（fallback）</Text>}
                    name={symbol}
                    onLayout={({ nativeEvent }) => {
                      const { width, height } = nativeEvent.layout;
                      setLayout(`${Math.round(width)} × ${Math.round(height)}`);
                    }}
                    size={64}
                    tintColor={palette.signal}
                  />
                )
              : <Text style={styles.fallback}>组件已卸载</Text>}
          </View>
          <Field label="name.harmony" onChangeText={setName} value={name} placeholder="例如 house_fill" />
          <ActionRow>
            <ActionButton label="房屋" onPress={() => setName('house_fill')} />
            <ActionButton label="Wi-Fi" onPress={() => setName('ohos_wifi')} tone="secondary" />
            <ActionButton label="文件夹" onPress={() => setName('ohos_folder_badge_plus')} tone="secondary" />
            <ActionButton label="不存在的名称" onPress={() => setName('missing_symbol_for_test')} tone="secondary" />
          </ActionRow>
          <ActionRow>
            <ActionButton
              label={mounted ? '卸载组件' : '挂载组件'}
              onPress={() => setMounted(value => !value)}
              tone="secondary"
            />
          </ActionRow>
          <DataRow label="当前名称" value={name || '(空字符串)'} />
          <DataRow label="挂载状态" value={mounted ? '已挂载' : '已卸载'} />
          <DataRow label="onLayout" value={layout} />
          <Note>切换不存在的名称应显示 fallback，切回有效名称无需重新挂载即可恢复图形显示。</Note>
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
    height: 128,
    justifyContent: 'center',
  },
  fallback: {
    color: palette.muted,
    fontSize: 13,
  },
});
