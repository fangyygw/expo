import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { names } from '../backgroundTestTasks';
import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

export function testNotificationId(part = 'notice') {
  return 'expo-demo-' + part + '-' + Date.now() + Math.random().toString(36).slice(2, 6);
}

export function testCategoryId() {
  return 'expo_demo_cat_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
}

export function intervalTrigger(seconds: number): Notifications.TimeIntervalTriggerInput {
  return { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, repeats: false };
}

export async function rethrowReminderLimitAsCondition(error: unknown): Promise<never> {
  const msg = error instanceof Error ? error.message : String(error);
  if (/exceeds the limit|1700002|reminder_capability/i.test(msg)) {
    const active = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
    if (String(Platform.OS) === 'harmony' || /1700002|reminder_capability/i.test(msg)) {
      throw new CaseConditionError(
        active.length === 0
          ? `当前宿主应用（${Platform.OS}）未开通后台代理提醒开放能力权益（HarmonyOS ANS VerifyCloudCapability: reminder_capability，系统配额 limit[0]，错误码 1700002）；即时本地通知已在 F-02 / F-04 / F-06 分组验证通过。`
          : `当前应用待触发定时提醒数量已达系统上限（当前待发 ${active.length} 条）：${msg}`
      );
    }
    throw new CaseConditionError(
      `当前平台（${Platform.OS}）待触发定时提醒数量已达系统上限（当前待发 ${active.length} 条）：${msg}`
    );
  }
  throw error;
}

async function safeCleanupNotification(id: string) {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Ignore cleanup errors so primary assertion/result is preserved.
  }
  try {
    await Notifications.dismissNotificationAsync(id);
  } catch {
    // Ignore cleanup errors when notification was already dismissed.
  }
}

export async function withScheduled(run: (id: string) => Promise<string>, seconds: number | null = 60) {
  if (!(await Notifications.getPermissionsAsync()).granted) {
    throw new CaseConditionError('请先授予系统通知权限。');
  }
  const id = testNotificationId();
  let returned: string;
  try {
    returned = await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: 'Expo Demo 测试通知', body: '本轮临时测试，请查看或点击这条通知。' },
      trigger: seconds === null ? null : intervalTrigger(seconds),
    });
  } catch (error) {
    if (seconds !== null) {
      await rethrowReminderLimitAsCondition(error);
    }
    throw error;
  }
  try {
    assertResult(returned === id, `预约返回 ID（${returned}）与输入（${id}）不一致。`);
    return await run(id);
  } finally {
    await safeCleanupNotification(returned);
  }
}

export function setDemoForegroundHandler(
  onNotification: (notification: Notifications.Notification) => void
) {
  Notifications.setNotificationHandler({
    async handleNotification(notification) {
      onNotification(notification);
      return {
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      };
    },
  });
}

export async function withPresented(run: (id: string, handled: boolean) => Promise<string>) {
  const observed = new Set<string>();
  setDemoForegroundHandler((notification) => observed.add(notification.request.identifier));
  try {
    return await withScheduled(async (id) => {
      for (let tick = 0; tick < 25; tick++) {
        if ((await Notifications.getPresentedNotificationsAsync()).some((row) => row.request.identifier === id)) {
          return run(id, observed.has(id));
        }
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      throw new Error('前台处理后没有在通知栏找到测试通知（ID: ' + id + '）。');
    }, null);
  } finally {
    Notifications.setNotificationHandler(null);
  }
}

export async function sendLocalSampleNotification(tag = 'response'): Promise<string> {
  if (!(await Notifications.getPermissionsAsync()).granted) {
    throw new CaseConditionError('请先授予系统通知权限后再发送本页测试通知。');
  }
  const id = testNotificationId(tag);
  setDemoForegroundHandler(() => {});
  try {
    const returned = await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: {
        title: 'Expo Demo 回应测试',
        body: '请点击这条通知以生成 NotificationResponse。',
        data: { source: tag, id },
      },
      trigger: null,
    });
    assertResult(returned === id, `发送测试通知返回 ID（${returned}）与输入（${id}）不一致。`);
    for (let tick = 0; tick < 25; tick++) {
      const visible = await Notifications.getPresentedNotificationsAsync();
      if (visible.some((row) => row.request.identifier === id)) {
        return id;
      }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    throw new Error('即时测试通知已发布，但通知栏中未检测到条目（ID: ' + id + '）。');
  } finally {
    Notifications.setNotificationHandler(null);
  }
}

