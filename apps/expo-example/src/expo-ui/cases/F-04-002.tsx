import BottomSheet, {
  BottomSheetFlatList,
  BottomSheetModal,
  BottomSheetModalProvider,
  BottomSheetScrollView,
  BottomSheetSectionList,
  BottomSheetTextInput,
  BottomSheetView,
  useBottomSheet,
} from '@expo/ui/community/bottom-sheet';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'BottomSheetModal 通过 present / snapToIndex / snapToPosition / collapse / dismiss 正常控制停靠点，内部 useBottomSheet() 可关闭弹层并正确触发 onChange 与 onDismiss。';

function SheetInnerActions({ onLog }: { onLog: (msg: string) => void }) {
  const sheet = useBottomSheet();
  return (
    <ActionRow>
      <ActionButton
        label="Context 展开"
        tone="secondary"
        onPress={() => {
          onLog('useBottomSheet.expand()');
          sheet.expand();
        }}
      />
      <ActionButton
        label="Context 折叠"
        tone="secondary"
        onPress={() => {
          onLog('useBottomSheet.collapse()');
          sheet.collapse();
        }}
      />
      <ActionButton
        label="Context 关闭"
        tone="secondary"
        onPress={() => {
          onLog('useBottomSheet.close()');
          sheet.close();
        }}
      />
    </ActionRow>
  );
}

export default function CommunityBottomSheetCase() {
  const { state, run } = useCaseResult();
  const modalRef = useRef<BottomSheetModal>(null);
  const [snapIndex, setSnapIndex] = useState(-1);
  const [dismissCount, setDismissCount] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const changeCountRef = useRef(0);
  const dismissCountRef = useRef(0);

  const append = (entry: string) => {
    setLogs((prev) => [...prev.slice(-7), entry]);
  };

  async function verifySequence() {
    assertResult(
      typeof BottomSheet === 'function' &&
        typeof BottomSheetModal === 'function' &&
        typeof BottomSheetModalProvider === 'function' &&
        typeof BottomSheetView === 'function' &&
        typeof BottomSheetScrollView === 'function' &&
        typeof BottomSheetFlatList !== 'undefined' &&
        typeof BottomSheetSectionList !== 'undefined' &&
        typeof BottomSheetTextInput !== 'undefined' &&
        typeof useBottomSheet === 'function',
      '@expo/ui/community/bottom-sheet 导出不完整'
    );
    assertResult(modalRef.current !== null, 'BottomSheetModal ref 尚未挂载');
    const beforeChanges = changeCountRef.current;
    const beforeDismiss = dismissCountRef.current;
    const seq: string[] = [];
    modalRef.current.present();
    seq.push('present()');
    await new Promise((r) => setTimeout(r, 180));
    modalRef.current.snapToIndex(1);
    seq.push('snapToIndex(1)');
    await new Promise((r) => setTimeout(r, 180));
    modalRef.current.snapToPosition('40%');
    seq.push("snapToPosition('40%')");
    await new Promise((r) => setTimeout(r, 180));
    modalRef.current.collapse();
    seq.push('collapse()');
    await new Promise((r) => setTimeout(r, 180));
    modalRef.current.dismiss();
    seq.push('dismiss()');
    await new Promise((r) => setTimeout(r, 260));
    assertResult(
      changeCountRef.current > beforeChanges,
      '命令序列执行后未收到 onChange 回调'
    );
    assertResult(
      dismissCountRef.current > beforeDismiss,
      '命令序列执行后未收到 onDismiss 回调'
    );
    return `命令序列执行完成：${seq.join(' → ')}\n导出组件完整（9 项） · onChange+${changeCountRef.current - beforeChanges} · onDismiss+${dismissCountRef.current - beforeDismiss}`;
  }

  return (
    <BottomSheetModalProvider>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在真机或模拟器上运行示例应用（iOS / Android / HarmonyOS）。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「打开 Modal」，在弹层内依次点击 Context 展开 / 折叠 / 关闭按钮，或手动拖动把手切换停靠点。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点击「自动演练 Ref 命令序列」，自动执行 present → snapToIndex(1) → snapToPosition("40%") → collapse → dismiss 并查看回调日志。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="BottomSheetModal 命令式控制">
        <ActionRow>
          <ActionButton
            label="打开 Modal"
            onPress={() => {
              append('ref.present()');
              modalRef.current?.present();
            }}
          />
          <ActionButton
            label="自动演练 Ref 命令序列"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => void run(verifySequence)}
          />
        </ActionRow>
        <DataRow label="当前停靠点 index" value={String(snapIndex)} />
        <DataRow label="onDismiss 累计次数" value={String(dismissCount)} />
        <DataRow label="最近回调日志" value={logs.length ? logs.join(' | ') : '暂无'} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
      <BottomSheetModal
        ref={modalRef}
        snapPoints={['30%', '65%']}
        enablePanDownToClose
        onChange={(idx) => {
          changeCountRef.current += 1;
          setSnapIndex(idx);
          append(`onChange(${idx})`);
        }}
        onDismiss={() => {
          dismissCountRef.current += 1;
          setDismissCount((c) => c + 1);
          append('onDismiss()');
        }}>
        <BottomSheetView style={styles.sheetBody}>
          <Text style={styles.sheetTitle}>Community BottomSheetModal</Text>
          <SheetInnerActions onLog={append} />
          <BottomSheetScrollView style={styles.sheetScroll}>
            {Array.from({ length: 8 }, (_, idx) => (
              <View key={idx} style={styles.sheetItem}>
                <Text style={styles.sheetItemText}>可滚动条目 {idx + 1}</Text>
              </View>
            ))}
          </BottomSheetScrollView>
        </BottomSheetView>
      </BottomSheetModal>
    </BottomSheetModalProvider>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  sheetBody: { gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  sheetTitle: { color: '#111827', fontSize: 16, fontWeight: '700' },
  sheetScroll: { maxHeight: 200 },
  sheetItem: {
    borderBottomColor: '#E5E7EB',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 12,
  },
  sheetItemText: { color: '#374151', fontSize: 14 },
});
