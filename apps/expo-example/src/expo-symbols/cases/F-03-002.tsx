import { SymbolView } from 'expo-symbols';
import type { SymbolType } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { HARMONY_SYMBOLS } from '../helpers';

const BASE_PALETTE = ['#007AFF', '#FF9500', '#34C759'];

export default function SymbolTintPriorityCase() {
  const [type, setType] = useState<SymbolType>('palette');
  const [tint, setTint] = useState<string | undefined>('#FF3B30');

  function execute() {
    return `type=${type}，tintColor=${tint ?? 'undefined（已移除）'}，colors=${BASE_PALETTE.join(', ')}`;
  }

  return (
    <SymbolCase
      spec={symbolCases['F-03-002']}
      execute={execute}
      manual
      extraContent={(
        <>
          <View style={styles.preview}>
            <SymbolView
              accessibilityLabel="着色优先级预览"
              colors={BASE_PALETTE}
              fallback={<Text style={styles.fallback}>图标不可用</Text>}
              name={HARMONY_SYMBOLS.folder}
              size={88}
              tintColor={tint}
              type={type}
            />
          </View>
          <DataRow label="type" value={type} />
          <DataRow label="tintColor" value={tint ?? '未设置（恢复 colors / 系统默认）'} />
          <DataRow label="底层 colors" value={BASE_PALETTE.join(', ')} />
          <ActionRow>
            <ActionButton
              label="palette 模式"
              tone={type === 'palette' ? 'primary' : 'secondary'}
              onPress={() => setType('palette')}
            />
            <ActionButton
              label="hierarchical 模式"
              tone={type === 'hierarchical' ? 'primary' : 'secondary'}
              onPress={() => setType('hierarchical')}
            />
            <ActionButton
              label="multicolor 模式"
              tone={type === 'multicolor' ? 'primary' : 'secondary'}
              onPress={() => setType('multicolor')}
            />
          </ActionRow>
          <ActionRow>
            <ActionButton label="红色覆盖" onPress={() => setTint('#FF3B30')} />
            <ActionButton label="品牌蓝" tone="secondary" onPress={() => setTint('#007AFF')} />
            <ActionButton label="全透明" tone="secondary" onPress={() => setTint('transparent')} />
            <ActionButton label="移除 tint" tone="secondary" onPress={() => setTint(undefined)} />
          </ActionRow>
          <Note>
            tintColor 优先于 colors；设为 transparent 时图形应完全消失；移除 tintColor 后在 palette 下应恢复三色调色板，在 multicolor 下应恢复系统多色。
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
    height: 136,
    justifyContent: 'center',
  },
  fallback: {
    color: palette.muted,
    fontSize: 13,
  },
});
