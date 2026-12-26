import { selectPrinterAsync, type Printer } from 'expo-print';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = 'iOS 选择打印机后返回非空的 name 和 url。';

export default function SelectPrinterCase() {
  const { state, run } = useCaseResult();
  const [printer, setPrinter] = useState<Printer>();

  function verify() {
    setPrinter(undefined);
    void run(async () => {
      if (Platform.OS !== 'ios')
        throw new CaseConditionError(`官网将 selectPrinterAsync() 标为 iOS 专属（@platform ios），当前平台（${Platform.OS}）不适用。`);
      const selected = await selectPrinterAsync();
      if (!selected?.name || !selected.url) throw new Error('未返回打印机名称和 URL。');
      setPrinter(selected);
      return '已读取打印机名称和 URL。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'需要 iOS 真机和系统可发现的打印机。Android / HarmonyOS 仅核对平台限制提示。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 在能发现测试打印机的 iOS 设备上点击「检查并选择打印机」。'}
          </Text>
          <Text style={styles.text}>
            {'2. 选择一台打印机，回到 Demo 检查「打印机名称」和「打印机 URL」。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 选择成功时名称和 URL 非空。'}</Text>
          <Text style={styles.text}>
            {'• Android / HarmonyOS 点击后显示 iOS 专属条件，不会打开虚假的选择面板。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="选择打印机">
        <ActionButton
          label="检查并选择打印机"
          disabled={state.phase === 'running'}
          onPress={verify}
        />
        {printer && <DataRow label="打印机名称" value={printer.name} />}
        {printer && <DataRow label="打印机 URL" value={printer.url} />}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
