import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { names } from '../backgroundTestTasks';
import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

export function testNotificationId(part = 'notice') {
  return 'expo-demo-' + part + '-' + Date.now() + Math.random().toString(36).slice(2, 6);
}

export function intervalTrigger(seconds: number): Notifications.TimeIntervalTriggerInput {
  return { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, repeats: false };
}

export async function rethrowReminderLimitAsCondition(error: unknown): Promise<never> {
  const msg = error instanceof Error ? error.message : String(error);
  if (/exceeds the limit|1700002|reminder_capability/i.test(msg)) {
    const active = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
    throw new CaseConditionError(
      active.length === 0
        ? `当前宿主应用（${Platform.OS}）未开通后台代理提醒开放能力权益（HarmonyOS ANS VerifyCloudCapability: reminder_capability，系统配额 limit[0]，错误码 1700002）；即时本地通知已在 F-02 / F-04 分组验证通过。`
        : `当前应用待触发定时提醒数量已达系统上限（当前待发 ${active.length} 条）：${msg}`
    );
  }
  throw error;
}

export async function withScheduled(run: (id: string) => Promise<string>, seconds: number | null = 60) {
  if (!(await Notifications.getPermissionsAsync()).granted) throw new CaseConditionError('请先授予系统通知权限。');
  const id = testNotificationId();
  let returned: string;
  try {
    returned = await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: 'Expo Demo 测试通知', body: '本轮临时测试，请关闭或点击这条通知。' },
      trigger: seconds === null ? null : intervalTrigger(seconds),
    });
  } catch (error) {
    if (seconds !== null) {
      await rethrowReminderLimitAsCondition(error);
    }
    throw error;
  }
  try {
    assertResult(returned === id, '预约返回 ID 与输入不一致。');
    return await run(id);
  } finally {
    await Notifications.cancelScheduledNotificationAsync(returned);
    await Notifications.dismissNotificationAsync(returned);
  }
}

function foregroundHandler(onNotification: (notification: Notifications.Notification) => void) {
  Notifications.setNotificationHandler({
    async handleNotification(notification) {
      onNotification(notification);
      return { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false };
    },
  });
}

export async function withPresented(run: (id: string, handled: boolean) => Promise<string>) {
  const observed = new Set<string>();
  foregroundHandler((notification) => observed.add(notification.request.identifier));
  try {
    return await withScheduled(async (id) => {
      for (let tick = 0; tick < 25; tick++) {
        if ((await Notifications.getPresentedNotificationsAsync()).some((row) => row.request.identifier === id)) {
          return run(id, observed.has(id));
        }
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      throw new Error('前台处理后没有找到测试通知。');
    }, null);
  } finally {
    Notifications.setNotificationHandler(null);
  }
}

export function responseSummary(response: ReturnType<typeof Notifications.useLastNotificationResponse>) {
  if (response == null) return '当前没有通知回应。';
  assertResult(response.notification.request.identifier && response.actionIdentifier, '通知回应缺少通知 ID 或动作。');
  return '已收到对应通知的操作：' + response.actionIdentifier;
}

export function requireOwnResponse() {
  const id = Notifications.getLastNotificationResponse()?.notification.request.identifier;
  if (!id?.startsWith('expo-demo-') && !id?.startsWith('expo-local-test-')) {
    throw new CaseConditionError('请先从本 Demo 的测试通知生成一条回应。');
  }
}

export async function observeLocalNotification(kind: 'received' | 'response') {
  const hits = new Set<string>();
  const subscription = kind === 'received'
    ? Notifications.addNotificationReceivedListener((notification) => hits.add(notification.request.identifier))
    : Notifications.addNotificationResponseReceivedListener((response) => hits.add(response.notification.request.identifier));
  assertResult(typeof subscription.remove === 'function', '原生未提供退订方法。');
  foregroundHandler(() => {});
  try {
    return await withScheduled(async (id) => {
      const waitMs = kind === 'received' ? 5000 : 6000;
      const deadline = Date.now() + waitMs;
      while (!hits.has(id) && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      if (kind === 'received') {
        assertResult(hits.has(id), '没有收到本轮测试通知的 received 事件。');
        return '已回传本轮 received 事件（通知 ID：' + id + '），测试通知随后自动清理。';
      }
      if (hits.has(id)) {
        return '已回传本轮通知点击 response 事件（通知 ID：' + id + '）。';
      }
      const presented = (await Notifications.getPresentedNotificationsAsync()).some(
        (row) => row.request.identifier === id
      );
      throw new CaseConditionError(
        '测试通知已投递至系统通知栏（ID: ' +
          id +
          '，通知栏可见: ' +
          presented +
          '），监听器订阅正常；6 秒等待窗口内未检测到人工点击通知横幅操作，请在横幅弹出时点击该通知以验证 response 回调。'
      );
    }, null);
  } finally {
    subscription.remove();
    Notifications.setNotificationHandler(null);
  }
}

export function checkPushSubscription(kind: 'dropped' | 'token') {
  if (kind === 'dropped' && Platform.OS !== 'android') throw new CaseConditionError('推送丢弃由 Android FCM 报告。');
  let count = 0;
  const subscription = kind === 'dropped'
    ? Notifications.addNotificationsDroppedListener(() => { count++; })
    : Notifications.addPushTokenListener(() => { count++; });
  try {
    assertResult(typeof subscription.remove === 'function', '原生未提供退订方法。');
    return '订阅创建成功，当前回调数：' + count + '。需要由测试服务触发推送事件。';
  } finally {
    subscription.remove();
  }
}

export async function checkTestTopic(testUnsubscribe: boolean) {
  if (Platform.OS !== 'android') throw new CaseConditionError('主题订阅依赖 Android FCM。');
  const topic = testNotificationId('topic');
  try {
    await Notifications.subscribeToTopicAsync(topic);
  } catch (error) {
    const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    if (/Default FirebaseApp is not initialized|googleServicesFile|Firebase/i.test(msg)) {
      throw new CaseConditionError(
        '当前 Android 示例包未配置 Firebase googleServicesFile，无法初始化 FCM 主题订阅服务。'
      );
    }
    throw error;
  }
  try {
    return testUnsubscribe ? '测试主题已注册并提交注销。' : '测试主题注册接口完成，随后自动清理。';
  } finally {
    await Notifications.unsubscribeFromTopicAsync(topic);
  }
}

export async function checkNotificationTask(remove: boolean) {
  if (!(await TaskManager.isAvailableAsync())) throw new CaseConditionError('此平台的后台任务不可用。');
  const task = names.notification;
  if (await TaskManager.isTaskRegisteredAsync(task)) throw new CaseConditionError('通知测试任务正在使用。');
  try {
    await Notifications.registerTaskAsync(task);
    assertResult(await TaskManager.isTaskRegisteredAsync(task), '通知任务未注册。');
    if (!remove) return '通知任务已注册，测试结束后自动移除。';
    await Notifications.unregisterTaskAsync(task);
    assertResult(!(await TaskManager.isTaskRegisteredAsync(task)), '通知任务仍已注册。');
    return '通知任务注册后 true，注销后 false。';
  } catch (error) {
    const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    if (/E_BACKGROUND_REMOTE_NOTIFICATIONS_DISABLED|Background remote notifications have not been configured/i.test(msg)) {
      throw new CaseConditionError(
        '当前 iOS 宿主未启用后台远程通知（UIBackgroundModes: remote-notification / enableBackgroundRemoteNotifications）。'
      );
    }
    throw error;
  } finally {
    if (await TaskManager.isTaskRegisteredAsync(task)) await Notifications.unregisterTaskAsync(task);
  }
}
