import { StyleSheet, Text, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { useEffect, useMemo } from 'react';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Note, Panel, palette } from '../../ui';
import { isMissingAppGroupError, rethrowMissingAppGroup } from '../sharingFixtures';

const expected = 'Hook 随入站分享更新，返回原始与解析的记录。';

function IncomingShareHookBody() {
  const { state, run } = useCaseResult();
  const data = Sharing.useIncomingShare();
  useEffect(() => {
    if (data.error) {
      void run(() => {
        rethrowMissingAppGroup(data.error);
        throw data.error;
      });
    } else if (data.sharedPayloads.length > 0 && !data.isResolving) {
      void run(
        () =>
          `已收到 ${data.sharedPayloads.length} 条，解析 ${data.resolvedSharedPayloads.length} 条。`
      );
    }
  }, [
    data.error,
    data.sharedPayloads.length,
    data.resolvedSharedPayloads.length,
    data.isResolving,
  ]);

  async function verify() {
    await data.refreshSharePayloads();
    if (data.error) {
      rethrowMissingAppGroup(data.error);
      throw data.error;
    }
    if (!data.sharedPayloads.length || data.isResolving) {
      throw new CaseConditionError('等待系统分享进入并解析。');
    }
    return `已收到 ${data.sharedPayloads.length} 条测试分享。`;
  }

  return (
    <>
      <Panel eyebrow="交互测试" title="观察入站分享 Hook">
        <ActionButton
          label="刷新入站分享"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <DataRow label="原始记录" value={data.sharedPayloads.length} />
        <DataRow label="解析记录" value={data.resolvedSharedPayloads.length} />
        <Note>{data.error?.message ?? (data.isResolving ? '正在解析' : '等候测试分享')}</Note>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

function IncomingShareUnavailableBody({ probeError }: { probeError: unknown }) {
  const { state, run } = useCaseResult();

  async function verify(): Promise<string> {
    rethrowMissingAppGroup(probeError);
    throw probeError instanceof Error ? probeError : new Error(String(probeError));
  }

  return (
    <>
      <Panel eyebrow="交互测试" title="观察入站分享 Hook">
        <ActionButton
          label="刷新入站分享"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <DataRow label="原始记录" value={0} />
        <DataRow label="解析记录" value={0} />
        <Note>
          {'当前 iOS 宿主未配置 App Group 共享容器（Share Extension），已阻止上游 useIncomingShare() 初始化时抛错卸载页面。'}
        </Note>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

export default function TestCase() {
  const probe = useMemo<{ ok: true } | { ok: false; error: unknown }>(() => {
    try {
      Sharing.getSharedPayloads();
      return { ok: true };
    } catch (error) {
      if (isMissingAppGroupError(error)) {
        return { ok: false, error };
      }
      return { ok: true };
    }
  }, []);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'应用需注册为系统分享目标（iOS 需配置 App Group 共享容器）。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 打开本页，记下「原始记录」和「解析记录」的数量。'}</Text>
          <Text style={styles.text}>
            {'2. 在系统应用把测试文件分享到已注册宿主，回到本页查看记录是否更新。'}
          </Text>
          <Text style={styles.text}>{'3. 若未立刻刷新，点「刷新入站分享」。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• Hook 有入站内容时能显示原始与解析的数量。'}</Text>
          <Text style={styles.text}>{'• 还未收到内容或仍在解析时继续等候，不判为成功。'}</Text>
        </View>
      </Panel>
      {probe.ok ? <IncomingShareHookBody /> : <IncomingShareUnavailableBody probeError={probe.error} />}
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
