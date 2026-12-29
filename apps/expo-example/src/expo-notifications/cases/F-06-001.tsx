import { randomUUID } from 'expo-crypto';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { rethrowReminderLimitAsCondition, setDemoForegroundHandler } from '../notificationFixtures';

const expected =
  '授权后立即通知可在前台弹出并触发 received 与点击回调；定时预约（30/60/120 秒）在支持代理提醒的设备上可查到、取消或到期投递，清理后本次记录消失。';

async function cleanup(id: string) {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Ignore cancel errors during cleanup.
  }
  try {
    const visible = await Notifications.getPresentedNotificationsAsync();
    if (visible.some((item) => item.request.identifier === id)) {
      await Notifications.dismissNotificationAsync(id);
    }
  } catch {
    // Ignore dismiss errors during cleanup.
  }
}

export default function LocalNotificationCase() {
  const { state, run } = useCaseResult();
  const [permission, setPermission] = useState('未查询');
  const [delay, setDelay] = useState(0);
  const [planned, setPlanned] = useState('未预约');
  const [received, setReceived] = useState('未收到');
  const [tapped, setTapped] = useState('未点击');
  const [owned, setOwned] = useState(false);
  const owner = useRef<string | null>(null);
  const mounted = useRef(false);
  const busy = state.phase === 'running';

  useEffect(() => {
    mounted.current = true;
    setDemoForegroundHandler(() => {});
    const a = Notifications.addNotificationReceivedListener((notification) => {
      if (notification.request.identifier === owner.current) {
        setReceived(new Date().toLocaleTimeString());
      }
    });
    const b = Notifications.addNotificationResponseReceivedListener((response) => {
      if (response.notification.request.identifier === owner.current) {
        setTapped(response.actionIdentifier);
      }
    });
    return () => {
      mounted.current = false;
      a.remove();
      b.remove();
      Notifications.setNotificationHandler(null);
      const id = owner.current;
      owner.current = null;
      if (id) void cleanup(id);
    };
  }, []);

  async function permissions(ask: boolean) {
    const info = ask
      ? await Notifications.requestPermissionsAsync()
      : await Notifications.getPermissionsAsync();
    if (mounted.current) setPermission(info.status);
    return info;
  }

  async function schedule() {
    const status = await permissions(false);
    if (!status.granted) throw new CaseConditionError('通知权限未授予，请先点击申请权限。');
    if (!mounted.current) return '页面已关闭';
    const id = 'expo-local-test-' + randomUUID();
    const isImmediate = delay === 0;
    const intervalTrigger: Notifications.TimeIntervalTriggerInput = {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: delay,
      repeats: false,
    };
    const trigger: Notifications.NotificationTriggerInput = isImmediate ? null : intervalTrigger;
    let at: number | null = null;
    if (!isImmediate) {
      at = await Notifications.getNextTriggerDateAsync(intervalTrigger);
      if (!at || at <= Date.now()) throw new Error('计算出的触发时间无效');
    }
    if (!mounted.current) return '页面已关闭';
    owner.current = id;
    setReceived('未收到');
    setTapped('未点击');
    let actualId: string;
    try {
      actualId = await Notifications.scheduleNotificationAsync({
        identifier: id,
        content: {
          title: 'Expo 本地提醒',
          body: isImmediate ? '这是一条立即展示的测试通知，请点击返回本页。' : '这是一条用户主动预约的测试通知。',
          data: { testId: id },
        },
        trigger,
      });
    } catch (error) {
      owner.current = null;
      return await rethrowReminderLimitAsCondition(error);
    }
    if (!mounted.current) {
      owner.current = null;
      await cleanup(actualId);
      return '页面已关闭，已清理本次预约';
    }
    if (actualId !== id) {
      owner.current = null;
      await cleanup(actualId);
      throw new Error('通知标识与请求不一致');
    }
    if (!isImmediate) {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      if (!scheduled.some((item) => item.identifier === id)) {
        owner.current = null;
        await cleanup(actualId);
        throw new Error('已返回预约标识，但查不到本次任务');
      }
    }
    owner.current = actualId;
    setOwned(true);
    setPlanned(isImmediate ? '立即投递' : new Date(at!).toLocaleTimeString());
    return isImmediate
      ? `已发布立即通知（ID：${actualId}）。请观察横幅并点击返回本页核对回调，最后点「取消并清理」。`
      : `已查到本次预约（ID：${actualId}）。实际投递时间和点击行为仍需目检。`;
  }

  async function query() {
    const id = owner.current;
    if (!id) throw new CaseConditionError('请先发送或预约本地通知。');
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const visible = await Notifications.getPresentedNotificationsAsync();
    return (
      '待触发 ' +
      scheduled.filter((item) => item.identifier === id).length +
      ' 条，通知栏 ' +
      visible.filter((item) => item.request.identifier === id).length +
      ' 条。'
    );
  }

  async function cancel() {
    const id = owner.current;
    if (!id) throw new CaseConditionError('本页没有创建通知。');
    await cleanup(id);
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const visible = await Notifications.getPresentedNotificationsAsync();
    if (
      scheduled.some((item) => item.identifier === id) ||
      visible.some((item) => item.request.identifier === id)
    ) {
      throw new Error('清理后仍查到本次测试通知');
    }
    owner.current = null;
    if (mounted.current) {
      setOwned(false);
      setPlanned('已清理');
    }
    return '本次预约和通知栏记录均已清理。';
  }

  return (
    <>
      <Panel eyebrow="用例说明" title="本地通知预约与取消">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Note>
          使用 iOS / Android / HarmonyOS 真机并允许通知权限。本页已自动注册前台通知处理器；HarmonyOS 定时预约（30/60/120 秒）需要宿主开通 AGC reminder_capability，默认「立即」模式可直接验证前台展示与点击回调。
        </Note>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Note>1. 查询权限；若未授权，点击「申请权限」。</Note>
        <Note>
          2. 选择「立即」或 30/60/120 秒后点击发送/预约；保持页面打开等待横幅显示，核对收到回调后点击通知返回本页检查点击回调。
        </Note>
        <Note>3. 点击「查询本次通知」与「取消并清理」（仅操作本页随机 ID，退出页面也会自动清理）。</Note>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Note>{expected}</Note>
      </Panel>
      <Panel eyebrow="交互测试" title="本次测试状态">
        <DataRow label="授权状态" value={permission} />
        <DataRow label="预计触发" value={planned} />
        <DataRow label="收到回调" value={received} />
        <DataRow label="点击回调" value={tapped} />
        <ActionRow>
          <ActionButton
            label="查询权限"
            disabled={busy}
            onPress={() => void run(async () => (await permissions(false)).status)}
          />
          <ActionButton
            label="申请权限"
            disabled={busy}
            tone="secondary"
            onPress={() => void run(async () => (await permissions(true)).status)}
          />
        </ActionRow>
        <ActionRow>
          {[0, 30, 60, 120].map((seconds) => (
            <ActionButton
              key={seconds}
              label={seconds === 0 ? '立即' : seconds + ' 秒'}
              disabled={busy || owned}
              tone={seconds === delay ? 'primary' : 'secondary'}
              onPress={() => setDelay(seconds)}
            />
          ))}
        </ActionRow>
        <ActionButton
          label={delay === 0 ? '立即发送测试通知' : '预约 ' + delay + ' 秒后提醒'}
          disabled={busy || owned}
          onPress={() => void run(schedule)}
        />
        <ActionRow>
          <ActionButton
            label="查询本次通知"
            disabled={busy || !owned}
            onPress={() => void run(query)}
          />
          <ActionButton
            label="取消并清理"
            tone="secondary"
            disabled={busy || !owned}
            onPress={() => void run(cancel)}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} manual ready={planned !== '未预约'} expected={expected} />
      </Panel>
    </>
  );
}
