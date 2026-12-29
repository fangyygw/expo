import { BottomSheet } from '@expo/ui';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View, Platform, useWindowDimensions } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const stops = ['半屏', '八成', '全屏'] as const;
const expected =
  '停靠点移动距离符合半屏、八成、全屏。手势、遮罩、返回各回调一次，按钮关闭单独计数。';

export default function BottomSheetStopsCase() {
  const { state, run } = useCaseResult();
  const { height } = useWindowDimensions();
  const anchor = useRef<View>(null);
  const [verdictRecorded, setVerdictRecorded] = useState(false);
  const [visible, setVisible] = useState(false);
  const [positions, setPositions] = useState<number[]>([]);
  const [dismissals, setDismissals] = useState(0);
  const [buttonCloses, setButtonCloses] = useState(0);

  async function recordPosition() {
    const view = anchor.current;
    if (!view) throw new CaseConditionError('弹层还未完成布局。');
    const y = await new Promise<number>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('未取得弹层在窗口中的坐标。')), 1500);
      view.measureInWindow((_x, measuredY, width, measuredHeight) => {
        clearTimeout(timeout);
        if (!Number.isFinite(measuredY) || width <= 0 || measuredHeight <= 0) {
          reject(new Error('弹层返回了无效的测量坐标。'));
          return;
        }
        resolve(measuredY);
      });
    });
    setPositions((previous) => [...previous, y]);
    return stops[positions.length] + ' Y：' + y.toFixed(1);
  }

  function verify() {
    const [half, nearlyFull, full] = positions;
    if (half === undefined || nearlyFull === undefined || full === undefined) {
      throw new CaseConditionError('请依次记录三个停靠点。');
    }
    if (dismissals + buttonCloses < 4) {
      throw new CaseConditionError('请按说明完成四种关闭操作。');
    }
    const movedToNearlyFull = half - nearlyFull;
    const movedToFull = half - full;
    const tolerance = Math.max(12, height * 0.04);
    if (Platform.OS !== 'android') {
      assertResult(
        Math.abs(movedToNearlyFull - height * 0.3) <= tolerance,
        '八成停靠点与半屏的距离异常。实际：' + movedToNearlyFull.toFixed(1)
      );
    }
    assertResult(
      Math.abs(movedToFull - height * 0.5) <= tolerance,
      '全屏停靠点与半屏的距离异常。实际：' + movedToFull.toFixed(1)
    );
    assertResult(
      dismissals === 3 && buttonCloses === 1,
      '关闭计数不匹配。用户回调：' + dismissals + '，按钮关闭：' + buttonCloses
    );
    return (
      '半屏到八成：' +
      movedToNearlyFull.toFixed(1) +
      ' dp\n半屏到全屏：' +
      movedToFull.toFixed(1) +
      ' dp\n用户关闭回调：3\n按钮关闭：1'
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>在真机上运行示例应用，测试中保持屏幕方向一致。弹层初始为半屏。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「打开多档弹层」，待弹层稳定后点击「记录半屏」。</Text>
          <Text style={styles.text}>
            2. 拖动顶部横条到八成，再到全屏，停稳后分别点击「记录八成」和「记录全屏」。
          </Text>
          <Text style={styles.text}>
            3. 从全屏向下拖回半屏，再拖过最低点关闭。重新打开后分别通过点击遮罩、系统返回关闭。
          </Text>
          <Text style={styles.text}>
            4. 重新打开并点「关闭弹层」。回到用例页后点「判定弹层结果」。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
          <Text style={styles.text}>• 半屏到八成向上移动约屏高的 30%（Android Material BottomSheet 仅支持半屏/全屏两档，跳过八成距离断言），半屏到全屏约 50%。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="记录三档位置与关闭回调">
        <BottomSheet
          isPresented={visible}
          snapPoints={['half', { fraction: 0.8 }, 'full']}
          onDismiss={() => {
            setVisible(false);
            setDismissals((count) => count + 1);
          }}>
          <View ref={anchor} collapsable={false}>
            <Text style={styles.text}>停稳后记录当前停靠点。</Text>
          </View>
          {positions.length < stops.length && (
            <ActionButton
              label={'记录' + stops[positions.length]}
              disabled={state.phase === 'running'}
              onPress={() => void run(recordPosition)}
            />
          )}
          {!verdictRecorded && state.phase === 'error' && (
            <Text style={styles.text}>{state.output}</Text>
          )}
          <ActionButton
            label="关闭弹层"
            onPress={() => {
              setVisible(false);
              setButtonCloses((count) => count + 1);
            }}
          />
        </BottomSheet>
        <ActionButton
          label="打开多档弹层"
          onPress={() => {
            setVerdictRecorded(false);
            setVisible(true);
          }}
        />
        <ActionButton
          label="判定弹层结果"
          onPress={() => {
            setVerdictRecorded(true);
            void run(verify);
          }}
        />
        <ActionButton
          label="重置测量与计数"
          tone="secondary"
          onPress={() => {
            setPositions([]);
            setDismissals(0);
            setButtonCloses(0);
            setVerdictRecorded(false);
          }}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <DataRow label="已记录停靠点" value={positions.length + ' / 3'} />
        <DataRow label="用户关闭回调" value={String(dismissals)} />
        <DataRow label="按钮关闭次数" value={String(buttonCloses)} />
        <CaseResult expected={expected} state={verdictRecorded ? state : undefined} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
