import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { HARMONY_SYMBOLS } from '../helpers';

const SIZE_OPTIONS = [24, 48, 72, 96, 0] as const;

export default function SymbolSizeLayoutCase() {
  const [size, setSize] = useState<number>(48);
  const [customBox, setCustomBox] = useState(false);
  const [layout, setLayout] = useState('等待 onLayout');

  function execute() {
    const expectedContainer = customBox ? '120 × 120' : `${size} × ${size}`;
    return `size=${size}，style 覆盖=${String(customBox)}，预期容器=${expectedContainer}，实际 onLayout=${layout}`;
  }

  return (
    <SymbolCase
      spec={symbolCases['F-02-001']}
      execute={execute}
      manual
      extraContent={(
        <>
          <View style={styles.stage}>
            <SymbolView
              name={HARMONY_SYMBOLS.home}
              size={size}
              tintColor={palette.signal}
              style={[
                styles.symbolFrame,
                customBox ? styles.overrideBox : null,
              ]}
              onLayout={({ nativeEvent }) => {
                const { width, height } = nativeEvent.layout;
                setLayout(`${Math.round(width)} × ${Math.round(height)}`);
              }}
              fallback={<Text style={styles.fallback}>图标不可用</Text>}
            />
          </View>
          <ActionRow>
            {SIZE_OPTIONS.map(option => (
              <ActionButton
                key={option}
                label={option === 0 ? 'size=0（隐藏）' : `size=${option}`}
                tone={size === option ? 'primary' : 'secondary'}
                onPress={() => setSize(option)}
              />
            ))}
          </ActionRow>
          <ActionRow>
            <ActionButton
              label={customBox ? '恢复默认 size×size 容器' : '应用 style 120×120 容器'}
              tone="secondary"
              onPress={() => setCustomBox(value => !value)}
            />
          </ActionRow>
          <DataRow label="当前 size" value={`${size} vp`} />
          <DataRow label="自定义容器 style" value={customBox ? '120 × 120（虚线框内居中）' : '未设置（默认 size × size）'} />
          <DataRow label="onLayout 尺寸" value={layout} />
          <Note>size=0 时隐藏图形；设置 style 宽高大于 size 时，图标按自身 size 在蓝色边框容器内居中显示，不会随容器放大。</Note>
        </>
      )}
    />
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderRadius: 12,
    height: 152,
    justifyContent: 'center',
  },
  symbolFrame: {
    borderColor: palette.signal,
    borderRadius: 8,
    borderStyle: 'dashed',
    borderWidth: 1,
  },
  overrideBox: {
    height: 120,
    width: 120,
  },
  fallback: {
    color: palette.muted,
    fontSize: 13,
  },
});
