import { CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as SystemUI from 'expo-system-ui';

import { ActionButton, Panel } from '../../ui';

export default function RootWindowCase() {
  const router = useRouter();
  const { state, run } = useCaseResult();

  function openObservation() {
    void run(async () => {
      const current = await SystemUI.getBackgroundColorAsync();
      router.push('/root-view');
      return `前置读取成功（当前根窗口底色：${String(current)}），已进入观察窗进行目视对比。`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            当前应用提供根窗口观察窗（支持 iOS / Android / HarmonyOS）。部分平台状态栏底色由导航栏配置单独控制，本用例重点观察页面内的窗口底色。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 点击「打开根窗口观察窗」，再点蓝色 #1F6FEB。{'\n'}
            2. 检查「接口读回预览」显示 #1f6feb，对照上方「窗口观察区」是否也变蓝。{'\n'}
            3. 改点绿色 #2E7D32 重复对照，最后点击「重置根窗口底色」（离开页面自动恢复原底色）。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            代码核对选中色和接口读回值。人工对照窗口观察区与读回色块同步变色；若读回正确但窗口观察区未变色，记录视觉验证未通过。
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="根窗口观察">
        <ActionButton
          label="打开根窗口观察窗"
          disabled={state.phase === 'running'}
          onPress={openObservation}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected="在观察窗内查看接口读回和窗口观察区同步变色。"
          manual
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
});
