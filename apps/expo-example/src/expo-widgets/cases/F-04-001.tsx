import { LiveActivityFactory, after, createLiveActivity } from 'expo-widgets';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { Note } from '../../ui';
import { WidgetsCase } from '../WidgetsCase';
import { widgetsCases } from '../config';
import { JSON_TREE_LAYOUT, assertCondition, assertWidgetsRuntimeReady } from '../helpers';

export function execute(): string {
  if (String(Platform.OS) !== 'harmony') {
    throw new CaseConditionError('此用例验证 HarmonyOS 平台不支持 LiveActivity（抛出 ERR_WIDGETS_LIVE_ACTIVITY_UNSUPPORTED）的边界契约，仅适用于 HarmonyOS。');
  }
  assertWidgetsRuntimeReady();

  const factory = createLiveActivity<{ title: string }>('example-live-activity', JSON_TREE_LAYOUT as never);
  assertCondition(
    factory instanceof LiveActivityFactory,
    'createLiveActivity 应返回 LiveActivityFactory 实例。'
  );

  let caughtCode: string | undefined;
  let caughtMessage: string | undefined;
  try {
    factory.start({ title: '测试实况窗' }, 'expoexample://live');
  } catch (error) {
    caughtCode = (error as { code?: string } | null)?.code;
    caughtMessage = error instanceof Error ? error.message : String(error);
  }

  assertCondition(
    caughtCode === 'ERR_WIDGETS_LIVE_ACTIVITY_UNSUPPORTED',
    `factory.start() 预期错误码 ERR_WIDGETS_LIVE_ACTIVITY_UNSUPPORTED，实际 code=${String(caughtCode)}（${String(caughtMessage)}）。`
  );

  const instances = factory.getInstances();
  assertCondition(
    Array.isArray(instances) && instances.length === 0,
    `factory.getInstances() 预期返回空数组，实际长度 ${String(instances.length)}。`
  );

  const dismissAt = new Date(Date.now() + 60_000);
  const policy = after(dismissAt);
  assertCondition(
    policy.after instanceof Date && policy.after.getTime() === dismissAt.getTime(),
    `after(date) 返回值异常：${JSON.stringify(policy)}`
  );

  return `LiveActivityFactory.start() 同步抛出 ${caughtCode}，getInstances() 返回空数组，after(date) 策略构造正确`;
}

export default function WidgetsLiveActivityBoundaryCase() {
  return (
    <WidgetsCase
      spec={widgetsCases['F-04-001']}
      execute={execute}
      extraContent={(
        <Note>
          LiveActivity（灵动岛 / 锁屏实时活动）依赖 iOS ActivityKit 与 APNs 令牌机制；HarmonyOS 平台不支持 LiveActivity.start()，本用例验证其诚实抛出 ERR_WIDGETS_LIVE_ACTIVITY_UNSUPPORTED 且不静默成功或崩溃。
        </Note>
      )}
    />
  );
}
