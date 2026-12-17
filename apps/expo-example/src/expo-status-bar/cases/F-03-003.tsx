import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { statusBarSpecStyles } from '../StatusBarCase';
import { statusBarCases } from '../config';
import { readRNStackLength, restoreDefaultStatusBar } from '../helpers';

export default function StatusBarStackPriorityCase() {
  const spec = statusBarCases['F-03-003'];
  const { state, run } = useCaseResult();

  const [mountBase, setMountBase] = useState(true);
  const [mountOverlay, setMountOverlay] = useState(false);
  const [overlayHidden, setOverlayHidden] = useState(false);

  useEffect(() => () => {
    restoreDefaultStatusBar();
  }, []);

  function inspectStack(actionLabel: string) {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 状态栏多组件叠加栈。');
      }
      const depth = readRNStackLength();
      const active = mountOverlay
        ? `顶层（light / hidden=${String(overlayHidden)}）`
        : mountBase
          ? '底层（dark / hidden=false）'
          : '无本页挂载（页面默认）';
      return `${actionLabel}：当前生效=${active}，_propsStack 深度=${String(depth)}`;
    });
  }

  return (
    <>
      {mountBase ? <StatusBar style="dark" hidden={false} /> : null}
      {mountOverlay ? <StatusBar style="light" hidden={overlayHidden} /> : null}
      <Panel eyebrow="用例说明">
        <View style={statusBarSpecStyles.specBlock}>
          <Text style={statusBarSpecStyles.specHeading}>前置条件</Text>
          <Text style={statusBarSpecStyles.specText}>{spec.precondition}</Text>
        </View>
        <View style={statusBarSpecStyles.specBlock}>
          <Text style={statusBarSpecStyles.specHeading}>测试步骤</Text>
          <Text style={statusBarSpecStyles.specText}>{spec.steps}</Text>
        </View>
        <View style={statusBarSpecStyles.specBlock}>
          <Text style={statusBarSpecStyles.specHeading}>预期结果</Text>
          <Text style={statusBarSpecStyles.specText}>{spec.expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={spec.title}>
        <Note>
          多个页面或弹窗同时挂载 &lt;StatusBar&gt; 时，后挂载者位于栈顶并生效；卸载后自动恢复下一层配置。
        </Note>
        <ActionRow>
          <ActionButton
            label={mountBase ? '卸载底层（dark）' : '挂载底层（dark）'}
            tone={mountBase ? 'primary' : 'secondary'}
            onPress={() => setMountBase(prev => !prev)}
          />
          <ActionButton
            label={mountOverlay ? '卸载顶层（light）' : '挂载顶层（light）'}
            tone={mountOverlay ? 'primary' : 'secondary'}
            onPress={() => setMountOverlay(prev => !prev)}
          />
          <ActionButton
            label={overlayHidden ? '顶层改为可见' : '顶层改为隐藏'}
            tone="secondary"
            disabled={!mountOverlay}
            onPress={() => setOverlayHidden(prev => !prev)}
          />
        </ActionRow>
        <ActionRow>
          <ActionButton label={spec.action} onPress={() => inspectStack('栈状态快照')} />
          <ActionButton
            label="全部复位"
            tone="secondary"
            onPress={() => {
              setMountOverlay(false);
              setOverlayHidden(false);
              setMountBase(true);
              restoreDefaultStatusBar();
              inspectStack('复位后');
            }}
          />
        </ActionRow>
        <DataRow label="底层 StatusBar" value={mountBase ? '已挂载（dark / 可见）' : '未挂载'} />
        <DataRow
          label="顶层 StatusBar"
          value={mountOverlay ? `已挂载（light / ${overlayHidden ? '隐藏' : '可见'}）` : '未挂载'}
        />
        <DataRow label="RN _propsStack 深度" value={String(readRNStackLength())} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={spec.expected}
          manual
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}
