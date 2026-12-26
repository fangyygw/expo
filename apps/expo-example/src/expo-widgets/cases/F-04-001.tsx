import { LiveActivityFactory, after, createLiveActivity } from 'expo-widgets';
import { Platform } from 'react-native';
import { Note } from '../../ui';
import { WidgetsCase } from '../WidgetsCase';
import { widgetsCases } from '../config';
import { JSON_TREE_LAYOUT, assertCondition, assertWidgetsRuntimeReady } from '../helpers';

export function execute(): string {
  assertWidgetsRuntimeReady();

  const factory = createLiveActivity<{ title: string }>('example-live-activity', JSON_TREE_LAYOUT as never);
  assertCondition(
    factory instanceof LiveActivityFactory,
    'createLiveActivity 应返回 LiveActivityFactory 实例。'
  );

  const dismissAt = new Date(Date.now() + 60_000);
  const policy = after(dismissAt);
  assertCondition(
    policy.after instanceof Date && policy.after.getTime() === dismissAt.getTime(),
    `after(date) 返回值异常：${JSON.stringify(policy)}`
  );

  const instances = factory.getInstances();
  assertCondition(Array.isArray(instances), 'factory.getInstances() 应返回数组。');

  if (String(Platform.OS) === 'harmony') {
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
    assertCondition(
      instances.length === 0,
      `factory.getInstances() 预期返回空数组，实际长度 ${String(instances.length)}。`
    );
    return `LiveActivityFactory.start() 同步抛出 ${caughtCode}，getInstances() 返回空数组，after(date) 策略构造正确`;
  }

  assertCondition(typeof factory.start === 'function', 'LiveActivityFactory 缺少 start 方法。');
  return `LiveActivityFactory 构造正常（当前平台：${Platform.OS}，当前实例数：${String(instances.length)}），after(date) 策略构造正确`;
}

export default function WidgetsLiveActivityBoundaryCase() {
  return (
    <WidgetsCase
      spec={widgetsCases['F-04-001']}
      execute={execute}
      extraContent={(
        <Note>
          LiveActivity（灵动岛 / 锁屏实时活动）依赖 iOS ActivityKit 与 APNs 令牌机制；HarmonyOS 平台不支持 LiveActivity.start()，会诚实抛出 ERR_WIDGETS_LIVE_ACTIVITY_UNSUPPORTED；iOS 端验证工厂构造与实例查询。
        </Note>
      )}
    />
  );
}
