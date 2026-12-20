import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, Panel, json } from '../../ui';
import * as ScreenCapture from 'expo-screen-capture';


export default function CapturePermissionsCase() {
  const { state, run } = useCaseResult();
  const caseActions = [
    {
      label: '读取能力与权限',
      run: async () => {
        const available = await ScreenCapture.isAvailableAsync();
        if (!available) {
          throw new CaseConditionError('isAvailableAsync() → false，当前环境未提供屏幕捕获能力。');
        }
        const permission = await ScreenCapture.getPermissionsAsync();
        const validStatuses = [
          ScreenCapture.PermissionStatus.GRANTED,
          ScreenCapture.PermissionStatus.DENIED,
          ScreenCapture.PermissionStatus.UNDETERMINED,
        ];
        if (
          !validStatuses.includes(permission.status) ||
          permission.granted !== (permission.status === ScreenCapture.PermissionStatus.GRANTED) ||
          typeof permission.canAskAgain !== 'boolean'
        ) {
          throw new Error(`权限返回结构不符合约定：${json(permission)}`);
        }
        return json({
          operation: '读取能力与权限',
          available,
          permission,
          permissionStatuses: validStatuses,
        });
      },
    },
    {
      label: '请求权限',
      run: async () => {
        if (!(await ScreenCapture.isAvailableAsync())) {
          throw new CaseConditionError('当前环境未提供屏幕捕获能力。');
        }
        const permission = await ScreenCapture.requestPermissionsAsync();
        if (!permission.granted) {
          throw new CaseConditionError(`截图监听权限未获授权：${json(permission)}`);
        }
        return json({ operation: '请求权限', permission });
      },
    },
  ];

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用已加载 expo-screen-capture 模块。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 点击「读取能力与权限」，核对可用性、权限字段及 PermissionStatus 枚举。\n2. 点击「请求权限」，核对请求后的授权状态。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            isAvailableAsync() 返回 true，getPermissionsAsync() / requestPermissionsAsync() 返回合法的 PermissionResponse 且 Result 自动判定 PASS。
          </Text>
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
