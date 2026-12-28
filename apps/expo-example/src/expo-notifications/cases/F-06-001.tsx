import { randomUUID } from 'expo-crypto';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { rethrowReminderLimitAsCondition } from '../notificationFixtures';

async function cleanup(id: string) {
  // Scope both operations to the random identifier created for this case.
  await Notifications.cancelScheduledNotificationAsync(id);
  const visible = await Notifications.getPresentedNotificationsAsync();
  if (visible.some((item) => item.request.identifier === id)) {
    await Notifications.dismissNotificationAsync(id);
  }
}

export default function LocalNotificationCase() {
  const { state, run } = useCaseResult();
  const [permission, setPermission] = useState('未查询');
  const [delay, setDelay] = useState(60);
  const [planned, setPlanned] = useState('未预约');
  const [received, setReceived] = useState('未收到');
  const [tapped, setTapped] = useState('未点击');
  const [owned, setOwned] = useState(false);
  const owner = useRef<string | null>(null);
  const mounted = useRef(false);
  const busy = state.phase === 'running';

  useEffect(() => {
    mounted.current = true;
    const a = Notifications.addNotificationReceivedListener((notification) => {
      if (notification.request.identifier === owner.current)
        setReceived(new Date().toLocaleTimeString());
    });
    const b = Notifications.addNotificationResponseReceivedListener((response) => {
      if (response.notification.request.identifier === owner.current)
        setTapped(response.actionIdentifier);
    });
    return () => {
      mounted.current = false;
      a.remove();
      b.remove();
      const id = owner.current;
      owner.current = null;
      if (id) void cleanup(id).catch(() => console.warn('本次测试通知未能自动清理'));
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
    const trigger: Notifications.TimeIntervalTriggerInput = {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: delay,
      repeats: false,
    };
    const at = await Notifications.getNextTriggerDateAsync(trigger);
    if (!at || at <= Date.now()) throw new Error('计算出的触发时间无效');
    if (!mounted.current) return '页面已关闭';
    let actualId: string;
    try {
      actualId = await Notifications.scheduleNotificationAsync({
        identifier: id,
        content: {
          title: 'Expo 本地提醒',
          body: '这是一条用户主动预约的测试通知。',
          data: { testId: id },
        },
        trigger,
      });
    } catch (error) {
      await rethrowReminderLimitAsCondition(error);
      throw error;
    }
    if (!mounted.current) {
      await cleanup(actualId);
      return '页面已关闭，已清理本次预约';
    }
    owner.current = actualId;
    setOwned(true);
    setPlanned(new Date(at).toLocaleTimeString());
    setReceived('未收到');
    setTapped('未点击');
    if (actualId !== id) throw new Error('通知标识与请求不一致');
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    if (!scheduled.some((item) => item.identifier === id))
      throw new Error('已返回预约标识，但查不到本次任务');
    return '已查到本次预约。实际投递时间和点击行为仍需目检。';
  }

  async function query() {
    const id = owner.current;
    if (!id) throw new CaseConditionError('请先预约本地通知。');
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
        <Text>前置条件</Text>
        <Note>
          使用真机并允许本应用显示通知。主动预约后系统可能显示通知、播放提示音或振动。无需远程推送服务。
        </Note>
        <Text>测试步骤</Text>
        <Note>1. 查询权限。若未授权，手动申请并观察允许或拒绝后的状态。</Note>
        <Note>
          2.
          预约一次，查询后在到期前取消并检查通知栏。再次预约，保持页面打开至到期，点击通知后返回本页。
        </Note>
        <Note>3. 查询通知并清理。每次只操作本页面创建的一个随机编号，退出页面也会尝试清理。</Note>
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
          {[30, 60, 120].map((seconds) => (
            <ActionButton
              key={seconds}
              label={seconds + ' 秒'}
              disabled={busy || owned}
              tone={seconds === delay ? 'primary' : 'secondary'}
              onPress={() => setDelay(seconds)}
            />
          ))}
        </ActionRow>
        <ActionButton
          label={'预约 ' + delay + ' 秒后提醒'}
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
        <CaseResult
          state={state}
          manual
          ready={planned !== '未预约'}
          expected="允许后可查到本次预约。到期前取消时不投递，正常到期时显示本地提醒。点击后回到应用，清理后本次记录消失，其他通知不受影响。"
        />
      </Panel>
    </>
  );
}
