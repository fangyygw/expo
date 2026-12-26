import { applicationId } from 'expo-application';
import { Image } from 'expo-image';
import * as IntentLauncher from 'expo-intent-launcher';
import { useState } from 'react';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '返回带有 data:image/png;base64, 前缀且具有 PNG 签名的图像数据，并正常显示预览。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [icon, setIcon] = useState<string>();
  const [loaded, setLoaded] = useState(false);
  async function verify() {
    setIcon(undefined);
    setLoaded(false);
    if (String(Platform.OS) !== 'harmony' && Platform.OS !== 'android') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持读取应用图标（仅 Android 与 HarmonyOS 支持）。`
      );
    }
    if (!applicationId) {
      throw new CaseConditionError('当前环境未能获取应用包名（applicationId 为空）。');
    }
    const value = await IntentLauncher.getApplicationIconAsync(applicationId);
    assertResult(
      /^data:image\/png;base64,iVBORw0KGgo[0-9A-Za-z+/]+={0,2}$/.test(value),
      '未返回有效的 PNG 图标'
    );
    setIcon(value);
    return `${applicationId}，PNG 数据 ${value.length} 个字符`;
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用已安装的 Android 或 HarmonyOS Demo（iOS 显示条件不满足）。本应用包名无需额外权限。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取应用图标」。'}</Text>
        <Text>{'2. 核对执行结果包含当前应用包名和 PNG 数据长度，并查看图标预览。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取当前应用图标">
        {icon && (
          <Image
            source={{ uri: icon }}
            style={{ width: 80, height: 80 }}
            onLoad={() => setLoaded(true)}
            onError={() =>
              void run(() => {
                throw new Error('PNG 图标未能显示');
              })
            }
          />
        )}
        <ActionButton
          label="读取应用图标"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state.phase === 'success' && !loaded ? { phase: 'running' } : state}
          expected={expected}
        />
      </Panel>
    </>
  );
}
