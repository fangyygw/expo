import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { statusBarSpecStyles } from '../StatusBarCase';
import { statusBarCases } from '../config';
import {
  assertCondition,
  readRNStackLength,
  readRNTopStackEntry,
  restoreDefaultStatusBar,
  sleep,
} from '../helpers';

type StackSnapshot = {
  depth: number;
  topBarStyle: string;
  topHidden: string;
};

function isIos27OrNewer(): boolean {
  const major = Number.parseInt(String(Platform.Version), 10);
  return Platform.OS === 'ios' && Number.isFinite(major) && major >= 27;
}

function captureStackSnapshot(): StackSnapshot {
  const top = readRNTopStackEntry();
  return {
    depth: readRNStackLength(),
    topBarStyle: top?.barStyle?.value ?? '无',
    topHidden: top?.hidden?.value === undefined ? '无' : String(top.hidden.value),
  };
}

export default function StatusBarStackPriorityCase() {
  const spec = statusBarCases['F-03-003'];
  const { state, run } = useCaseResult();

  const [mountBase, setMountBase] = useState(true);
  const [mountOverlay, setMountOverlay] = useState(false);
  const [overlayHidden, setOverlayHidden] = useState(false);
  const [overlayMountKey, setOverlayMountKey] = useState(0);
  const [snapshot, setSnapshot] = useState<StackSnapshot>(() => captureStackSnapshot());

  useEffect(() => {
    setSnapshot(captureStackSnapshot());
  }, [mountBase, mountOverlay, overlayHidden]);

  useEffect(() => () => {
    restoreDefaultStatusBar();
  }, []);

  function inspectStack(
    actionLabel: string,
    target: { base: boolean; overlay: boolean; hidden: boolean } = {
      base: mountBase,
      overlay: mountOverlay,
      hidden: overlayHidden,
    }
  ) {
    void run(async () => {
      await sleep(100);
      const current = captureStackSnapshot();
      setSnapshot(current);

      const expectedCount = (target.base ? 1 : 0) + (target.overlay ? 1 : 0);
      assertCondition(
        current.depth >= expectedCount,
        `前置断言失败：当前 _propsStack 深度=${String(current.depth)}，小于本页挂载数量 ${String(expectedCount)}。`
      );

      let activeLabel = '无本页挂载（页面默认）';
      if (target.overlay) {
        activeLabel = `顶层（light / hidden=${String(target.hidden)}）`;
        assertCondition(
          current.topBarStyle === 'light-content',
          `前置断言失败：顶层生效时栈顶 barStyle="${current.topBarStyle}"，预期 "light-content"。`
        );
        assertCondition(
          current.topHidden === String(target.hidden),
          `前置断言失败：顶层生效时栈顶 hidden="${current.topHidden}"，预期 "${String(target.hidden)}"。`
        );
      } else if (target.base) {
        activeLabel = '底层（dark / hidden=false）';
        assertCondition(
          current.topBarStyle === 'dark-content',
          `前置断言失败：仅底层生效时栈顶 barStyle="${current.topBarStyle}"，预期 "dark-content"。`
        );
        assertCondition(
          current.topHidden === 'false',
          `前置断言失败：仅底层生效时栈顶 hidden="${current.topHidden}"，预期 "false"。`
        );
      }

      const ios27Suffix = isIos27OrNewer()
        ? `\n（注：当前为 iOS ${String(Platform.Version)} / iOS 27+ SDK，系统已停用 RN 0.86 RCTStatusBarManager 依赖的 UIApplication 旧接口，状态栏视觉不发生变化属系统预期）`
        : '';

      return (
        `${actionLabel}：当前生效=${activeLabel}\n`
        + `前置断言通过：_propsStack 深度=${String(current.depth)}，栈顶 barStyle=${current.topBarStyle}，hidden=${current.topHidden}\n`
        + '请目视屏幕顶部状态栏图标颜色与显隐效果是否与当前最高层组件一致。'
        + ios27Suffix
      );
    });
  }

  return (
    <>
      {mountBase ? <StatusBar style="dark" hidden={false} /> : null}
      {mountOverlay ? (
        <StatusBar
          key={`overlay-${String(overlayMountKey)}`}
          style="light"
          hidden={overlayHidden}
        />
      ) : null}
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
          多个页面或弹窗同时挂载 &lt;StatusBar&gt; 时，后挂载者位于栈顶并生效；卸载后自动恢复下一层配置。每次校验都会先执行栈顶属性前置断言。
          注：在 iOS 27+ SDK 构建包中，Apple 已停用 RN 0.86 RCTStatusBarManager 依赖的 UIApplication 旧状态栏接口，_propsStack 优先级与出栈回退正常生效，但系统状态栏视觉不随旧接口变化。
        </Note>
        <ActionRow>
          <ActionButton
            label={mountBase ? '卸载底层（dark）' : '挂载底层（dark）'}
            tone={mountBase ? 'primary' : 'secondary'}
            onPress={() => {
              const nextBase = !mountBase;
              setMountBase(nextBase);
              if (nextBase && mountOverlay) {
                // Keep the semantic overlay above the base entry in RNStatusBar._propsStack.
                setOverlayMountKey(prev => prev + 1);
              }
              inspectStack(nextBase ? '挂载底层' : '卸载底层', {
                base: nextBase,
                overlay: mountOverlay,
                hidden: overlayHidden,
              });
            }}
          />
          <ActionButton
            label={mountOverlay ? '卸载顶层（light）' : '挂载顶层（light）'}
            tone={mountOverlay ? 'primary' : 'secondary'}
            onPress={() => {
              const nextOverlay = !mountOverlay;
              setMountOverlay(nextOverlay);
              inspectStack(nextOverlay ? '挂载顶层' : '卸载顶层', {
                base: mountBase,
                overlay: nextOverlay,
                hidden: overlayHidden,
              });
            }}
          />
          <ActionButton
            label={overlayHidden ? '顶层改为可见' : '顶层改为隐藏'}
            tone="secondary"
            disabled={!mountOverlay}
            onPress={() => {
              const nextHidden = !overlayHidden;
              setOverlayHidden(nextHidden);
              inspectStack(nextHidden ? '顶层设为隐藏' : '顶层设为可见', {
                base: mountBase,
                overlay: mountOverlay,
                hidden: nextHidden,
              });
            }}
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
              inspectStack('复位后', { base: true, overlay: false, hidden: false });
            }}
          />
        </ActionRow>
        <DataRow label="底层 StatusBar" value={mountBase ? '已挂载（dark / 可见）' : '未挂载'} />
        <DataRow
          label="顶层 StatusBar"
          value={mountOverlay ? `已挂载（light / ${overlayHidden ? '隐藏' : '可见'}）` : '未挂载'}
        />
        <DataRow label="RN _propsStack 深度" value={String(snapshot.depth)} />
        <DataRow label="栈顶生效属性" value={`barStyle=${snapshot.topBarStyle}, hidden=${snapshot.topHidden}`} />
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