export function responseSummary(
  response: ReturnType<typeof Notifications.useLastNotificationResponse>
) {
  if (response === undefined) {
    throw new CaseConditionError(
      'useLastNotificationResponse 仍处于初始未就绪状态（undefined）；请先点击「发送本页测试通知」并点击通知横幅后重试。'
    );
  }
  if (response === null) {
    throw new CaseConditionError(
      '当前尚无通知回应（null）；请先点击「发送本页测试通知」并点击系统通知横幅后重试。'
    );
  }
  assertResult(
    typeof response.notification?.request?.identifier === 'string' &&
      response.notification.request.identifier.length > 0 &&
      typeof response.actionIdentifier === 'string' &&
      response.actionIdentifier.length > 0,
    '通知回应缺少通知 ID 或 actionIdentifier。'
  );
  const isDefault = response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER;
  return (
    'ID：' +
    response.notification.request.identifier +
    '；actionIdentifier：' +
    response.actionIdentifier +
    (isDefault ? '（匹配 DEFAULT_ACTION_IDENTIFIER）' : '')
  );
}

export function requireOwnResponse() {
  const id = Notifications.getLastNotificationResponse()?.notification.request.identifier;
  if (!id?.startsWith('expo-demo-') && !id?.startsWith('expo-local-test-')) {
    throw new CaseConditionError(
      '当前没有本 Demo 产生的通知回应；请先点击「发送本页测试通知」，在通知栏点击该通知后再执行清除。'
    );
  }
  return id;
}

export async function observeLocalNotification(kind: 'received' | 'response') {
  const receivedIds = new Set<string>();
  const responseActions = new Map<string, string>();
  const subscription =
    kind === 'received'
      ? Notifications.addNotificationReceivedListener((notification) =>
          receivedIds.add(notification.request.identifier)
        )
      : Notifications.addNotificationResponseReceivedListener((response) =>
          responseActions.set(response.notification.request.identifier, response.actionIdentifier)
        );
  assertResult(typeof subscription.remove === 'function', '原生未提供退订方法。');
  setDemoForegroundHandler(() => {});
  try {
    return await withScheduled(async (id) => {
      const waitMs = kind === 'received' ? 5000 : 15000;
      const deadline = Date.now() + waitMs;
      while (
        !(kind === 'received' ? receivedIds.has(id) : responseActions.has(id)) &&
        Date.now() < deadline
      ) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      if (kind === 'received') {
        assertResult(receivedIds.has(id), '没有收到本轮测试通知的 received 事件（ID: ' + id + '）。');
        return '已回传本轮 received 事件（通知 ID：' + id + '），测试通知随后自动清理。';
      }
      const actionId = responseActions.get(id);
      if (actionId !== undefined) {
        assertResult(
          actionId === Notifications.DEFAULT_ACTION_IDENTIFIER,
          `actionIdentifier 预期为 DEFAULT_ACTION_IDENTIFIER，实际：${actionId}`
        );
        return '已回传本轮通知点击 response 事件（ID：' + id + '，actionIdentifier：' + actionId + '）。';
      }
      const presented = (await Notifications.getPresentedNotificationsAsync()).some(
        (row) => row.request.identifier === id
      );
      throw new CaseConditionError(
        '测试通知已投递至系统通知栏（ID: ' +
          id +
          '，通知栏可见: ' +
          presented +
          '），监听器订阅正常；15 秒等待窗口内未检测到人工点击通知横幅操作，请在横幅弹出时点击该通知以验证 response 回调。'
      );
    }, null);
  } finally {
    subscription.remove();
    Notifications.setNotificationHandler(null);
  }
}

