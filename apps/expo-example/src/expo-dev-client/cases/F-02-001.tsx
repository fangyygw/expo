import * as DevClient from 'expo-dev-client';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'isDevelopmentBuild() 返回 boolean，getCurrentProject() 返回 string 或 null；普通包调用 returnToLauncher() 拒绝 ERR_DEV_CLIENT_DISABLED。';

type DevClientExt = {
  isDevelopmentBuild?: () => boolean;
  getCurrentProject?: () => string | null;
  returnToLauncher?: () => Promise<void>;
};

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const ext = DevClient as DevClientExt;
    if (
      typeof ext.isDevelopmentBuild !== 'function' ||
      typeof ext.getCurrentProject !== 'function' ||
      typeof ext.returnToLauncher !== 'function'
    ) {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）未导出 isDevelopmentBuild / getCurrentProject / returnToLauncher（HarmonyOS 伴生扩展接口）。`
      );
    }
    const isDevBuild = ext.isDevelopmentBuild();
    const project = ext.getCurrentProject();
    assertResult(typeof isDevBuild === 'boolean', 'isDevelopmentBuild() 未返回布尔值。');
    assertResult(
      project === null || typeof project === 'string',
      'getCurrentProject() 返回类型异常。'
    );
    const logs = [
      `isDevelopmentBuild()=${String(isDevBuild)}`,
      `getCurrentProject()=${String(project)}`,
    ];
    if (!isDevBuild) {
      let rejected = false;
      try {
        await ext.returnToLauncher();
      } catch (error) {
        const code = (error as { code?: string })?.code;
        assertResult(
          code === 'ERR_DEV_CLIENT_DISABLED',
          `returnToLauncher() 错误码不符：${String(error)}`
        );
        rejected = true;
        logs.push('returnToLauncher() 普通包已拦截（ERR_DEV_CLIENT_DISABLED）');
      }
      assertResult(rejected, '普通包调用 returnToLauncher() 未被拦截。');
    } else {
      logs.push('当前为开发构建（跳过主动调用 returnToLauncher 以免离开当前用例页）');
    }
    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'开发容器查询与返回启动器由 expo-dev-client 伴生包提供；未提供这些扩展接口的平台显示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询开发容器状态」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的构建状态、当前项目与普通包隔离结果。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="查询开发构建状态与返回启动器保护">
        <ActionButton
          label="查询开发容器状态"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
