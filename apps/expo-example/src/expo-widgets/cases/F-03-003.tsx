import * as Widgets from 'expo-widgets';
import type { PushToStartTokenEvent, UserInteractionEvent } from 'expo-widgets';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { SAMPLE_WIDGET_NAME, sampleCounterWidget } from '../SampleCounterWidget';
import { WidgetsCase } from '../WidgetsCase';
import { widgetsCases } from '../config';
import {
  BASE_WIDGET_PROPS,
  assertCondition,
  assertWidgetsRuntimeReady,
  sleep,
} from '../helpers';

function waitForInteraction(
  source: string,
  fire: () => void,
  timeoutMs = 3000
): Promise<UserInteractionEvent> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const subscription = Widgets.addUserInteractionListener((event) => {
      if (settled || event.source !== source) return;
      settled = true;
      clearTimeout(timer);
      subscription.remove();
      resolve(event);
    });
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      subscription.remove();
      reject(new Error(`${String(timeoutMs)}ms 内未收到 source=${source} 的交互事件。`));
    }, timeoutMs);
    fire();
  });
}

function waitForPushToStartToken(
  fire: () => void,
  timeoutMs = 3000
): Promise<PushToStartTokenEvent> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const subscription = Widgets.addPushToStartTokenListener((event) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      subscription.remove();
      resolve(event);
    });
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      subscription.remove();
      reject(new Error(`${String(timeoutMs)}ms 内未收到 PushToStart 令牌事件。`));
    }, timeoutMs);
    fire();
  });
}

async function execute(): Promise<string> {
  if (String(Platform.OS) !== 'harmony') {
    throw new CaseConditionError(`此用例依赖 HarmonyOS FormExtension 原生调试探针（simulateUserInteraction / simulatePushToStartToken），当前平台（${Platform.OS}）不适用。`);
  }
  const nativeModule = assertWidgetsRuntimeReady();
  if (
    typeof nativeModule.simulateUserInteraction !== 'function' ||
    typeof nativeModule.simulatePushToStartToken !== 'function'
  ) {
    throw new CaseConditionError(
      '当前构建未启用开发/测试钩子（simulateUserInteraction / simulatePushToStartToken），需在 __DEV__ 或 EXPO_PUBLIC_WIDGET_TEST_HOOKS=1 环境下运行。'
    );
  }

  const simulateInteraction = nativeModule.simulateUserInteraction;
  const simulateToken = nativeModule.simulatePushToStartToken;

  try {
    sampleCounterWidget.updateSnapshot({ ...BASE_WIDGET_PROPS, count: 40, note: '按钮点击前' });

    const beforeInc = Date.now();
    const incEvent = await waitForInteraction(SAMPLE_WIDGET_NAME, () => {
      simulateInteraction(SAMPLE_WIDGET_NAME, 'inc');
    });

    const incKeys = Object.keys(incEvent).sort().join(',');
    assertCondition(
      incKeys === 'source,target,timestamp,type',
      `交互事件负载键集=${incKeys}，预期 source,target,timestamp,type。`
    );
    assertCondition(
      incEvent.source === SAMPLE_WIDGET_NAME
      && incEvent.target === 'inc'
      && incEvent.type === 'ExpoWidgetsUserInteraction',
      `交互事件字段异常：${JSON.stringify(incEvent)}`
    );
    assertCondition(
      typeof incEvent.timestamp === 'number' && Math.abs(incEvent.timestamp - beforeInc) < 15_000,
      `交互事件时间戳异常：${String(incEvent.timestamp)}`
    );

    await sleep(300);
    const afterIncTimeline = await sampleCounterWidget.getTimeline();
    assertCondition(
      afterIncTimeline[0]?.props.count === 41 && afterIncTimeline[0]?.props.note === '按钮回调已更新',
      `inc 按钮回调未正确回推新 props（实际：${JSON.stringify(afterIncTimeline[0]?.props)}）。`
    );

    const noopEvent = await waitForInteraction(SAMPLE_WIDGET_NAME, () => {
      simulateInteraction(SAMPLE_WIDGET_NAME, 'noop');
    });
    assertCondition(noopEvent.target === 'noop', `noop 事件 target=${noopEvent.target}。`);

    await sleep(300);
    const afterNoopTimeline = await sampleCounterWidget.getTimeline();
    assertCondition(
      afterNoopTimeline[0]?.props.count === 41,
      `noop 无回调按钮不应改动 props（实际 count=${String(afterNoopTimeline[0]?.props.count)}）。`
    );

    const tokenValue = 'harmony-debug-token-001';
    const tokenEvent = await waitForPushToStartToken(() => {
      simulateToken(tokenValue);
    });
    assertCondition(
      tokenEvent.activityPushToStartToken === tokenValue,
      `PushToStart 令牌不匹配：${JSON.stringify(tokenEvent)}`
    );

    let afterRemoveCalls = 0;
    const removedSub = Widgets.addPushToStartTokenListener(() => {
      afterRemoveCalls += 1;
    });
    removedSub.remove();
    simulateToken('harmony-debug-token-ignored');
    await sleep(150);
    assertCondition(afterRemoveCalls === 0, `取消订阅后仍收到 ${String(afterRemoveCalls)} 次事件。`);

    return '交互事件 4 键契约通过；inc 按钮自动回调并回推 count 40->41；noop 保持幂等；PushToStart 监听与 remove() 均正常';
  } finally {
    sampleCounterWidget.updateSnapshot(BASE_WIDGET_PROPS);
  }
}

export default function WidgetsEventsAndButtonRoundtripCase() {
  return <WidgetsCase spec={widgetsCases['F-03-003']} execute={execute} />;
}