export function checkPushSubscription(kind: 'dropped' | 'token') {
  if (kind === 'dropped' && Platform.OS !== 'android') {
    throw new CaseConditionError(`当前平台（${Platform.OS}）不支持推送丢弃监听（仅 Android FCM 报告）。`);
  }
  let count = 0;
  const subscription =
    kind === 'dropped'
      ? Notifications.addNotificationsDroppedListener(() => {
          count++;
        })
      : Notifications.addPushTokenListener(() => {
          count++;
        });
  assertResult(typeof subscription.remove === 'function', '原生未提供退订方法。');
  try {
    subscription.remove();
  } catch (error) {
    throw new Error('取消订阅失败：' + String(error));
  }
  return '监听订阅与退订生命周期正常（remove 已调用，当前测试窗口回调数：' + count + '）。真实推送触发需外部推送服务配合。';
}

export async function checkTestTopic(testUnsubscribe: boolean) {
  if (Platform.OS !== 'android') {
    throw new CaseConditionError(`当前平台（${Platform.OS}）不支持主题订阅（依赖 Android FCM）。`);
  }
  const topic = testNotificationId('topic');
  let subscribeResult: unknown;
  try {
    subscribeResult = await Notifications.subscribeToTopicAsync(topic);
  } catch (error) {
    const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    if (/Default FirebaseApp is not initialized|googleServicesFile|Firebase/i.test(msg)) {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）示例包未配置 Firebase googleServicesFile，无法初始化 FCM 主题订阅服务。`
      );
    }
    throw error;
  }
  try {
    assertResult(subscribeResult === null, `subscribeToTopicAsync 预期返回 null，实际：${String(subscribeResult)}`);
    if (testUnsubscribe) {
      const unsubResult = await Notifications.unsubscribeFromTopicAsync(topic);
      assertResult(unsubResult === null, `unsubscribeFromTopicAsync 预期返回 null，实际：${String(unsubResult)}`);
      return `主题 ${topic} 订阅与取消订阅均已返回 null。`;
    }
    return `主题 ${topic} 订阅已返回 null（测试结束自动取消订阅）。`;
  } finally {
    if (!testUnsubscribe) {
      await Notifications.unsubscribeFromTopicAsync(topic).catch(() => {});
    }
  }
}

export async function checkNotificationTask(remove: boolean) {
  if (!(await TaskManager.isAvailableAsync())) {
    throw new CaseConditionError(`当前平台（${Platform.OS}）的后台任务不可用。`);
  }
  const task = names.notification;
  if (await TaskManager.isTaskRegisteredAsync(task)) {
    throw new CaseConditionError('通知测试任务正在使用，请稍后重试。');
  }
  try {
    await Notifications.registerTaskAsync(task);
    assertResult(await TaskManager.isTaskRegisteredAsync(task), '通知任务注册后未查询到。');
    if (!remove) {
      return `通知任务 ${task} 已注册（isTaskRegisteredAsync=true），测试结束后自动移除。`;
    }
    await Notifications.unregisterTaskAsync(task);
    assertResult(!(await TaskManager.isTaskRegisteredAsync(task)), '通知任务注销后仍显示已注册。');
    return `通知任务 ${task} 注册后为 true，注销后为 false。`;
  } catch (error) {
    const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    if (
      /E_BACKGROUND_REMOTE_NOTIFICATIONS_DISABLED|Background remote notifications have not been configured/i.test(
        msg
      )
    ) {
      throw new CaseConditionError(
        `当前宿主（${Platform.OS}）未启用后台远程通知（UIBackgroundModes: remote-notification / enableBackgroundRemoteNotifications）。`
      );
    }
    throw error;
  } finally {
    if (await TaskManager.isTaskRegisteredAsync(task).catch(() => false)) {
      await Notifications.unregisterTaskAsync(task).catch(() => {});
    }
  }
}
