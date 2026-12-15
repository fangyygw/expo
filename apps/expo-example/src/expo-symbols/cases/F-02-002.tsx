import { SymbolView } from 'expo-symbols';
import type { SymbolViewProps, SymbolWeight } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { SymbolCase } from '../SymbolCase';
import { symbolCases } from '../config';
import { ALL_SYMBOL_WEIGHTS, HARMONY_SYMBOLS } from '../helpers';

const WEIGHT_MAP: Record<SymbolWeight, number> = {
  unspecified: 400,
  ultraLight: 100,
  thin: 200,
  light: 300,
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  heavy: 800,
  black: 900,
};

const OBJECT_WEIGHT: NonNullable<SymbolViewProps['weight']> = {
  ios: 'bold',
  android: { name: 'MaterialSymbols_700Bold', font: 0 },
};

export default function SymbolWeightCase() {
  const [selected, setSelected] = useState<SymbolWeight | 'object'>('regular');
  const activeWeight: SymbolViewProps['weight'] = selected === 'object' ? OBJECT_WEIGHT : selected;
  const activeNumeric = selected === 'object' ? 400 : WEIGHT_MAP[selected];

  function execute() {
    return `已渲染全部 ${ALL_SYMBOL_WEIGHTS.length} 个字重对照及对象回退；当前选中 weight=${selected}（映射系统字重 ${activeNumeric}）。`;
  }

  return (
    <SymbolCase
      spec={symbolCases['F-02-002']}
      execute={execute}
      manual
      extraContent={(
        <>
          <View style={styles.matrix}>
            {ALL_SYMBOL_WEIGHTS.map(weight => (
              <View key={weight} style={styles.matrixItem}>
                <SymbolView
                  name={HARMONY_SYMBOLS.wifi}
                  size={34}
                  tintColor={palette.text}
                  weight={weight}
                />
                <Text style={styles.matrixLabel}>{weight}</Text>
                <Text style={styles.matrixSub}>{WEIGHT_MAP[weight]}</Text>
              </View>
            ))}
          </View>
          <View style={styles.preview}>
            <SymbolView
              name={HARMONY_SYMBOLS.wifi}
              size={72}
              tintColor={palette.signal}
              weight={activeWeight}
              fallback={<Text style={styles.fallback}>图标不可用</Text>}
            />
          </View>
          <DataRow label="当前 weight" value={selected === 'object' ? '{ ios: "bold", android: ... }' : selected} />
          <DataRow label="映射系统字重" value={String(activeNumeric)} />
          <ActionRow>
            <ActionButton label="ultraLight (100)" tone="secondary" onPress={() => setSelected('ultraLight')} />
            <ActionButton label="regular (400)" tone="secondary" onPress={() => setSelected('regular')} />
            <ActionButton label="bold (700)" tone="secondary" onPress={() => setSelected('bold')} />
            <ActionButton label="black (900)" tone="secondary" onPress={() => setSelected('black')} />
            <ActionButton label="平台对象 (回退 400)" tone="secondary" onPress={() => setSelected('object')} />
          </ActionRow>
          <Note>能否明显变重取决于鸿蒙系统图标资源本身是否提供多字重；传入对象形式 weight 时按默认 400 渲染。</Note>
        </>
      )}
    />
  );
}

const styles = StyleSheet.create({
  matrix: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  matrixItem: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderRadius: 10,
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 10,
    width: '31%',
  },
  matrixLabel: {
    color: palette.text,
    fontSize: 11,
    fontWeight: '600',
  },
  matrixSub: {
    color: palette.faint,
    fontSize: 10,
  },
  preview: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderRadius: 12,
    height: 116,
    justifyContent: 'center',
  },
  fallback: {
    color: palette.muted,
    fontSize: 13,
  },
});
