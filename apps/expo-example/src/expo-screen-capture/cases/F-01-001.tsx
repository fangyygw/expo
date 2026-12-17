import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, Panel, json } from '../../ui';
import * as ScreenCapture from 'expo-screen-capture';


export default function CapturePermissionsCase() {
  const { state, run } = useCaseResult();
  const caseActions = [
    { label: '读取能力与权限', run: async () => {
      const available = await ScreenCapture.isAvailableAsync();
      if (!available) throw new CaseConditionError('isAvailableAsync() → false，当前环境未提供屏幕捕获能力。');
      return json({ operation: '读取能力与权限', available, permission: await ScreenCapture.getPermissionsAsync() });
    } },
    { label: '请求权限', run: async () => {
      if (!await ScreenCapture.isAvailableAsync()) throw new CaseConditionError('当前环境未提供屏幕捕获能力。');
      const permission = await ScreenCapture.requestPermissionsAsync();
      if (!permission.granted) throw new CaseConditionError(`截图监听权限未获授权：${json(permission)}`);
      return json({ operation: '请求权限', permission });
    } },
  ];

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用已加载屏幕捕获模块。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>依次点击「读取能力与权限」和「请求权限」。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>面板显示可用性和权限对象，可核对请求前后的授权状态。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="可用性与权限">
        <ActionRow>
          {caseActions.map(action => (
            <ActionButton
              key={action.label}
              label={action.label}
              disabled={state.phase === 'running'}
              onPress={() => void run(action.run)}
            />
          ))}
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="读取时应报告屏幕捕获可用并返回权限对象；请求时应获得授权。设备不支持或用户未授权时记为条件不满足。" state={state} />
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
