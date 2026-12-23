import { Text } from 'react-native';
import { getPermissionsAsync, presentPermissionsPicker } from 'expo-media-library';
import { isHarmony } from '../mediaFixtures';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = 'iOS / Android 14+ 有限授权模式下显示选择面板并回显 accessPrivileges；HarmonyOS 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (isHarmony) {
      throw new CaseConditionError(
        '该 API（presentPermissionsPicker）为 Android 14+ / iOS 有限照片授权模式特有，HarmonyOS 不适用（如需单次选图请使用 expo-image-picker）。'
      );
    }
    // Match the photo-only request in F-02-001. Including audio/video can
    // hide a valid limited grant on Android.
    const permission = await getPermissionsAsync(false, ['photo']);
    if (permission.accessPrivileges !== 'limited') {
      throw new CaseConditionError('请先在系统设置将照片权限改为有限访问。');
    }
    await presentPermissionsPicker(['photo']);
    return 'accessPrivileges：' + (await getPermissionsAsync(false, ['photo'])).accessPrivileges;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅 Android 14+ 或 iOS 且已授予有限照片访问权限。HarmonyOS 无有限照片授权模式，本用例将直接判定为「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「调整有限照片授权」。'}</Text>
        <Text>{'2. 在支持的平台上选择测试照片或取消后核对授权范围；在 HarmonyOS 上确认 Result 显示「条件不满足」及原因说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'调整有限照片授权'}>
        <ActionButton
          label={'调整有限照片授权'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual={!isHarmony} ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}
