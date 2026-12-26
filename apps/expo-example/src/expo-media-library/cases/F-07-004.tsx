import { Platform, Text } from 'react-native';
import * as Legacy from 'expo-media-library/legacy';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected =
  'iOS / Android 14+ 有限授权模式下弹出选择面板并回显 accessPrivileges（需人工确认交互）；不支持平台提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const isSupported =
      Platform.OS === 'ios' || (Platform.OS === 'android' && Number(Platform.Version) >= 34);
    if (!isSupported) {
      throw new CaseConditionError(
        `Legacy.presentPermissionsPickerAsync 仅适用于 Android 14+ / iOS 有限照片授权模式，当前平台（${Platform.OS}）不适用。`
      );
    }
    const permission = await Legacy.getPermissionsAsync(false, ['photo']);
    if (permission.accessPrivileges !== 'limited') {
      throw new CaseConditionError('请先在系统设置将照片权限改为有限访问。');
    }
    await Legacy.presentPermissionsPickerAsync(['photo']);
    return (
      'accessPrivileges：' +
      (await Legacy.getPermissionsAsync(false, ['photo'])).accessPrivileges
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅 Android 14+ 或 iOS 且已授予有限照片访问权限。Android 13 及以下或 HarmonyOS 无有限照片授权模式，将直接判定为「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「打开 Legacy 有限权限选择器」。'}</Text>
        <Text>{'2. 在支持的平台上确认弹出系统照片选择面板并返回 accessPrivileges；在不支持平台上确认显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Legacy 有限照片授权选择器'}>
        <ActionButton
          label={'打开 Legacy 有限权限选择器'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={expected}
          manual={true}
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}
